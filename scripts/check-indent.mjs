// Enforces tabs for indentation wherever the format allows them.
// `npm run lint` reports offending lines; `npm run lint -- --fix` converts them.
// Left alone: YAML (which forbids tabs), including front matter, and blocks whose
// spacing is content: fenced code and <pre>.
import fs from 'node:fs'
import path from 'node:path'

const exts = new Set(['.bat', '.cjs', '.cmd', '.css', '.html', '.js', '.json', '.md', '.mjs', '.njk', '.svg'])
const markup = new Set(['.html', '.md', '.njk'])
const skip = new Set(['.git', '_site', 'node_modules'])
const fix = process.argv.includes('--fix')

function* walk(dir) {
	for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
		if (skip.has(e.name)) continue
		const p = path.join(dir, e.name)
		if (e.isDirectory()) yield* walk(p)
		else if (exts.has(path.extname(p))) yield p
	}
}

let bad = 0
for (const file of walk('.')) {
	const ext = path.extname(file)
	// A tab is four columns in markdown, where fewer spaces than that can carry
	// meaning. Elsewhere two spaces make a level, and an odd one left over is
	// comment alignment.
	const width = ext === '.md' ? 4 : 2
	const spaces = new RegExp(` {${width}}`, 'g')
	let skipUntil = null // matches the last line of the block being skipped
	let changed = false

	const lines = fs.readFileSync(file, 'utf8').split('\n').map((line, i) => {
		if (skipUntil) {
			if (skipUntil.test(line)) skipUntil = null
			return line
		}
		if (markup.has(ext)) {
			if (i === 0 && /^---\s*$/.test(line)) {
				skipUntil = /^---\s*$/
				return line
			}
			const fence = ext === '.md' && line.match(/^\s*(`{3,}|~{3,})/)
			if (fence) {
				skipUntil = new RegExp(`^\\s*${fence[1]}${fence[1][0]}*\\s*$`)
				return line
			}
			if (/^\s*<pre\b/i.test(line) && !/<\/pre>/i.test(line)) skipUntil = /<\/pre>/i
		}
		const out = line.replace(/^[\t ]+/, indent => indent.replace(spaces, '\t'))
		if (out === line) return line
		changed = true
		if (!fix) console.log(`${file}:${i + 1}: indented with spaces`)
		return out
	})

	if (!changed) continue
	bad++
	if (fix) fs.writeFileSync(file, lines.join('\n'))
}
if (bad && !fix) {
	console.error(`${bad} file(s) use spaces; run: npm run lint -- --fix`)
	process.exit(1)
}
if (fix) console.log(`fixed ${bad} file(s)`)
