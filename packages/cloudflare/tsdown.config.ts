import { defineConfig } from 'tsdown'

import { baseConfig } from '../../tsdown.config.base.ts'

export default defineConfig({
	...baseConfig,
	entry: ['src/index.ts'],
	outExtensions: ({ format }) => (format === 'es' ? { dts: '.d.ts' } : undefined),
})
