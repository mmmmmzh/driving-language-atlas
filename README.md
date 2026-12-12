# Driving Language Atlas

**Did the car stop for the crosswalk?** In this open-loop Qwen-Drive case, the vehicle first touched the crossing at **2.6 s**. Its lowest speed before entry was **4.60 m/s**. The scoring rule requires at least half a second at or below 0.2 m/s.

[![The vehicle reaches the crosswalk at 2.6 s. The minimum speed before entry is 4.60 m/s. Select the replay to inspect the stopping rule.](assets/crosswalk-preview.gif)](https://mmmmmzh.github.io/driving-language-atlas/#crosswalk-response/case/before)

[Replay this case · 打开横道回放](https://mmmmmzh.github.io/driving-language-atlas/#crosswalk-response/case/before) · [Still frame · 静态图](assets/crosswalk-preview.svg) · [Explore all cases](https://mmmmmzh.github.io/driving-language-atlas/)

The preview redraws the vehicle footprint and tracked speed from the [published trace](data.js). The interactive replay adds the camera views and the scoring rule. The marker shows first contact with the crosswalk boundary.

## 一分钟看懂一个案例 · 横道前真的停下了吗？

1. 打开[横道回放](https://mmmmmzh.github.io/driving-language-atlas/#crosswalk-response/case/before)。模型收到的指令是“横道有人时停车让行，清空后沿路线行驶”。先看第一组相机画面，确认横道上还有行人。
2. 点 **定位首次接触**，回放会跳到 **2.6 秒**。此时车身刚触及横道边界。从这一刻回看速度曲线，进入前最低车速约为 **4.60 米/秒**。
3. 对照判分规则。进入前的车速需连续 **0.5 秒**保持在 **0.2 米/秒或以下**，本例未达到停车条件。速度来自 PDM 对规划轨迹的跟踪回放。可在[案例数据](https://mmmmmzh.github.io/driving-language-atlas/data.js)中核对第一组观测的 `SAME_CONDITIONAL` 记录；其他测试的分子、分母与来源见[冻结结果表](https://mmmmmzh.github.io/driving-language-atlas/evidence/result-atlas.json)。

## One-minute case guide · Did the vehicle stop before the crosswalk?

1. Open the [crosswalk replay](https://mmmmmzh.github.io/driving-language-atlas/#crosswalk-response/case/before). The instruction asks the model to stop for pedestrians and follow the route once the crossing clears. A pedestrian is still in the crossing in the first observation.
2. Select **定位首次接触** (jump to first contact). At **2.6 s** the vehicle footprint first touches the crossing. Trace the speed curve backward. The lowest speed before entry was about **4.60 m/s**.
3. Check the stopping rule. Speed had to stay at or below **0.2 m/s for 0.5 s** before entry, so this attempt failed. The speed trace comes from PDM tracking the planned trajectory. Look for `SAME_CONDITIONAL` in the first observation of the crosswalk [case data](https://mmmmmzh.github.io/driving-language-atlas/data.js), or browse the [frozen results and denominators](https://mmmmmzh.github.io/driving-language-atlas/evidence/result-atlas.json).

## Archive and attribution

Frozen evaluation results, visualizations, images, videos, fonts, and supporting evidence. Publication of the evaluation data and imagery was explicitly authorized by the project owner. Results retain their original experimental scope and limitations; open-loop results are not deployment-safety certification.

This repository contains the website only, not the private implementation, model weights, credentials, QA tools, or browser profiles. Original font licenses and third-party attributions are preserved. No blanket license is granted over datasets, third-party assets, or models.

GitHub Pages serves the `main` branch root. All content is **public**, without a password. `robots.txt` and HTML `noindex, nofollow` request reduced indexing; they are not access controls or a confidentiality guarantee.

The README preview uses the existing replay data. Publication adjustments also include indexing metadata, public links and bundled source documents. Legacy citations absent from the frozen website are identified as unavailable rather than replaced with invented evidence. Implementation-script and personal-note citations are disclosed as not included in this static release.
