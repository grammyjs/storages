import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import test from 'node:test'

import manifest from '../package.json' with { type: 'json' }

for (const mode of ['import', 'require'] as const) {
	test(`build emits the declared types for ${mode}`, async () => {
		const { types } = manifest.exports['.'][mode]
		const file = await stat(new URL(`../${types}`, import.meta.url))
		assert.ok(file.isFile())
	})
}
