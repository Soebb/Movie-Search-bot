# Telegram Serverless indexing

Configure numeric admin and channel IDs in `lib/config.js`. Add the bot as admin to each channel. Deploy and apply the database migration (`npx tgcloud migrate`) after the schema change. This is separate from the Python bot.

## New posts
New and edited channel posts from configured channels are indexed automatically. Existing posts are not backfilled merely by joining the channel.

## Historical posts
In a private chat with the bot, an admin sends /index, then forwards the latest post from a configured channel (not a copy). The bot scans IDs from 1 through that post. /indexstatus shows the checkpoint and counts; /indexstop requests cancellation. Repeat /index after a stopped or failed job to rescan; existing file IDs are upserted, not duplicated. Each admin can run one job at a time; avoid starting multiple jobs on the same channel.

The Bot API has no history listing. This workaround forwards each accessible message temporarily to the admin's private chat, reads its media metadata, then deletes the temporary message. Even non-media posts may briefly appear. It requires permission to forward the source and send/delete messages in the admin chat. Protected content, inaccessible channels and other permission errors can stop the job. A deleted/missing message is skipped only when Telegram explicitly reports it missing. A generic permission error is not treated as a deleted message.

The task processes one ID per invocation, with a minimum 3-second delay between IDs. A 429 uses Telegram's retry_after plus one second, without advancing the cursor. Transient errors use bounded exponential backoff; other errors mark the job failed. A pending temporary message is deleted on a later invocation, including after a stop request. Task queue and platform failures can require manual intervention; inspect /indexstatus and cloud task logs. No live Telegram deployment or end-to-end test has been performed. Indexing may take many hours and uses Bot API requests and serverless task quota.
