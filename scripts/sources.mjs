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

// A network error, a rate limit or a server error is tried again (waits of 5, 15 and 30 s); a wrong or missing file
// is not. Once one file has used up its tries on a network error, the files after it get one try each.
const WAITS = [5, 15, 30]
let down = false
const get = async (url) => {
  for (let i = 0; ; i++) {
    const res = await fetch(url).catch((e) => ({ ok: false, status: e.cause?.code ?? e.message, offline: true }))
    const again = res.offline || res.status === 429 || res.status >= 500
    if (res.ok || !again || i >= WAITS.length || down) {
      down ||= Boolean(res.offline)
      return res
    }
    await new Promise((r) => setTimeout(r, WAITS[i] * 1000))
  }
}
// On GitHub Actions a failure is also written as an annotation, which can be read without opening the log.
const fail = (text) => {
  console.log(`FAIL ${text}`)
  if (process.env.GITHUB_ACTIONS) console.log(`::error title=data check::${text}`)
  bad++
}

let bad = 0
for (const f of walk(DATA)) {
  const rel = relative(DATA, f)
  if (!sources[rel]) fail(`${rel}: not listed in scripts/sources.json`)
}
for (const [rel, { repo, commit, path }] of Object.entries(sources)) {
  const url = `https://raw.githubusercontent.com/${repo}/${commit}/${path}`
  const res = await get(url)
  const ok = res.ok && sha(Buffer.from(await res.arrayBuffer())) === sha(readFileSync(join(DATA, rel)))
  const line = `${rel} = ${repo.split('/')[1]}@${commit.slice(0, 7)}:${path}${res.ok ? (ok ? '' : ' (content differs)') : ` (HTTP ${res.status})`}`
  if (ok) console.log(`ok   ${line}`)
  else fail(line)
}
console.log(`${Object.keys(sources).length - bad}/${Object.keys(sources).length} data files match their public source`)
process.exit(bad ? 1 : 0)
