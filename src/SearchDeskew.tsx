import { DESKEW, DESKEW_DRIVE, DESKEW_SPEED, NEAR_M, deskew } from './content/deskew'
import { TOL, signed } from './content/search'
import { useLang } from './i18n'

const pm = ([m, s]: [number, number]) => `${signed(m)} ± ${s.toFixed(2)}`
const N = {
  drive: DESKEW_DRIVE,
  speed: DESKEW_SPEED.toFixed(1),
  metres: (DESKEW_SPEED * 0.1).toFixed(1),
  near: NEAR_M,
  yaw0: signed(deskew('all', 'none').yaw[0]),
  yaw1: signed(deskew('all', 'cw').yaw[0]),
  spreadCw: deskew('all', 'cw').yaw[1].toFixed(2),
  spreadWrong: deskew('all', 'wrong').yaw[1].toFixed(2),
  nearPitch: signed(deskew('near', 'none').pitch[0]),
  nearPitchCw: signed(deskew('near', 'cw').pitch[0]),
  nearSpread: deskew('near', 'none').yaw[1].toFixed(2),
  nearSpreadCw: deskew('near', 'cw').yaw[1].toFixed(2),
  subsets: deskew('all', 'none').subsets,
}

const T = {
  en: {
    title: 'Is it motion distortion?',
    cols: ['Points used', 'Motion correction', 'Yaw found', 'Pitch found'],
    ranges: { all: 'All ranges', near: `Under ${N.near} m` },
    fixes: { none: 'None', cw: 'Clockwise spin', wrong: 'Wrong spin (control)' },
    note: `A spinning LiDAR needs 0.1 s for one sweep, and at ${N.speed} m/s (drive ${N.drive}) the car moves ${N.metres} m in that time. KITTI raw scans are not corrected for it. Moving every point to the camera's trigger time, from the logged speed and yaw rate, shifts the yaw found from ${N.yaw0}° to ${N.yaw1}°, and the same correction with the wrong spin direction doubles the spread between subsets (${N.spreadWrong}° against ${N.spreadCw}°). So the effect is real and small, about 0.1°. It does not explain the other failure on this drive: with only the points under ${N.near} m the search lands at ${N.nearPitch}° of pitch and scatters by ${N.nearSpread}° in yaw, and the correction leaves that as it is (${N.nearPitchCw}°, ${N.nearSpreadCw}°). The cause of that is open.`,
    caveat: `Mean ± spread over ${N.subsets} subsets of the frames, both edge types, the offset from KITTI's calibration (0 is a perfect find; the test allowed ${TOL.yaw}° of yaw and ${TOL.pitch}° of pitch). Constant speed and yaw rate are assumed within one sweep. One drive. The spin direction used (clockwise seen from above) is the one the wrong-spin control supports on this drive; the KITTI readme describes the rotation as counter-clockwise, and that disagreement is not settled here.`,
    source: 'camera-lidar-perception runs/deskew_0002_both_*.json, score_optimum_both_near15.json',
  },
  ja: {
    title: '動きによる歪みが原因か',
    cols: ['使う点', '動きの補正', '見つかったヨー', '見つかったピッチ'],
    ranges: { all: 'すべての距離', near: `${N.near} m 未満` },
    fixes: { none: 'なし', cw: '時計回りとして補正', wrong: '逆回りとして補正 (対照)' },
    note: `回転式の LiDAR は 1 周に 0.1 秒かかり、${N.speed} m/s (走行 ${N.drive}) ではその間に車が ${N.metres} m 進みます。KITTI raw のスキャンはこれを補正していません。記録された速度とヨーレートを使って、すべての点をカメラの撮影時刻に合わせると、見つかるヨーは ${N.yaw0}° から ${N.yaw1}° に動きます。回転方向を逆にして同じ補正をすると、サブセット間のばらつきが 2 倍になります (${N.spreadWrong}° 対 ${N.spreadCw}°)。つまり効果は本物ですが小さく、0.1° ほどです。この走行のもう 1 つの失敗は、これでは説明できません。${N.near} m 未満の点だけを使うと、探索はピッチ ${N.nearPitch}° に落ち、ヨーは ${N.nearSpread}° ばらつきます。補正してもそのままです (${N.nearPitchCw}°、${N.nearSpreadCw}°)。この原因はまだ分かっていません。`,
    caveat: `フレームの ${N.subsets} 個のサブセットでの平均 ± ばらつき、エッジは両方の種類、値は KITTI のキャリブレーションからのずれです (0 なら完全に一致。テストの許容はヨー ${TOL.yaw}°、ピッチ ${TOL.pitch}°)。1 周の間、速度とヨーレートは一定と仮定しています。走行は 1 本です。ここで使った回転方向 (上から見て時計回り) は、この走行で逆回転の対照が支持する方です。KITTI の readme は反時計回りと説明していて、この食い違いはここでは解決していません。`,
    source: 'camera-lidar-perception runs/deskew_0002_both_*.json、score_optimum_both_near15.json',
  },
}

/** Chapter 10: sweep motion compensation on the fast drive, with a wrong-spin control and a near-only variant. */
export function SearchDeskew() {
  const t = T[useLang()]
  return (
    <section className="panel" aria-labelledby="sr-deskew-h">
      <h2 id="sr-deskew-h">{t.title}</h2>
      <div className="table-scroll">
        <table className="fu-table" id="sr-deskew">
          <thead>
            <tr>
              {t.cols.map((c, i) => (
                <th key={c} scope="col" className={i > 1 ? 'num' : undefined}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DESKEW.map((r) => (
              <tr key={`${r.range}-${r.fix}`}>
                <th scope="row">{t.ranges[r.range]}</th>
                <td>{t.fixes[r.fix]}</td>
                <td className="num">{pm(r.yaw)}°</td>
                <td className="num">{pm(r.pitch)}°</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">{t.note}</p>
      <p className="muted">{t.caveat}</p>
      <p className="muted">
        <a href="https://github.com/AungKaung1928/camera-lidar-perception" lang="en">
          {t.source}
        </a>
      </p>
    </section>
  )
}
