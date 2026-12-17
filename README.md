# Driving Language Atlas

**Did the planner stop for the pedestrian?** Follow four seconds of an open-loop Qwen-Drive trajectory. At first contact with the crosswalk, **2.6 seconds** had elapsed. The lowest speed before entry was **4.60 m/s**.

[**Replay in English**](https://mmmmmzh.github.io/driving-language-atlas/crosswalk.html) · [**中文交互回放**](https://mmmmmzh.github.io/driving-language-atlas/crosswalk.html?lang=zh) · [Full atlas · 中文](https://mmmmmzh.github.io/driving-language-atlas/) · [Results · JSON](evidence/result-atlas.json)

[![Tracked motion and speed as the vehicle reaches the crosswalk. Open the interactive case.](assets/crosswalk-preview.gif)](https://mmmmmzh.github.io/driving-language-atlas/crosswalk.html)

### Try it in 30 seconds

1. Select **Minimum** to find the lowest speed before entry. The rule requires at least 0.5 seconds at or below 0.2 m/s.
2. Select **First contact** to see where the vehicle touches the crosswalk. Turn on **Hold model input** to distinguish the original observation from later frames in the driving log.
3. Switch to **0.5 s later**. The pedestrian’s center has moved outside the crossing, but their footprint still overlaps it. This second view shows the trajectory without assigning a verdict.

I built the viewer to compare the instruction, camera inputs, tracked trajectory and scoring rule. PDM tracks the model’s planned motion. Camera images after time zero come from the recorded drive. [Still image](assets/crosswalk-preview.svg) · [Case data](data.js) · [Viewer code](crosswalk-guide.js)

### 30 秒看懂横道案例

[打开双语回放](https://mmmmmzh.github.io/driving-language-atlas/crosswalk.html?lang=zh)，点 **最低速度**，再点 **首次接触**。车身在 2.6 秒触及横道，进入前的最低速度为 4.60 米/秒，没有满足连续半秒不超过 0.2 米/秒的停车要求。

勾选 **锁定模型输入帧**，查看模型实际收到的观测。切换至 **半秒后**，行人中心已移出横道，但行人框仍与横道重叠，第二组只展示轨迹。完整实验、图表与原始判定说明见[中文图谱](https://mmmmmzh.github.io/driving-language-atlas/#crosswalk-response/case/before)。

### Inspect the trace

Open [crosswalk.html](crosswalk.html) locally with the repository files alongside it. The page reads `M09` → `SAME_CONDITIONAL` from [data.js](data.js). It uses [logged-scenes.js](logged-scenes.js) for the camera frames and actors. No model weights or simulator are needed to inspect the replay.

## Archive and attribution

Frozen evaluation results, visualizations, images, videos, fonts, and supporting evidence. Publication of the evaluation data and imagery was explicitly authorized by the project owner. Results retain their original experimental scope and limitations; open-loop results are not deployment-safety certification.

This repository contains the website only, not the private implementation, model weights, credentials, QA tools, or browser profiles. Original font licenses and third-party attributions are preserved. No blanket license is granted over datasets, third-party assets, or models.

GitHub Pages serves the `main` branch root. All content is **public**, without a password. `robots.txt` and HTML `noindex, nofollow` request reduced indexing; they are not access controls or a confidentiality guarantee.

The README preview uses the existing replay data. Publication adjustments also include indexing metadata, public links and bundled source documents. Legacy citations absent from the frozen website are identified as unavailable rather than replaced with invented evidence. Implementation-script and personal-note citations are disclosed as not included in this static release.
