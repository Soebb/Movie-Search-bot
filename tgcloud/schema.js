import { table, text, integer } from 'sdk/db';

export const media = table('media', {
  fileId: text('file_id').primaryKey(),
  uniqueId: text('unique_id').notNull(),
  fileName: text('file_name').notNull(),
  fileType: text('file_type').notNull(),
  fileSize: integer('file_size').notNull().default(0),
  mimeType: text('mime_type'),
  caption: text('caption'),
  updatedAt: integer('updated_at').notNull(),
});

export const indexJobs = table('index_jobs', {
  adminId: text('admin_id').primaryKey(),
  state: text('state').notNull(),
});
