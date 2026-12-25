# Features

What a visitor can do, and what `scripts/verify.sh` checks for each. Run it after any change: it builds the site,
serves `dist/` with `vite preview`, loads every route in headless Chrome (English and Japanese) and exits non-zero
when any item is broken. Screenshots land in `verify-out/` (not committed).

| Feature | Where | Checked by verify.sh |
| --- | --- | --- |
| Overview | `#/`, empty hash, unknown route | overview shown, no chapter open, no diagram; one card per chapter linking to it, each with a number computed from that chapter's data |
| Pixel Fall: one picture from pixels to table positions in 8 steps; Play, scrubber (arrows walk the steps, Home / End), step buttons, 3 pictures, plain or patterned paint | top of the overview | verify.mjs: drawn, one step lit, 3 pictures, no English on the Japanese page, reduced motion opens on step 8; keys.mjs: moves on its own, Pause holds, 6 → 15 peaks with new paint, arrow right → step 5. Without WebGL 2, or after six frames in a row slower than 250 ms, the steps are still pictures |
| Contents list opens each chapter | `nav` at the top, links `#/<chapter>` | 12 links in reading order on every page; the open chapter is marked `aria-current` |
| Pipeline diagram on every chapter | top of `#/<chapter>`: Camera → Image → Detector → Heatmap → Peak pick → Coordinates → mAP, one hue per part type, legend once | exactly one node lit; caption names the chapter; Back/Next open the chapters before and after (wrapping); Play present; not on the overview |
| One chapter per screen | `#/<chapter>` | that chapter alone in `main`; all 12 routes show 12 different titles |
| How big is one pixel? | `#/camera` | title, a table or control |
| Classical or learned? | `#/detect` | title, a table or control (then a table of the same methods on the fixed look; last part: strip plot and table of five training seeds) |
| Ask for a coordinate | `#/keypoints` | title, SVG plot (last part: table of the network in 8-bit integers with different parts kept in float) |
| What mAP sees | `#/map` | title, SVG box overlap (last part: table of AP per class and recall by visibility, classical against learned) |
| Max-pool is the NMS | `#/peaks` | title, SVG peak grid |
| Same detector, real photos | `#/real` | title, a table or control; keys.mjs: the image and model buttons swap the table of where confident detections land; a table of image statistics (detail, saturation, noise) for the photos and each sim look |
| Shrink the detector | `#/int8` | title, a table or control (then a table of three calibration methods; last part: per-operator profile of four variants) |
| One degree off | `#/fusion` | title, SVG plot (formula line, measured depth-range means); last part: table of the edge-score change by height above the ground |
| What the box keeps | `#/box` | title, SVG sketch (camera box to scale, points after the error) |
| Find the error without labels | `#/search` | title, SVG plane (subset optima of the open drive, prediction frame, other drives' means); keys.mjs: choosing a score and a drive changes the dots and the readout; last part: table of the search with sweep motion correction on the fast drive |
| Where is the ground? | `#/ground` | title, SVG side view (level cut, ground at the fitted tilt, the stretch where ground passes the cut); keys.mjs: a scan button changes the tilt, arrows on the distance slider change the rise |
| Augment or randomise? | `#/augment` | title, a table or control; keys.mjs: the scored-on buttons swap the eight bar values |
| Bottom Back / Next | end of every chapter, and the arrow keys (not while a slider has focus) | links open the chapter before/after, the overview past either end; Next names the next chapter by number |
| Phone contents row | ≤ 600 px: one sideways row, open chapter scrolled into view and underlined | covered by the 390 px width check |
| English / Japanese | header buttons, browser language | every chapter title differs between `en` and `ja`; each number with a decimal point or three or more digits appears equally often on both pages (overview and every chapter) |
| Phone width | 390 px | no sideways page scroll on the overview or any chapter, either language |
| Tablet width | 768 px | no sideways page scroll on the overview or any chapter (English) |
| No runtime errors | whole page | no console errors in either language |
| Figures move on their own | every chapter, within 1 s, no click; any key or pointer stops; Replay restarts (Real, Map, Peaks, Keypoints); none under reduced motion | verify.mjs: slider value still / after 1 s; keys.mjs: key stops, Replay restarts, Int8 bars animate, no Replay under reduced motion |
| Visible keyboard focus | every Tab stop on all 12 chapters | keys.mjs tabs each chapter until focus leaves the page |
| Data equals its source | every file in `src/data` | unit tests pin sha256; scripts/sources.mjs refetches each source file at its pinned commit |

`scripts/keys.mjs` (CI, Node 22+, Linux Chrome) presses real keys over the DevTools protocol: arrow keys between
chapters, left from chapter 1 to the overview, Pixel Fall on the overview, arrows inside a slider stay in the chapter, Play advances one chapter
and stops on the last, step buttons, visible focus on every Tab stop of every chapter, Replay after a key stops a
figure, Int8 bars animating (and not under reduced motion), and the EN/JA toggle surviving a reload.

Chrome: `google-chrome` or `chromium` on PATH, the Windows Chrome under WSL, or `CHROME=/path/to/chrome`.
