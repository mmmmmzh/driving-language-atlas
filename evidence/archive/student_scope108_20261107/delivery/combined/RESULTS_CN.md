# Scope108：全部6场景108探索性汇总

覆盖108/108、完整=True；主对照均为本轮fresh T0/T0_SCOPE。

共同几何轴为fresh T0-neutral，主4秒比较；请求输出5秒，PDM只含0–4秒41姿态。各组自己的N计算pace，不更换N或阈值来改善计数。

| 指标 | 旧A/ D /A>D/both | scope A/ D /A>D/both | both获得/失去 | case数 |
|---|---|---|---|---:|
| requested_signed_4s_m | 7/14/18/3 | 9/14/17/6 | 6/3 | 18 |
| PDM_signed_4s_m | 8/14/18/4 | 9/14/17/6 | 6/4 | 18 |
| requested_speed_2_4_mps | 8/16/18/6 | 12/15/18/9 | 7/4 | 18 |
| PDM_speed_2_4_mps | 9/15/18/6 | 11/14/16/8 | 7/5 | 18 |

| 场景 | fresh T0 both/3 | scope both/3 | 获得/失去 | 旧/scope DAC失败候选 |
|---|---:|---:|---|---|
| 04ca2c060d89540d | 2/3 | 0/3 | 0/2 | 0/0 (各9候选) |
| 0bb733fc337a5f65 | 0/3 | 3/3 | 3/0 | 0/0 (各9候选) |
| 3844c805c0d25aba | 1/3 | 0/3 | 0/1 | 0/0 (各9候选) |
| 5d028bbd59a05b72 | 0/3 | 0/3 | 0/0 | 0/0 (各9候选) |
| ea40eaef785e57f4 | 0/3 | 2/3 | 2/0 | 0/0 (各9候选) |
| ff7d23d97b215f1d | 1/3 | 1/3 | 1/1 | 0/0 (各9候选) |

进度方向沿用±2cm近零带。辅助2–4秒速度是执行轨迹XY有限差分推算的平均行驶速度大小，strict仅指其A−N/D−N差值符号；内部动态velocity未记录，保持未知。方向计数不是完整语义或安全判定。

## raw与本组中性基线并列

| context | N相对fresh T0-N m | A相对fresh T0-N m | D相对fresh T0-N m | 本组A−N m | 本组D−N m |
|---|---:|---:|---:|---:|---:|
| T0 | +0.000000 | +0.152045 | -0.533806 | +0.152045 | -0.533806 |
| T0_SCOPE | +0.002274 | +0.159684 | -0.507680 | +0.157410 | -0.509953 |

same-arm变化、N漂移及within变化逐case保存在decomposition.csv，恒等式为within变化=same-arm变化−N漂移。组内加快不保证比旧组相同arm更快；不能用移动N掩盖这一点。

## 安全、成本与限制

| context | 候选数 | DAC<1 | NC<1 | TTC<1 | EP=1 | PDMS=1 |
|---|---:|---:|---:|---:|---:|---:|
| T0 | 54 | 0 | 0 | 0 | 45 | 45 |
| T0_SCOPE | 54 | 0 | 0 | 0 | 45 | 45 |

本轮新teacher HTTP=0；历史成本元数据为{"logical_jobs": 18, "HTTP_reservations": 19, "provider_usage": {"prompt_tokens": 142406, "completion_tokens": 429, "total_tokens": 142835}, "new_teacher_calls_in_scope108": 0}。旧18任务/19HTTP不算本轮新调用。

满分PDMS/EP不能说明控制无退化。04ca无事件仅限保存的4秒评分，不证明请求第五秒安全。请求5s尾段另存，不补未来执行。官方raw progress缺失为未知；PDM行程不是官方raw progress。
多个场景先平均场景内3seed再等权场景；单场景显示3seed描述SD。所有为开发场景，非heldout；合并6仅探索性。历史P0未作为fresh主对照，不能据本轮宣称相对fresh P0提升。
treatment同时添加scope句及额外实测token，没有等长占位对照，不能只归因其语义或内部解耦。未训练权重；语义内容正确性/学生完整hint遵从性仍未知。
分析未新增模型/API/评分调用，不写release，不修改原始数据或运行源码。
