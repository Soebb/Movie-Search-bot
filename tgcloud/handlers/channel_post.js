import { config } from '../lib/config.js';
import { extract, save } from '../lib/media.js';

export default async function (message) {
  if (!config.channels.some(id => String(id) === String(message.chat.id) || (message.chat.username && String(id).toLowerCase() === '@' + message.chat.username.toLowerCase()))) return;
  const item = extract(message);
  if (item) await save(item);
}
