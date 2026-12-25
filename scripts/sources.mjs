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

// A network error, a rate limit or a server error is tried again twice; a wrong or missing file is not.
let down = false
const get = async (url, tries = 3) => {
  for (let i = 1; ; i++) {
    const res = await fetch(url).catch((e) => ({ ok: false, status: e.cause?.code ?? e.message, retry: true }))
    const again = res.retry || res.status === 429 || res.status >= 500
    if (res.ok || !again || i >= tries || down) {
      down ||= !res.ok && again // the network is out: the files after this one get one try each
      return res
    }
    await new Promise((r) => setTimeout(r, 2000 * i))
  }
}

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
  const res = await get(url)
  const ok = res.ok && sha(Buffer.from(await res.arrayBuffer())) === sha(readFileSync(join(DATA, rel)))
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${rel} = ${repo.split('/')[1]}@${commit.slice(0, 7)}:${path}${res.ok ? '' : ` (HTTP ${res.status})`}`)
  if (!ok) bad++
}
console.log(`${Object.keys(sources).length - bad}/${Object.keys(sources).length} data files match their public source`)
process.exit(bad ? 1 : 0)
