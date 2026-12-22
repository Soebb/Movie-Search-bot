import { db } from 'sdk';
import { eq, sql } from 'sdk/db';
import { media } from '../schema.js';

export const types = ['document', 'video', 'audio', 'photo', 'animation', 'voice', 'video_note', 'sticker'];

export function extract(message) {
  for (const type of types) {
    const value = message[type];
    const file = type === 'photo' && Array.isArray(value) ? value[value.length - 1] : value;
    if (!file?.file_id) continue;
    const caption = message.caption || '';
    return {
      fileId: file.file_id, uniqueId: file.file_unique_id,
      fileName: file.file_name || caption.split('\n')[0] || type + '_' + file.file_unique_id,
      fileType: type, fileSize: file.file_size || 0,
      mimeType: file.mime_type || null, caption, updatedAt: Math.floor(Date.now()/1000),
    };
  }
  return null;
}

export async function save(item) {
  await db.insert(media).values(item).onConflictDoUpdate({
    target: media.fileId, set: item,
  }).run();
}

export async function remove(fileId) {
  return db.delete(media).where(eq(media.fileId, fileId)).run();
}

export async function count() {
  const [row] = await db.select({ n: sql`count(*)` }).from(media).all();
  return row.n;
}

export async function search(query, type, offset, limit, captions) {
  // Literal substring search, not user-supplied SQL or regular expressions.
  const term = query.toLowerCase();
  const pattern = '%' + term.replace(/[\\%_]/g, c => '\\' + c) + '%';
  const match = captions
    ? sql`(lower(${media.fileName}) LIKE ${pattern} ESCAPE '\\' OR lower(coalesce(${media.caption}, '')) LIKE ${pattern} ESCAPE '\\')`
    : sql`lower(${media.fileName}) LIKE ${pattern} ESCAPE '\\'`;
  const condition = type ? sql`${match} AND ${media.fileType} = ${type} AND ${media.fileType} != 'video_note'` : sql`${match} AND ${media.fileType} != 'video_note'`;
  return db.select().from(media).where(condition).orderBy(sql`${media.updatedAt} DESC, ${media.fileId} DESC`).limit(limit).offset(offset).all();
}
