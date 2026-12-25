# Robot Perception

**Live: https://pixels-to-pose.vercel.app** · English / 日本語

Course 1, Pixels to Pose: how a robot turns camera pixels into a scored pose, in twelve chapters where every number except the chapter 1 pixel size (a formula) is measured. For example, a 27k-parameter soft-argmax head finds the cube to 0.59 mm median error.

<img src="docs/media/pixel-fall.webp" width="720" alt="Pixel Fall: the pixels of one picture group into cells, rise into score towers, are cut to six peaks, become boxes, then fall along their camera rays onto the table, where the largest position error, 40.9 mm, is marked; last, the same scene with patterned paint grows false towers">

**Pixel Fall**, on the home page, follows one picture through the network down to millimetres on the table. Each of its 36,864 tiles is a real pixel, each tower a real score of the trained detector, and in the last step every pixel moves along its own camera ray. It stops at the largest error: 40.9 mm, on an object that is 39 % hidden. Switch the paint and the same scene, object for object, gets 15 peaks instead of 6. Over 2,000 test pictures the median position error is 5.27 mm, and 5.29 mm with perfect boxes: the step from box to table is the limit, not the network.

| Chapter | Number on its card |
|---|---|
| 1. How big is one pixel? | 2.72 mm/px: width one pixel covers on the cube-centre plane 0.42 m from the lens, 128 px (computed from the pinhole formula, not measured) |
| 2. Classical or learned? | 0.76 → 0.59 mm median error, OpenCV with one scalar fitted on training data → learned (OpenCV without it: 3.19 mm, same validation split). Corrected 2026-12-23: a half-pixel error had made the OpenCV number 1.91 mm. The learned head is ahead with all 5 training seeds (0.51 to 0.68 mm) |
| 3. Ask for a coordinate | 0.75 → 0.59 mm median error, flatten head → soft-argmax (as 8-bit integers the same network gets 1.03 mm, worse than the OpenCV baseline; 0.68 mm with the soft-argmax kept in float) |
| 4. What mAP sees | 0.69 / 0.14 AP50 / mAP for a 7 px box shift |
| 5. Max-pool is the NMS | 0.18 ms to decode peaks with a max-pool |
| 6. Same detector, real photos | 0.91 → 0.006 mAP, renders → real photos (0.015 after training on textured renders: better, still not usable; on the photos 353 of the 398 confident detections are called box, 264 of them on no object) |
| 7. Shrink the detector | 2.6× faster with INT8, one CPU thread (pruning half the channels leaves 49 % of the multiply-adds and still 63 % of the time) |
| 8. One degree off | 12.6 px shift of far LiDAR points in the image for 1° of pitch error (real KITTI drive; a label-free edge check sees +1° in 93 % of frames and −1° in 45 %, because its score is lower at −1° than at the true calibration) |
| 9. What the box keeps | 59 % of a far object's LiDAR points still land in its camera box at 2° of yaw error (82 % under 20 m; real KITTI drive) |
| 10. Find the error without labels | 0 / 3 held-out drives where a label-free search found the pitch calibration within 0.3° (yaw within 0.2°: 2 of 3; real KITTI drives) |
| 11. Where is the ground? | 0.82–0.84 of the ground points are ground for both a fixed height cut and a fitted plane (6 real KITTI LiDAR scans; the plane fit takes 69–94 ms a scan, the cut 0.40–0.67 ms) |
| 12. Augment or randomise? | 0.15 → 0.52 mAP on randomised renders when a detector trained on one fixed look gets photometric augmentation; training on randomised renders gives 0.87 (8 detectors, one budget, one seed) |

The numbers come from [mujoco-cube-pose-cnn](https://github.com/AungKaung1928/mujoco-cube-pose-cnn), [mujoco-clutter-detect](https://github.com/AungKaung1928/mujoco-clutter-detect) and, for chapters 8 to 10, [camera-lidar-perception](https://github.com/AungKaung1928/camera-lidar-perception) (real KITTI raw data), for chapter 11 [go2-perception-pipeline](https://github.com/AungKaung1928/go2-perception-pipeline) (real KITTI scans and a ray-cast model), plus Levine et al. 2016 (spatial softmax, [arXiv 1504.00702](https://arxiv.org/abs/1504.00702)) and Zhou et al. 2019 (CenterNet, [arXiv 1904.07850](https://arxiv.org/abs/1904.07850)). Tests keep the page, this README and the data in agreement; every file in `src/data` is a byte copy of a run file in those repos, and CI compares each one with its source at a pinned commit (`scripts/sources.mjs`).

## Run it

Node 22, no GPU.

```bash
git clone <this repo URL>
cd pixels-to-pose
npm ci          # first time only
npm run dev     # http://localhost:5173
```

Checks: `npm test`, `npm run lint`, `npm run build`. The two browser checks, `node scripts/verify.mjs` and `node scripts/keys.mjs`, need the build and a Chrome (`CHROME=/path/to/chrome` if it is not on PATH): [docs/FEATURES.md](docs/FEATURES.md).

MIT licence.
