import assert from 'node:assert'
import test from 'node:test'

import { createBot, createMessage } from '@grammyjs/storage-utils'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { session } from 'grammy'

import { supabaseAdapter } from '../src/mod.ts'

interface Row {
	id: string
	session: string
}

const databaseError = { code: 'XX000', message: 'database is down', details: null, hint: null }

/** Real Supabase client that talks to an in-memory table instead of a server. */
class FakeDatabase {
	rows: Row[] = []
	failingMethod?: string
	readonly supabase: SupabaseClient

	constructor() {
		this.supabase = createClient('http://localhost', 'fake-key', {
			auth: { persistSession: false, autoRefreshToken: false },
			global: {
				fetch: async (url, init): Promise<Response> => this.respond(new URL(String(url)), init),
			},
		})
	}

	private respond(url: URL, init?: RequestInit): Response {
		if (init?.method === this.failingMethod) {
			return Response.json(databaseError, { status: 500 })
		}

		const id = url.searchParams.get('id')?.replace('eq.', '')

		if (init?.method === 'POST') {
			const row = JSON.parse(String(init.body)) as Row
			this.rows = [...this.rows.filter((r) => r.id !== row.id), row]
			return new Response(null, { status: 201 })
		}

		if (init?.method === 'DELETE') {
			this.rows = this.rows.filter((r) => r.id !== id)
			return new Response(null, { status: 204 })
		}

		const found = this.rows.filter((r) => r.id === id)
		if (!new Headers(init?.headers).get('Accept')?.includes('vnd.pgrst.object')) {
			return Response.json(found)
		}
		if (found.length === 1) {
			return Response.json(found[0])
		}
		return Response.json(
			{
				code: 'PGRST116',
				message: 'Cannot coerce the result to a single JSON object',
				details: `The result contains ${found.length} rows`,
				hint: null,
			},
			{ status: 406 }
		)
	}
}

const expectedError = { message: /database is down/, cause: databaseError }

test('Pizza counter tests', async () => {
	const { supabase } = new FakeDatabase()
	const bot = createBot()

	bot.use(
		session({
			initial: () => ({ pizzaCount: 0 }),
			storage: supabaseAdapter({ supabase, table: 'sessions' }),
		})
	)

	bot.hears('first', (ctx) => {
		assert.equal(ctx.session.pizzaCount, 0)
		ctx.session.pizzaCount = Number(ctx.session.pizzaCount) + 1
	})

	bot.hears('second', (ctx) => {
		assert.equal(ctx.session.pizzaCount, 1)
	})

	await bot.handleUpdate(createMessage(bot, 'first').update)
	await bot.handleUpdate(createMessage(bot, 'second').update)
})

test('Failed read does not overwrite the stored session', async () => {
	const database = new FakeDatabase()
	const bot = createBot()

	bot.use(
		session({
			initial: () => ({ pizzaCount: 0 }),
			storage: supabaseAdapter({ supabase: database.supabase, table: 'sessions' }),
		})
	)

	database.rows = [{ id: '1', session: '{"pizzaCount":5}' }]
	database.failingMethod = 'GET'

	const result = await bot.handleUpdate(createMessage(bot).update).catch((error) => error)

	assert.deepEqual(database.rows, [{ id: '1', session: '{"pizzaCount":5}' }])
	assert.match(String(result?.message), /database is down/)
})

test('Missing session is read as undefined', async () => {
	const { supabase } = new FakeDatabase()
	const storage = supabaseAdapter({ supabase, table: 'sessions' })

	assert.equal(await storage.read('missing'), undefined)
})

test('Database errors are thrown', async () => {
	const database = new FakeDatabase()
	const storage = supabaseAdapter({ supabase: database.supabase, table: 'sessions' })

	database.failingMethod = 'GET'
	await assert.rejects(async () => storage.read('1'), expectedError)

	database.failingMethod = 'POST'
	await assert.rejects(async () => storage.write('1', {}), expectedError)

	database.failingMethod = 'DELETE'
	await assert.rejects(async () => storage.delete('1'), expectedError)
})

test('Delete removes the stored session', async () => {
	const database = new FakeDatabase()
	const storage = supabaseAdapter({ supabase: database.supabase, table: 'sessions' })

	await storage.write('1', { pizzaCount: 1 })
	assert.equal(database.rows.length, 1)

	await storage.delete('1')
	assert.deepEqual(database.rows, [])
})
