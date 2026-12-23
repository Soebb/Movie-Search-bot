import { api, tasks } from 'sdk';
import { getJob, putJob } from '../lib/indexer.js';
import { extract, save } from '../lib/media.js';

// One ID per invocation. No timers in the Serverless runtime.
const GAP_SECONDS=3, MAX_RETRIES=8;
function detail(e) { return String(e.description || e.message || e); }
function missing(e) {
  return e.code === 400 && /message to forward not found|message_id_invalid|message not found/i.test(detail(e));
}
export default async function ({adminId,token}) {
  const job=await getJob(adminId);
  if (!job || job.token !== token) return;
  const enqueue=async delay => tasks.enqueue('indexChannel',{adminId,token},{delay});
  const fail=async e => {
    job.status='failed'; job.error=detail(e); await putJob(adminId,job);
  };
  const retry=async e => {
    const seconds=Number(e.parameters?.retry_after || 0);
    if (seconds > 0) {
      await putJob(adminId,job);
      await enqueue(Math.max(GAP_SECONDS,Math.ceil(seconds)+1));
      return;
    }
    if ((e.code >= 500 || !e.code) && job.retries < MAX_RETRIES) {
      job.retries++; await putJob(adminId,job);
      await enqueue(Math.min(300,5*2**job.retries)); return;
    }
    await fail(e);
  };
  try {
    // Cleanup is also performed after a stop request.
    if (job.pendingDelete) {
      try { await api.deleteMessage({chat_id:adminId,message_id:job.pendingDelete}); }
      catch(e) {
        if (!(e.code === 400 && /message to delete not found/i.test(detail(e)))) { await retry(e); return; }
      }
      delete job.pendingDelete; job.retries=0; await putJob(adminId,job);
    }
    if (job.status !== 'running') return;
    if (job.cursor > job.last) { job.status='done'; await putJob(adminId,job); return; }
    let forwarded;
    try {
      forwarded=await api.forwardMessage({chat_id:adminId,from_chat_id:job.channelId,
        message_id:job.cursor,disable_notification:true});
    } catch(e) {
      if (!missing(e)) { await retry(e); return; }
      job.skipped++; job.cursor++; job.retries=0; await putJob(adminId,job);
      await enqueue(GAP_SECONDS); return;
    }
    job.pendingDelete=forwarded.message_id; await putJob(adminId,job);
    const item=extract(forwarded);
    if (item) { await save(item); job.saved++; }
    job.cursor++; job.retries=0; await putJob(adminId,job);
    await enqueue(GAP_SECONDS);
  } catch(e) { await fail(e); }
}
