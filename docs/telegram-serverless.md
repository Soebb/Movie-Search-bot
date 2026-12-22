# Media Search Bot — Telegram Serverless

This branch adds a JavaScript Telegram Serverless implementation alongside the existing Python project. The Python version is unchanged.

## Setup
1. Enable Serverless for your bot in BotFather. Install Node.js 18+ and the Telegram `@tgcloud/cli` CLI.
2. Configure numeric admin IDs, channel IDs or @usernames, optional auth channel and users in `tgcloud/lib/config.js`. Do not commit bot tokens.
3. Initialize the CLI project if required by the current official CLI, then authenticate with `npx tgcloud login` using the BotFather CLI token. Review generated configuration.
4. Run `npx tgcloud migrate` to create the database and `npx tgcloud push` to deploy. See https://core.telegram.org/bots/serverless/ for current instructions.

## Features
- Index new and edited channel posts for configured channels. Add the bot as channel admin with appropriate access.
- Inline search by filename and optionally caption; filter with `query|video`, `query|audio`, `query|document`, etc.
- /start, /total, /channel, /delete (admin), optional user and channel membership restrictions.
- Admins can forward media to the bot for manual indexing.
- The Bot API cannot read old channel history. The Python userbot /index feature is not available in Serverless. Video notes are stored but cannot be returned as cached inline video notes by the Bot API. Photos, videos, documents, audio, animations, voice and stickers use their corresponding cached inline result types.
- Database is separate from the Python MongoDB/SQLite database; existing records are not automatically migrated. File IDs are bot-specific. Test with a separate bot before switching production.

## Status
Initial implementation; deployment and runtime testing require a Serverless-enabled bot and CLI credentials. The legacy Python files and deployment remain available.
