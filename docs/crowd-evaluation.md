# Headcount evaluation

Tested in local desktop Chrome on still images from the [ShanghaiTech dataset mirror](https://huggingface.co/datasets/KTAEHWA/shanghaitech-crowd-counting). Images are excluded from this repository. The reference column contains the dataset annotation. Counts below are approximate and have not been validated on Somnath footage.

## Development examples

The first three rows of each test split informed the Dense crowd default of 25%. Before used the previous single-frame YOLOS-Tiny pipeline. These examples are useful for comparing behavior during development.

| Split | Image | Reference | Before | Dense crowd |
|---|---|---:|---:|---:|
| A | IMG_1 | 172 | 27 | 158 |
| A | IMG_10 | 502 | 62 | 439 |
| A | IMG_100 | 389 | 22 | 362 |
| B | IMG_1 | 23 | 17 | 28 |
| B | IMG_10 | 181 | 23 | 221 |
| B | IMG_100 | 157 | 33 | 162 |

## Additional examples

After choosing the Dense threshold, the same mode ran on rows 13–15 (zero-based) of each test split. The mean absolute error on these six images was 135.2 people. The browser took about 2–4.4 seconds per dense scan after loading the model on this machine.

| Split | Image | Reference | Dense crowd |
|---|---|---:|---:|
| A | IMG_110 | 1,021 | 558 |
| A | IMG_111 | 452 | 281 |
| A | IMG_112 | 256 | 358 |
| B | IMG_110 | 110 | 147 |
| B | IMG_111 | 20 | 30 |
| B | IMG_112 | 131 | 159 |

During further tuning, smaller tiles with a 15% threshold (Tiny heads) gave 938 on A/IMG_110 and 578 on A/IMG_112. Review for false positives before accepting any reading. The score slider controls individual detections. Mean detection score cannot establish the accuracy of the total.

The [model card](https://huggingface.co/tinylens/head-detector-small) describes general head detection. Hidden heads, blurry distant subjects, objects resembling heads, and extreme camera angles can produce large errors. Check representative annotated footage from each camera before any operational use.
