import { type PostgrestError, SupabaseClient } from '@supabase/supabase-js'

import type { StorageAdapter } from 'grammy'

interface Session {
	id: string
	session: string
}

// Supabase returns errors instead of throwing them
function throwIfFailed(error: PostgrestError | null): void {
	if (error) {
		throw new Error(`Supabase request failed: ${error.message}`, { cause: error })
	}
}

export function supabaseAdapter<T>({
	supabase,
	table,
}: {
	supabase: SupabaseClient
	table: string
}): StorageAdapter<T> {
	if (!supabase) {
		throw new Error('Kindly pass an instance of supabase client to the parameter list.')
	}

	if (!table) {
		throw new Error('Kindly pass a table to the parameter list.')
	}

	return {
		read: async (id: string): Promise<T | undefined> => {
			const { data, error } = await supabase
				.from(table)
				.select('session')
				.eq('id', id)
				.maybeSingle()
			throwIfFailed(error)

			if (!data) {
				return undefined
			}

			return JSON.parse((data as Session).session) as T
		},
		write: async (id: string, value: T): Promise<void> => {
			const input = { id, session: JSON.stringify(value) }

			const { error } = await supabase.from(table).upsert(input)
			throwIfFailed(error)
		},
		delete: async (id: string): Promise<void> => {
			const { error } = await supabase.from(table).delete().match({ id })
			throwIfFailed(error)
		},
	}
}
