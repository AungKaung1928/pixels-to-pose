// Loads the built site in headless Chrome and exits non-zero when a chapter is broken.
// Feature map: docs/FEATURES.md. Run through scripts/verify.sh (it builds first).
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.env.VERIFY_PORT ?? 4181)
const BASE = `http://localhost:${PORT}/`
const OUT = join(ROOT, 'verify-out')

// One row per chapter: its anchor id, whether it draws an SVG figure, how many measured-value ticks its sliders carry, how many steps it walks through, and whether it sweeps a slider on its own.
const CHAPTERS = [
  { id: 'camera', svg: false, marks: 2, steps: 4 },
  { id: 'detect', svg: false, steps: 4 },
  { id: 'keypoints', svg: true, play: ['kp-pos', '7.40', '7.60'] },
  { id: 'map', svg: true, marks: 5, play: ['map-shift', '4', '5'] },
  { id: 'peaks', svg: true, play: ['peak-sep', '0.6', '0.8'] },
  { id: 'real', svg: false, play: ['real-thr', '0.50', '0.55'] },
  { id: 'int8', svg: false },
  { id: 'fusion', svg: true },
  { id: 'box', svg: true },
  { id: 'search', svg: true },
  { id: 'ground', svg: true },
  { id: 'augment', svg: false },
]

function findChrome() {
  const candidates = [
    process.env.CHROME,
    'google-chrome',
    'chromium',
    'chromium-browser',
    '/mnt/c/Program Files/Google/Chrome/Application/chrome.exe',
  ].filter(Boolean)
  for (const c of candidates) {
    if (c.includes('/') ? existsSync(c) : spawnSync('which', [c]).status === 0) return c
  }
  throw new Error('no Chrome found: set CHROME=/path/to/chrome')
}

const CHROME = findChrome()
// A Windows Chrome started from WSL needs a Windows path for the screenshot file.
const chromePath = (p) =>
  CHROME.endsWith('.exe') ? spawnSync('wslpath', ['-w', p], { encoding: 'utf8' }).stdout.trim() : p

function load(path, { lang = 'en', shot, budget = 4000, reduce = false } = {}) {
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    `--lang=${lang}`, // Windows and macOS Chrome
    `--accept-lang=${lang}`, // Linux Chrome ignores --lang; this sets navigator.languages
    `--virtual-time-budget=${budget}`,
    ...(reduce ? ['--force-prefers-reduced-motion'] : []),
    '--enable-logging=stderr',
    '--window-size=1280,1600',
  ]
  const env = { ...process.env, LANGUAGE: lang }
  const run = (extra) => spawnSync(CHROME, [...args, ...extra, BASE + path], { encoding: 'utf8', timeout: 60_000, env })
  // Chrome's first start can return no DOM at all; a broken page still returns one, so this retry hides no failure.
  let r = run(['--dump-dom'])
  if (!r.stdout) r = run(['--dump-dom'])
  if (shot) run([`--screenshot=${chromePath(join(OUT, shot))}`])
  const consoleErrors = (r.stderr ?? '')
    .split('\n')
    .filter((l) => /CONSOLE/.test(l) && /ERROR:CONSOLE|Uncaught|Error:/.test(l))
  return { dom: r.stdout ?? '', consoleErrors }
}

// The markup of the open chapter: inside <main>.
const mainOf = (dom) => dom.match(/<main>([\s\S]*)<\/main>/)?.[1] ?? ''
const h1Of = (html) => html.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1]?.trim() ?? ''

async function startServer() {
  const vite = spawn(join(ROOT, 'node_modules/.bin/vite'), ['preview', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT,
    stdio: 'ignore',
  })
  for (let i = 0; i < 50; i++) {
    if (vite.exitCode !== null) break
    try {
      if ((await fetch(BASE)).ok) return vite
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  vite.kill()
  throw new Error(`preview server did not start on port ${PORT} (run npm run build first; is the port taken?)`)
}

// Start empty: a screenshot left from an older run would sit next to fresh ones and look current.
rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })

// Phone width: headless Chrome cannot open a 390 px window on every platform, so a same-origin page holds the
// site (at the frame page's own hash) in a 390 px frame and prints the page's scroll width next to the frame's width, naming the element that
// sticks out furthest on overflow.
// The same frame page at tablet width (768 px): between the phone layout and the desktop one, where two-column blocks start.
const FRAMES = { 390: join(ROOT, 'dist', '_frame.html'), 768: join(ROOT, 'dist', '_frame768.html') }
const framePage = (w, h) =>
  `<!doctype html><body style="margin:0"><iframe id="f" style="width:${w}px;height:${h}px;border:0"></iframe><script>
const f = document.getElementById('f')
f.onload = () => setTimeout(() => {
  const w = f.contentWindow
  const d = f.contentDocument.documentElement
  const contained = (el) => {
    for (let a = el.parentElement; a && a !== f.contentDocument.body; a = a.parentElement)
      if (w.getComputedStyle(a).overflowX !== 'visible') return true
    return false
  }
  let who = ''
  let far = d.clientWidth + 1
  if (d.scrollWidth > d.clientWidth)
    for (const el of f.contentDocument.body.querySelectorAll('*')) {
      const right = el.getBoundingClientRect().right
      if (right > far && !contained(el)) { far = right; who = el.tagName.toLowerCase() + '.' + [...el.classList].join('.') }
    }
  document.body.append('PHONE ' + d.scrollWidth + ' ' + d.clientWidth + ' ' + who + ' ')
}, 1000)
f.src = '/' + location.hash
</script>`
writeFileSync(FRAMES[390], framePage(390, 844))
writeFileSync(FRAMES[768], framePage(768, 1024))
const server = await startServer()
let failed = 0
let pages = 0
const report = (name, bad) => {
  pages++
  if (bad.length) failed++
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}${bad.length ? '\n     ' + bad.join('\n     ') : ''}`)
}

const phone = (hash, lang, w = 390) => {
  const p = load((w === 390 ? '_frame.html' : `_frame${w}.html`) + hash, { lang, shot: lang === 'en' && w === 390 ? `${hash.slice(2) || 'overview'}-phone.png` : undefined })
  const m = p.dom.match(/PHONE (\d+) (\d+) ([^ ]*)/)
  if (!m) return [`${w} px frame not measured`]
  return Number(m[1]) > Number(m[2]) ? [`page is ${m[1]} px wide in a ${m[2]} px frame (sticks out furthest: ${m[3]})`] : []
}
// Contents list: one link per chapter, in order.
// Japanese page: no English-only line of 4+ words in the page body (external source links excepted; they cite English titles).
const englishLines = (dom) =>
  mainOf(dom)
    .replace(/<a [^>]*href="http[^>]*>[\s\S]*?<\/a>/g, '')
    .split(/<[^>]+>/)
    .map((x) => x.replace(/&[a-z]+;/g, ' ').trim())
    .filter((x) => /[A-Za-z]+(?: [A-Za-z]+){3,}/.test(x) && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(x))

// Measured values read the same in both languages: each number with a decimal point or three or more digits is on
// the English and the Japanese page the same number of times (figures aside: their tick labels are not translated text).
const numbers = (dom) => {
  const seen = new Map()
  const text = mainOf(dom).replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ')
  for (const v of text.match(/\d+(?:,\d{3})+(?:\.\d+)?|\d+\.\d+|\d{3,}/g) ?? []) seen.set(v, (seen.get(v) ?? 0) + 1)
  return seen
}
const parity = (enDom, jaDom) => {
  const [e, j] = [numbers(enDom), numbers(jaDom)]
  const off = [...new Set([...e.keys(), ...j.keys()])].filter((v) => e.get(v) !== j.get(v)).map((v) => `${v} (en ${e.get(v) ?? 0}, ja ${j.get(v) ?? 0})`)
  return off.length ? [`numbers differ between English and Japanese: ${off.slice(0, 8).join(', ')}`] : []
}

const contents = (dom) => {
  const links = [...dom.matchAll(/<a href="#\/([\w-]+)"/g)].map((m) => m[1])
  return links.join() === CHAPTERS.map((c) => c.id).join() ? [] : [`contents links ${links.join()}`]
}

const overviewDom = {}
try {
  // Overview: the empty hash, "#/" and an unknown chapter all land on it.
  for (const lang of ['en', 'ja']) {
    for (const hash of ['', '#/', '#/nope']) {
      const p = load(hash, { lang, shot: lang === 'en' && !hash ? 'overview.png' : undefined })
      const bad = [...p.consoleErrors.map((e) => `console: ${e.slice(-160)}`), ...contents(p.dom)]
      if (!/id="overview"/.test(p.dom)) bad.push('overview not shown')
      if (/class="chapter"/.test(p.dom)) bad.push('a chapter is open on the overview')
      if (/class="pipe"/.test(p.dom)) bad.push('pipeline diagram on the overview')
      // One card per chapter, each linking to it and showing a number.
      for (const ch of CHAPTERS) {
        const card = p.dom.match(new RegExp(`id="card-${ch.id}" class="ov-card k-\\w+" href="#/${ch.id}">(.*?)</a>`, 's'))?.[1]
        if (!card) bad.push(`no card for ${ch.id}`)
        else if (!/class="ov-value num">[^<]*\d/.test(card)) bad.push(`card ${ch.id} has no number`)
        if (card && !/<svg class="ov-thumb"[^>]*>.*?<rect class="on"/s.test(card)) bad.push(`card ${ch.id} has no thumbnail with a lit bar`)
      }
      // Pixel Fall: drawn (canvas and its line layer), one step lit, all eight steps, three pictures.
      const fall = p.dom.match(/<section class="fall"[\s\S]*?<\/section>/)?.[0] ?? ''
      if (!/<canvas/.test(fall) || !/class="fall-marks"/.test(fall)) bad.push('Pixel Fall is not drawn')
      if ((fall.match(/<button id="fall-\w+" type="button" aria-current="step"/g) ?? []).length !== 1) bad.push('Pixel Fall does not light exactly one step')
      if ((fall.match(/id="fall-scene-\d"/g) ?? []).length !== 3) bad.push('Pixel Fall does not offer three pictures')
      if (lang === 'ja') for (const line of englishLines(p.dom)) bad.push(`English left on the Japanese overview: "${line.slice(0, 80)}"`)
      if (!hash) overviewDom[lang] = p.dom
      report(`overview at "${hash}" (${lang})`, bad)
    }
    report(`overview at 390 px (${lang})`, phone('', lang))
    if (lang === 'en') report('overview at 768 px (en)', phone('', lang, 768))
    const still = load('', { lang, reduce: true }).dom.match(/class="fall-stage" data-step="(\w+)" data-pos="([\d.]+)"/)
    report(`Pixel Fall under reduced motion opens on the answer (${lang})`, still?.[1] === 'check' && still[2] === '7.00' ? [] : [`got ${still?.[0] ?? 'no figure'}`])
  }
  report('overview: numbers equal in English and Japanese', parity(overviewDom.en, overviewDom.ja))
  const titles = []
  for (const ch of CHAPTERS) {
    const hash = `#/${ch.id}`
    const en = load(hash, { shot: `${ch.id}.png` })
    const ja = load(hash, { lang: 'ja' })
    const e = mainOf(en.dom)
    const bad = [...en.consoleErrors, ...ja.consoleErrors].map((x) => `console: ${x.slice(-160)}`)
    bad.push(...contents(en.dom))
    if (!e.includes(`class="chapter" id="${ch.id}"`)) bad.push(`chapter ${ch.id} is not the one open`)
    if (!new RegExp(`href="${hash}" aria-current="page"`).test(en.dom)) bad.push('contents does not mark this chapter')
    if (!h1Of(e)) bad.push('no chapter title (h1)')
    if (ch.svg && !/<svg/.test(e)) bad.push('no svg figure drawn')
    if (!/<(table|svg|input)/.test(e)) bad.push('no table, figure or control')
    const marks = (e.match(/class="mark"/g) ?? []).length
    if (marks !== (ch.marks ?? 0)) bad.push(`${marks} measured ticks on sliders, expected ${ch.marks ?? 0}`)
    // Steps: exactly one part is lit; they play on their own (step 2 within 1 s, no click); reduced motion keeps step 1.
    const lits = (e.match(/data-lit="true"/g) ?? []).length
    const stepOf = (dom) => mainOf(dom).match(/class="steps-count">Step (\d+) \/ (\d+)</)
    if (ch.steps) {
      const still = stepOf(load(hash, { reduce: true }).dom)
      const early = stepOf(load(hash, { budget: 1000 }).dom)
      if (still?.[1] !== '1' || still?.[2] !== String(ch.steps)) bad.push(`reduced motion: counter ${still?.[0] ?? 'missing'}, expected Step 1 / ${ch.steps}`)
      if (early?.[1] !== '2') bad.push(`figure does not move within 1 s without a click (counter ${early?.[0] ?? 'missing'})`)
    }
    // Slider plays on its own: its value is the still frame under reduced motion and has moved one step after 1 s, no click.
    if (ch.play) {
      const [id, still0, early0] = ch.play
      const valOf = (dom) => mainOf(dom).match(new RegExp(`for="${id}">[^<]*<b class="num">([\\d.]+)`))?.[1]
      const still = valOf(load(hash, { reduce: true }).dom)
      const early = valOf(load(hash, { budget: 1000 }).dom)
      if (still !== still0) bad.push(`reduced motion: ${id} ${still}, expected ${still0}`)
      if (early !== early0) bad.push(`figure does not move within 1 s without a click (${id} ${early}, expected ${early0})`)
    }
    if (lits !== (ch.steps ? 1 : 0)) bad.push(`${lits} parts lit, expected ${ch.steps ? 1 : 0}`)
    // Every number cites its source: the chapter links at least one of the author's repos or a paper.
    if (!/<a [^>]*href="https:\/\/(github\.com\/AungKaung1928\/|arxiv\.org\/)/.test(e)) bad.push('no source link (repo or arXiv)')
    const kana = mainOf(en.dom).replace(/<[^>]+>/g, ' ').match(/[\u3040-\u30ff\u4e00-\u9fff]+/g)
    if (kana) bad.push(`Japanese left on the English page: "${kana.slice(0, 3).join(' ')}"`)
    for (const line of englishLines(ja.dom)) bad.push(`English left on the Japanese page: "${line.slice(0, 80)}"`)
    if (!/<html lang="ja"/.test(ja.dom)) bad.push('Japanese page does not set <html lang="ja">')
    if (h1Of(mainOf(ja.dom)) === h1Of(e)) bad.push(`title not translated in ja: "${h1Of(e)}"`)
    bad.push(...parity(en.dom, ja.dom))
    // Pipeline diagram: exactly one node lit, the caption names this chapter, Back/Next open the chapters around it.
    const i = CHAPTERS.indexOf(ch)
    const lit = en.dom.match(/class="pipe-node k-\w+ on"[^>]*aria-current="step"/g) ?? []
    if (lit.length !== 1) bad.push(`diagram lights ${lit.length} nodes, expected 1`)
    const label = en.dom.match(new RegExp(`href="${hash}" aria-current="page">([^<]+)<`))?.[1]
    if (!label || !en.dom.includes(`<strong>${label}</strong>`)) bad.push('diagram caption does not name this chapter')
    const around = [CHAPTERS.at(i - 1).id, CHAPTERS[(i + 1) % CHAPTERS.length].id]
    if (!en.dom.includes(`id="pipe-back" class="pipe-btn" href="#/${around[0]}"`)) bad.push(`Back does not open #/${around[0]}`)
    if (!en.dom.includes(`id="pipe-next" class="pipe-btn" href="#/${around[1]}"`)) bad.push(`Next does not open #/${around[1]}`)
    if (!/id="pipe-play"/.test(en.dom)) bad.push('no Play button')
    // Bottom Back/Next: the chapter before/after by number, the overview past either end.
    const prev = CHAPTERS[i - 1]?.id
    const next = CHAPTERS[i + 1]?.id
    if (!en.dom.includes(`id="ch-back" href="#/${prev ?? ''}"`)) bad.push(`bottom Back does not open #/${prev ?? ''}`)
    if (!en.dom.includes(`id="ch-next" href="#/${next ?? ''}"`)) bad.push(`bottom Next does not open #/${next ?? ''}`)
    if (next && !new RegExp(`id="ch-next"[^>]*>.*?class="ch-nav-name">${i + 2} `, 's').test(en.dom)) bad.push('bottom Next does not name the next chapter')
    titles.push(h1Of(e))
    report(hash, bad)
    for (const lang of ['en', 'ja']) report(`${hash} at 390 px (${lang})`, phone(hash, lang))
    report(`${hash} at 768 px (en)`, phone(hash, 'en', 768))
  }
  // Each route opens its own chapter: a route wired to another chapter's component repeats that title.
  report('every chapter route shows its own title', new Set(titles).size === CHAPTERS.length ? [] : [`titles: ${titles.join(' | ')}`])
} finally {
  server.kill()
  for (const f of Object.values(FRAMES)) rmSync(f, { force: true })
}

console.log(`${pages - failed}/${pages} checks passed, screenshots in verify-out/`)
process.exit(failed ? 1 : 0)
