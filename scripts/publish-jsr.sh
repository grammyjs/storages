#!/usr/bin/env bash
set -euo pipefail

for dir in packages/*/; do
	if [ -f "$dir/deno.json" ]; then
		(
			cd "$dir"
			# Use Lerna's version without modifying the tracked deno.json.
			version=$(node -p 'require("./package.json").version')
			pnpm dlx jsr publish --set-version "$version" "$@"
		)
	else
		(cd "$dir" && pnpm dlx pkg-to-jsr && pnpm dlx jsr publish "$@")
	fi
done
