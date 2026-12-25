// Presses real keys in headless Chrome (DevTools protocol) and exits non-zero when keyboard use is broken:
// arrow keys move between chapters, arrows inside a slider stay in the slider, Play walks the
// chapters, step buttons walk a chapter, every Tab stop on every chapter shows focus, and Replay restarts a stopped figure. Needs Node 22+ (built-in WebSocket) and a Chrome whose debug port this
// process can reach (Linux CI). Run after `npm run build`.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PORT = 4182
const DEBUG = 9229
const BASE = `http://localhost:${PORT}/`
// No Windows Chrome here (verify.mjs accepts one): its debug port is not reachable from WSL.
const CHROME = [process.env.CHROME, 'google-chrome', 'chromium', 'chromium-browser']
  .filter(Boolean)
  .find((c) => (c.includes('/') ? existsSync(c) : spawnSync('which', [c]).status === 0))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function until(what, probe) {
  for (let i = 0; i < 75; i++) {
    try {
      const v = await probe()
      if (v) return v
    } catch {
      // not up yet
    }
    await sleep(200)
  }
  throw new Error(`${what} did not start`)
}

if (typeof WebSocket === 'undefined') {
  console.error(`keys.mjs needs Node 22+ (built-in WebSocket); this is ${process.version}`)
  process.exit(2)
}
if (!CHROME) {
  console.error('no Linux Chrome found: set CHROME=/path/to/chrome')
  process.exit(2)
}

const profile = mkdtempSync(join(tmpdir(), 'keys-'))
const vite = spawn(join(ROOT, 'node_modules/.bin/vite'), ['preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
const chrome = spawn(
  CHROME,
  ['--headless=new', '--disable-gpu', '--no-first-run', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, '--window-size=1280,1600', 'about:blank'],
  { stdio: 'ignore' },
)

let failed = 0
let checks = 0
const report = (name, bad) => {
  checks++
  if (bad.length) failed++
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}${bad.length ? '\n     ' + bad.join('\n     ') : ''}`)
}

try {
  await until('preview server', async () => (await fetch(BASE)).ok)
  const target = await until('Chrome debug port', async () => {
    const list = await (await fetch(`http://127.0.0.1:${DEBUG}/json/list`)).json()
    return list.find((t) => t.type === 'page')
  })
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((res, rej) => {
    ws.onopen = res
    ws.onerror = rej
  })
  let id = 0
  const pending = new Map()
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data)
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg)
      pending.delete(msg.id)
    }
  }
  // If Chrome dies, a call with no answer would wait for ever and the preview server child keeps Node alive:
  // a closed socket fails every waiting call and every later one, so the script ends with an error instead.
  ws.onclose = () => {
    for (const f of pending.values()) f({ error: { message: 'connection to Chrome closed' } })
    pending.clear()
  }
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      if (ws.readyState !== WebSocket.OPEN) return rej(new Error(`${method}: connection to Chrome closed`))
      const n = ++id
      pending.set(n, (msg) => (msg.error ? rej(new Error(`${method}: ${msg.error.message}`)) : res(msg.result)))
      ws.send(JSON.stringify({ id: n, method, params }))
    })
  const js = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result.value
  const KEYS = { ArrowRight: 39, ArrowLeft: 37, Tab: 9, Shift: 16 }
  const press = async (key) => {
    for (const type of ['rawKeyDown', 'keyUp']) {
      await send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: KEYS[key], nativeVirtualKeyCode: KEYS[key] })
    }
    await sleep(150)
  }
  const open = async (hash) => {
    // A hash change keeps the old document (and its focus position); pass through a blank page for a fresh one.
    await send('Page.navigate', { url: 'about:blank' })
    await until('blank page', () => js(`location.href === 'about:blank'`))
    await send('Page.navigate', { url: BASE + hash })
    await until(`page ${hash}`, () => js(`!!document.querySelector('h1') && location.hash === '${hash}'`))
    await sleep(300)
  }
  await send('Page.enable')
  await send('Runtime.enable')

  // Arrow keys move between chapters; left from chapter 1 is the overview.
  await open('#/map')
  const seen = []
  for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowLeft']) {
    await press(k)
    seen.push(await js('location.hash'))
  }
  const want = ['#/peaks', '#/map', '#/keypoints']
  report('arrow keys: right, left, left from #/map', seen.join() === want.join() ? [] : [`went ${seen.join(' → ')}, expected ${want.join(' → ')}`])
  await open('#/camera')
  await press('ArrowLeft')
  const home = await js(`location.hash + ' ' + !!document.getElementById('overview')`)
  report('arrow left from chapter 1 opens the overview', home === '#/ true' ? [] : [`got ${home}, expected #/ true`])

  // Pixel Fall on the overview: plays on its own, arrows on its scrubber walk the steps, new paint changes the count of peaks.
  const fall = `document.querySelector('.fall-stage')?.dataset`
  await open('#/')
  await until('Pixel Fall', () => js(`!!document.querySelector('.fall-marks')`))
  await until('Pixel Fall to move on its own', () => js(`Number(${fall}.pos) > 0`))
  await js(`document.getElementById('fall-play').click()`)
  await sleep(100)
  const held = await js(`${fall}.pos`)
  await sleep(1500)
  report('Pixel Fall plays on open and Pause holds it', (await js(`${fall}.pos`)) === held ? [] : [`moved from ${held} to ${await js(`${fall}.pos`)} after Pause`])
  await js(`(document.getElementById('fall-peaks').click(), document.getElementById('fall-scrub').focus())`)
  await until('step 4', () => js(`${fall}.pos === '3.00'`))
  const before4 = await js(`document.querySelector('.fall-value b').textContent`)
  await js(`document.getElementById('fall-painted').click()`)
  await sleep(300)
  const after4 = await js(`document.querySelector('.fall-value b').textContent`)
  await press('ArrowRight')
  await until('step 5', () => js(`${fall}.pos === '4.00'`))
  const step5 = await js(`location.hash + ' ' + ${fall}.step + ' ' + document.querySelectorAll('.fall-marks .box').length`)
  report('Pixel Fall: 6 peaks plain, 15 patterned; arrow right on the scrubber → step 5 with 15 boxes', before4 === '6' && after4 === '15' && step5 === '#/ boxes 15' ? [] : [`peaks ${before4} → ${after4}, then ${step5}`])

  // Two quick presses are two steps: the second counts from the step the figure is moving to, not from where it is.
  await js(`(() => { const r = document.getElementById('fall-scrub'); const go = (key) => r.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); go('ArrowLeft'); setTimeout(() => go('ArrowLeft'), 60) })()`)
  await sleep(200)
  await until('Pixel Fall to stop', async () => { const a = await js(`${fall}.pos`); await sleep(400); return a === (await js(`${fall}.pos`)) })
  const two = await js(`${fall}.pos`)
  report('Pixel Fall: two quick arrow presses go back two steps, 5 → 3', two === '2.00' ? [] : [`stopped at ${two}, expected 2.00`])

  // Arrows inside a slider move the slider, not the chapter.
  await open('#/keypoints')
  const before = await js(`(document.getElementById('kp-pos').focus(), document.getElementById('kp-pos').value)`)
  await press('ArrowRight')
  const after = await js(`location.hash + ' ' + document.getElementById('kp-pos').value`)
  report('arrow right in a slider stays in the chapter and moves the slider', after.startsWith('#/keypoints ') && after.split(' ')[1] !== before ? [] : [`slider ${before} → ${after}`])

  // The drag hint under the first slider shows until the reader moves a control, then goes.
  await open('#/keypoints')
  const hint = `getComputedStyle(document.getElementById('kp-pos').closest('label'), '::after').content`
  const shown = await js(hint)
  await js(`document.getElementById('kp-pos').focus()`)
  await press('ArrowRight')
  const gone = await js(hint)
  report('drag hint shown on open, gone after the first slider move', shown.includes('drag') && gone === 'none' ? [] : [`before: ${shown}, after: ${gone}`])

  // Play opens the next chapter after one beat (2.4 s), lights its node, and stops on the last chapter.
  await open('#/ground')
  await js(`document.getElementById('pipe-play').click()`)
  await sleep(2800)
  const played = await js(`location.hash + ' ' + document.querySelector('.pipe-node[aria-current="step"]')?.id`)
  await sleep(2800)
  const stopped = await js(`location.hash + ' ' + document.getElementById('pipe-play').getAttribute('aria-pressed')`)
  report('Play: #/ground → #/augment, lights the image node, stops on the last chapter', [
    ...(played === '#/augment node-image' ? [] : [`after one beat: ${played}, expected #/augment node-image`]),
    ...(stopped === '#/augment false' ? [] : [`after two beats: ${stopped}, expected #/augment false`]),
  ])

  // Steps: Next three times on chapter 1 reaches step 4, lights the measured-results line, and disables Next.
  await open('#/camera')
  for (let k = 0; k < 3; k++) await js(`document.getElementById('step-next').click()`)
  await sleep(150)
  const stepped = await js(
    `[document.querySelector('.steps-count').textContent, document.querySelectorAll('[data-lit]').length, document.querySelector('[data-lit]')?.textContent.includes('0.76 mm'), document.getElementById('step-next').disabled].join(' | ')`,
  )
  report('Steps: Next ×3 on #/camera → step 4 / 4, results line lit, Next disabled', stepped === 'Step 4 / 4 | 1 | true | true' ? [] : [`got ${stepped}`])

  // Every Tab stop on every chapter page shows focus: a CSS outline, or the stroke the pipeline nodes draw instead.
  // Tab until focus leaves the page (back to body), so every stop is visited; fail if that takes more than 80 presses.
  for (const id of ['camera', 'detect', 'keypoints', 'map', 'peaks', 'real', 'int8', 'fusion', 'box', 'search', 'ground', 'augment']) {
    await open(`#/${id}`)
    const hidden = new Set()
    let stops = 0
    let wrapped = false
    for (let k = 0; k < 80 && !wrapped; k++) {
      await press('Tab')
      const f = await js(`(() => { const a = document.activeElement; if (!a || a === document.body) return 'body'
        const node = a.closest('.pipe-node'); const s = getComputedStyle(a)
        const ok = node ? getComputedStyle(node.querySelector('rect')).strokeWidth === '3px' : s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2
        return (ok ? 'ok ' : 'NO ') + (a.id || a.tagName + '.' + (a.className?.baseVal ?? a.className) + ':' + (a.textContent ?? '').trim().slice(0, 20)) })()`)
      if (f === 'body') wrapped = stops > 0
      else stops++
      if (f.startsWith('NO')) hidden.add(f.slice(3))
    }
    report(`every Tab stop on #/${id} shows focus (${stops} stops)`, [
      ...(wrapped ? [] : [`focus never left the page after ${stops} stops`]),
      ...(hidden.size ? [`no visible focus: ${[...hidden].join(', ')}`] : []),
    ])
  }

  // Int8 bars grow to their latency on open (CSS animation); under reduced motion they are drawn at full width at once.
  const anim = `[...document.querySelectorAll('.bar')].map((b) => b.getAnimations().map((a) => a.animationName).join('+')).join(',')`
  await open('#/int8')
  const moving = await js(anim)
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await open('#/int8')
  const still = await js(anim)
  await send('Emulation.setEmulatedMedia', { features: [] })
  report('Int8 bars grow on open; none animate under reduced motion', [
    ...(moving && moving.split(',').every((x) => x === 'bar-grow') ? [] : [`on open: '${moving}', expected bar-grow on every bar`]),
    ...(still && still.split(',').every((x) => x === '') ? [] : [`reduced motion: '${still}', expected no animation`]),
  ])

  // Replay: press a key (stops the self-playing figure), click Replay, the slider is back at its opening value and moves
  // again within 1.2 s; under reduced motion there is no Replay button.
  for (const [hash, input, button, start] of [
    ['#/real', 'real-thr', 'real-replay', '0'],
    ['#/map', 'map-shift', 'map-replay', '4'],
    ['#/peaks', 'peak-sep', 'peak-replay', '0.6'],
    ['#/keypoints', 'kp-pos', 'kp-replay', '7.4'],
  ]) {
    await open(hash)
    await sleep(2000)
    await press('Shift')
    const val = () => js(`document.getElementById('${input}').value`)
    const stopped = await val()
    await sleep(1200)
    const held = await val()
    await js(`document.getElementById('${button}').click()`)
    await sleep(100)
    const reset = await val()
    await sleep(1200)
    const moved = await val()
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await open(hash)
    const none = await js(`document.getElementById('${button}') === null`)
    await send('Emulation.setEmulatedMedia', { features: [] })
    report(`Replay on ${hash}: key stops, click restarts from ${start}`, [
      ...(held === stopped ? [] : [`still moving after a key: ${stopped} -> ${held}`]),
      ...(reset === start ? [] : [`after Replay: ${reset}, expected ${start}`]),
      ...(Number(moved) > Number(start) ? [] : [`not moving 1.2 s after Replay: ${moved}`]),
      ...(none ? [] : ['Replay button shown under reduced motion']),
    ])
  }

  // Chapter 10: a drive or a score button redraws the dots and the readout; a drive the new score has no run for
  // falls back to that score's first drive.
  await open('#/search')
  const read = () => js(`[document.querySelectorAll('.sr-dot').length, [...document.querySelectorAll('.readout dd')].slice(0, 2).map((d) => d.textContent).join(' / '), document.querySelector('[id^="sr-drive-"][aria-pressed="true"]').id].join(' | ')`)
  const click = async (id) => {
    await js(`document.getElementById('${id}').click()`)
    await sleep(150)
  }
  const opened = await read()
  await click('sr-drive-0005')
  const other = await read()
  await click('sr-score-oriented')
  await click('sr-drive-0013')
  const fresh = await read()
  await click('sr-score-ring')
  const fallback = await read()
  report('Search: drive and score buttons redraw the plane; a missing drive falls back to the first', [
    ...(opened === '8 | −0.85° ± 0.73° / −2.50° ± 0.00° | sr-drive-0001' ? [] : [`on open: ${opened}`]),
    ...(other !== opened && other.endsWith('sr-drive-0005') ? [] : [`after drive 0005: ${other}`]),
    ...(fresh.endsWith('sr-drive-0013') ? [] : [`after third score, drive 0013: ${fresh}`]),
    ...(fallback.endsWith('sr-drive-0005') && fallback !== other ? [] : [`after first score: ${fallback}`]),
  ])

  // Chapter 11: a scan button changes the tilt readout; arrow right on the distance slider raises the rise and stays in the chapter.
  await open('#/ground')
  const dds = () => js(`[...document.querySelectorAll('.readout dd')].map((d) => d.textContent).join(' | ')`)
  const g0 = await dds()
  await click('gr-scan-000002')
  const g1 = await dds()
  await js(`document.getElementById('gr-dist').focus()`)
  await press('ArrowRight')
  const g2 = await dds()
  const here = await js(`location.hash + ' ' + document.getElementById('gr-dist').value`)
  report('Ground: scan button changes the tilt, arrow right on the slider raises the rise', [
    ...(g0 === '1.8° | 0.62 m | 3.1× | 7.5 m' ? [] : [`on open: ${g0}`]),
    ...(g1 === '2.0° | 0.69 m | 3.5× | 6.6 m' ? [] : [`scan 000002: ${g1}`]),
    ...(g2 === '2.0° | 0.73 m | 3.6× | 6.6 m' && here === '#/ground 21' ? [] : [`after arrow right: ${g2} at ${here}`]),
  ])

  // Chapter 12: the scored-on buttons swap the eight bar values.
  await open('#/augment')
  const bars = () => js(`[...document.querySelectorAll('#aug-bars .bar-value')].map((d) => d.textContent).join(' ')`)
  const onHard = await bars()
  await click('aug-look-easy')
  const onEasy = await bars()
  report('Augment: the scored-on buttons swap the eight bar values', [
    ...(onHard === '0.1465 0.5214 0.1808 0.5065 0.8735 0.8742 0.8893 0.8857' ? [] : [`randomised renders: ${onHard}`]),
    ...(onEasy === '0.9013 0.8945 0.9093 0.9060 0.8683 0.8643 0.8844 0.8806' ? [] : [`fixed-look renders: ${onEasy}`]),
  ])

  // Chapter 6, where the detections land: the image and model buttons swap the count table and its readout.
  await open('#/real')
  const landed = () => js(`[document.querySelectorAll('#calls-table tbody tr').length, [...document.querySelectorAll('#calls-readout dd')].map((d) => d.textContent).join(' / ')].join(' | ')`)
  const onPhotos = await landed()
  await click('calls-images-sim')
  const onRenders = await landed()
  await click('calls-model-easy')
  const fixedLook = await landed()
  report('Real: image and model buttons swap the table of where detections land', [
    ...(onPhotos === '4 | 398 / 34 (9 %) / 299 (75 %) / 353 (89 %)' ? [] : [`photos: ${onPhotos}`]),
    ...(onRenders.startsWith('4 | 8,982 / 8,937 (99 %)') ? [] : [`renders: ${onRenders}`]),
    ...(fixedLook.startsWith('4 | 4,158 / ') && fixedLook !== onRenders ? [] : [`fixed-look model: ${fixedLook}`]),
  ])

  // Language toggle: clicking 日本語 switches the title and <html lang>, and the choice survives a reload.
  await open('#/map')
  const enTitle = await js(`document.querySelector('h1').textContent`)
  await js(`document.getElementById('lang-ja').click()`)
  await sleep(150)
  const switched = await js(`[document.documentElement.lang, document.querySelector('h1').textContent !== ${JSON.stringify(enTitle)}].join(' ')`)
  await open('#/map')
  const kept = await js(`[document.documentElement.lang, document.getElementById('lang-ja').getAttribute('aria-pressed')].join(' ')`)
  await js(`document.getElementById('lang-en').click()`)
  report('EN/JA toggle switches title and lang, and survives a reload', [
    ...(switched === 'ja true' ? [] : [`after click: ${switched}, expected ja true`]),
    ...(kept === 'ja true' ? [] : [`after reload: ${kept}, expected ja true`]),
  ])
} finally {
  chrome.kill()
  vite.kill()
  await sleep(300)
  rmSync(profile, { recursive: true, force: true })
}

console.log(`${checks - failed}/${checks} keyboard checks passed`)
process.exit(failed ? 1 : 0)
