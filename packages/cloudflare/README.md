# Cloudflare KV/D1 storages for grammY

Storage adapter that can be used to
[store your session data](https://grammy.dev/plugins/session.html) in cloudflare when
using sessions.

## Installation

This package is published to both [npm](https://www.npmjs.com/package/@grammyjs/storage-cloudflare) and [JSR](https://jsr.io/@grammyjs/storage-cloudflare) under the same name.

```bash
npm install @grammyjs/storage-cloudflare --save
# or via JSR (npm compatibility layer):
# npx jsr add @grammyjs/storage-cloudflare
# Deno:
# deno add jsr:@grammyjs/storage-cloudflare
```

## Usage

### D1

Choose a table name and replace `BotSessions` in both snippets below.
Pass the same name as the second argument to `D1Adapter`.
If you prefer the default, name the table `GrammySessions` and use `new D1Adapter(env.DB)`.

Create the table in your D1 database before starting the bot.

```sql
CREATE TABLE IF NOT EXISTS "BotSessions" (
  key TEXT PRIMARY KEY,
  value TEXT
);
```

Bind the database to your Worker as `DB`. Register the session middleware
before any handlers that use `ctx.session`.

```js
import { D1Adapter } from '@grammyjs/storage-cloudflare'
import { session } from 'grammy/web'

// Inside the Worker's fetch handler, after creating the bot.
bot.use(
	session({
		initial: () => ({ visits: 0 }),
		storage: new D1Adapter(env.DB, 'BotSessions'),
	})
)
```

See the [D1 Worker example](https://github.com/grammyjs/storages/tree/main/packages/cloudflare/examples/d1)
for the binding configuration and a complete bot. The [examples folder](https://github.com/grammyjs/storages/tree/main/packages/cloudflare/examples) also includes a KV example.
