import { api } from 'sdk';
import { config } from '../lib/config.js';
import { extract, remove, count } from '../lib/media.js';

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
    await api.sendMessage({chat_id, text: 'Serverless bots cannot read channel history. Forward media here to index it manually.'});
  } else if (message.forward_origin?.type === 'channel' || message.forward_from_chat) {
    const item = extract(message);
    if (item) { const {save} = await import('../lib/media.js'); await save(item); await api.sendMessage({chat_id, text:'Media indexed.'}); }
  }
}
