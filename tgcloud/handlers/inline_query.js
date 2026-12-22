import { api } from 'sdk';
import { config } from '../lib/config.js';
import { search, types } from '../lib/media.js';

const formats = {
  document: ['document', 'document_file_id'], video: ['video', 'video_file_id'],
  audio: ['audio', 'audio_file_id'], photo: ['photo', 'photo_file_id'],
  animation: ['gif', 'gif_file_id'], voice: ['voice', 'voice_file_id'],
  sticker: ['sticker', 'sticker_file_id'],
};

export default async function (query) {
  let allowed = !config.authUsers.length || [...config.authUsers, ...config.admins].map(String).includes(String(query.from.id));
  if (allowed && config.authChannel) {
    try {
      const member = await api.getChatMember({chat_id: config.authChannel, user_id: query.from.id});
      allowed = !['left', 'kicked'].includes(member.status) && (member.status !== 'restricted' || member.is_member);
    } catch { allowed = false; }
  }
  if (!allowed) {
    await api.answerInlineQuery({inline_query_id: query.id, results: [], cache_time: 0, is_personal: true, button: {text: 'Subscribe to use bot', start_parameter: 'subscribe'}});
    return;
  }
  const [raw, ...rest] = (query.query || '').split('|');
  const term = raw.trim();
  const type = rest.join('|').trim().toLowerCase();
  if (type && !types.includes(type)) {
    await api.answerInlineQuery({inline_query_id: query.id, results: [], cache_time: 0});
    return;
  }
  const offset = Math.max(0, Number.parseInt(query.offset || '0', 10) || 0);
  const rows = await search(term, type, offset, 11, config.searchCaptions);
  const results = [];
  for (const item of rows.slice(0, 10)) {
    const format = formats[item.fileType];
    if (!format) continue; // Bot API has no cached inline video_note result.
    const [kind, field] = format;
    const result = {type: kind, id: String(offset + results.length + 1), [field]: item.fileId};
    if (kind !== 'sticker') result.caption = item.caption || '';
    if (['document','video','audio','photo','gif','voice'].includes(kind)) result.title = item.fileName;
    results.push(result);
  }
  await api.answerInlineQuery({inline_query_id: query.id, results, cache_time: config.authUsers.length || config.authChannel ? 0 : config.cacheTime, is_personal: true, next_offset: rows.length > 10 ? String(offset + 10) : ''});
}
