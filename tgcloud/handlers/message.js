import { api } from 'sdk';
import { getJob, putJob, startIndex, stopIndex } from '../lib/indexer.js';
import { config } from '../lib/config.js';
import { extract, remove, count, save } from '../lib/media.js';

export default async function (message) {
  const text = message.text || '';
  const command = text.split(/\s+/)[0].split('@')[0];
  const chat_id = message.chat.id;
  const admin = config.admins.map(String).includes(String(message.from?.id));
  if (command === '/start') {
    await api.sendMessage({chat_id, text: text.includes('subscribe') ? 'Please join the required channel to use this bot.' : config.startMessage,
      reply_markup: {inline_keyboard: [[{text:'Search Here', switch_inline_query_current_chat:''}, {text:'Go Inline', switch_inline_query:''}]]}});
    return;
  }
  if (!admin) return;
  if (command === '/total') {
    await api.sendMessage({chat_id, text: 'Saved files: ' + await count()});
  } else if (command === '/channel') {
    await api.sendMessage({chat_id, text: 'Indexed channels: ' + config.channels.join(', ')});
  } else if (command === '/delete') {
    const item = message.reply_to_message && extract(message.reply_to_message);
    if (!item) { await api.sendMessage({chat_id, text: 'Reply to a supported media file with /delete.'}); return; }
    await remove(item.fileId);
    await api.sendMessage({chat_id, text: 'Delete request completed.'});
  } else if (command === '/index' || command === '/indexfiles') {
    if (message.chat.type !== 'private') {
      await api.sendMessage({chat_id, text:'Run /index in a private chat with the bot.'}); return;
    }
    const adminId = String(message.from.id);
    const old = await getJob(adminId);
    if (old && ['waiting', 'running'].includes(old.status)) {
      await api.sendMessage({chat_id, text:'Index already active. Use /indexstatus or /indexstop.'}); return;
    }
    await putJob(adminId, {status:'waiting'});
    await api.sendMessage({chat_id, text:'Forward the latest post of a configured channel (not as a copy). I will scan older IDs slowly. /indexstop cancels.'});
  } else if (command === '/indexstatus' || command === '/indexstop') {
    const adminId = String(message.from.id);
    const job = await getJob(adminId);
    if (command === '/indexstop' && job) await stopIndex(adminId, job);
    await api.sendMessage({chat_id, text: command === '/indexstop' ? 'Stop requested.' : (job ? JSON.stringify(job) : 'No index job.')});
  } else if (message.forward_origin?.type === 'channel' || message.forward_from_chat) {
    const adminId = String(message.from.id);
    const job = await getJob(adminId);
    if (job?.status === 'waiting' && message.chat.type === 'private') {
      try {
        await startIndex(adminId, message);
        await api.sendMessage({chat_id, text:'Index queued. Posts will be forwarded here temporarily and deleted. Use /indexstatus.'});
      } catch (e) {
        await api.sendMessage({chat_id, text:'Cannot start index: ' + String(e.description || e.message || e)});
      }
      return;
    }
    const item = extract(message);
    if (item) { await save(item); await api.sendMessage({chat_id, text:'Media indexed.'}); }
  }
}
