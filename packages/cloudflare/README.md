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

Create the session table in your D1 database before starting the bot.
`D1Adapter` uses `GrammySessions` by default. The primary key indexes the session key.

```sql
CREATE TABLE IF NOT EXISTS "GrammySessions" (
  key TEXT PRIMARY KEY,
  value TEXT
);
```

Bind the database to your Worker as `DB`. In the Worker's `fetch` handler, call
`installSessions(bot, env)` before registering handlers that use `ctx.session`.

```js
import { D1Adapter } from '@grammyjs/storage-cloudflare'
import { session } from 'grammy/web'

function installSessions(bot, env) {
	bot.use(
		session({
			initial: () => ({ visits: 0 }),
			storage: new D1Adapter(env.DB),
		})
	)
}
```

To use a custom table, replace `GrammySessions` in the SQL and pass the same name
as the second argument, for example `new D1Adapter(env.DB, 'BotSessions')`.

See the [D1 Worker example](https://github.com/grammyjs/storages/tree/main/packages/cloudflare/examples/d1)
for the binding configuration and a complete bot. The [examples folder](https://github.com/grammyjs/storages/tree/main/packages/cloudflare/examples) also includes a KV example.
