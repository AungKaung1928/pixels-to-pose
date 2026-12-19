// Every file under src/data is a byte copy of a file in one of the author's public experiment repos. This fetches each
// source at its pinned commit (scripts/sources.json) and exits non-zero on any difference or any unlisted data file.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DATA = join(ROOT, 'src/data')
const sources = JSON.parse(readFileSync(join(ROOT, 'scripts/sources.json'), 'utf8'))
const sha = (b) => createHash('sha256').update(b).digest('hex')
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))

let bad = 0
for (const f of walk(DATA)) {
  const rel = relative(DATA, f)
  if (!sources[rel]) {
    console.log(`FAIL ${rel}: not listed in scripts/sources.json`)
    bad++
  }
}
for (const [rel, { repo, commit, path }] of Object.entries(sources)) {
  const url = `https://raw.githubusercontent.com/${repo}/${commit}/${path}`
  const res = await fetch(url)
  const ok = res.ok && sha(Buffer.from(await res.arrayBuffer())) === sha(readFileSync(join(DATA, rel)))
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${rel} = ${repo.split('/')[1]}@${commit.slice(0, 7)}:${path}${res.ok ? '' : ` (HTTP ${res.status})`}`)
  if (!ok) bad++
}
console.log(`${Object.keys(sources).length - bad}/${Object.keys(sources).length} data files match their public source`)
process.exit(bad ? 1 : 0)
