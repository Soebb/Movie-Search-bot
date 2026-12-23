import { db, tasks } from 'sdk';
import { eq } from 'sdk/db';
import { indexJobs } from '../schema.js';
import { config } from './config.js';

export async function getJob(adminId) {
  const rows = await db.select().from(indexJobs).where(eq(indexJobs.adminId, adminId)).all();
  return rows.length ? JSON.parse(rows[0].state) : null;
}
export async function putJob(adminId, job) {
  const state = JSON.stringify(job);
  await db.insert(indexJobs).values({adminId, state}).onConflictDoUpdate({
    target:indexJobs.adminId, set:{state},
  }).run();
}
export async function stopIndex(adminId, job) {
  job.status='stopped';
  await putJob(adminId, job);
}
export async function startIndex(adminId, message) {
  const origin=message.forward_origin;
  const chat=origin?.type === 'channel' ? origin.chat : message.forward_from_chat;
  const last=origin?.type === 'channel' ? origin.message_id : message.forward_from_message_id;
  if (!chat?.id || !Number.isSafeInteger(last) || last < 1) throw Error('Forward a channel post, not a copy.');
  const allowed=config.channels.some(id => String(id) === String(chat.id) ||
    (chat.username && String(id).toLowerCase() === '@' + chat.username.toLowerCase()));
  if (!allowed) throw Error('Channel is not in config.channels.');
  const job={status:'running', token:String(Date.now())+'-'+Math.random().toString(36).slice(2),
    channelId:chat.id, last, cursor:1, saved:0, skipped:0, retries:0};
  await putJob(adminId,job);
  try { await tasks.enqueue('indexChannel',{adminId,token:job.token}); }
  catch(e) { job.status='failed'; job.error=String(e.description || e.message || e); await putJob(adminId,job); throw e; }
}
