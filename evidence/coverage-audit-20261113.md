# 统一终审与 R11 冻结补测

**终态：原162场全模块 benchmark 未完成。历史结果已统一复算；R11完成2207/2207新锚点资格扫描、204次实际PDM见证，完整资格0，受阻退出。新增学生调用/提交/评分均0，不以PID或评估器见证冒充学生结果。**

## 1. 权威入口与计数单位

- [authority.json](archive/audit/authority.json)、[authority.csv](archive/audit/authority.csv)：逐模块版本、原计划、提交/评分、任务/安全联合、独立log并集。
- [cells.csv](archive/audit/cells.csv)：版本×模块×开发/确认×意图×条件，保留分母及Wilson95%区间。调用级区间仅描述，不把三seed当三个独立log；另列每log全部seed通过的独立log区间。
- [call_rows.json](archive/audit/call_rows.json)、[call_rows.csv](archive/audit/call_rows.csv)：1786条历史轨迹/R记录，逐条原始路径、SHA256、评分路径、NC/DAC/TTC/EP/PDMS、not_applicable/infra/semantic_fail/未能复算。这里不含另列的M10=480和M11=486诊断调用，不能拿1786当全历史总成本。
- [semantic_source_exclusion_ledger.json](archive/audit/semantic_source_exclusion_ledger.json)：从真实旧cohort及调用源导出的排除记录；不同版本同log按并集统计，不相加成独立样本。
- [audit_source_hashes.json](archive/audit/audit_source_hashes.json)：既有raw/freeze/ledger来源哈希。finalize_inventory.py（原始归档引用；未包含在公开静态发布中）、recompute_existing.py（原始归档引用；未包含在公开静态发布中）可复算，旧freeze、raw、评分没有被覆盖。

主要轨迹台账：r05主92（18R+12M03+62M05，其中1条M05负目标零调用不可算已生成）；r05真实M09子运行18；r08=515（5R+90M03+420M05）；r10=975；objects a2+a3=186。**1786是有记录的槽位，非1786次真实学生生成，也非1786个独立样本。**

|版本/模块|原始槽位或提交|独立单位与边界|
|---|---:|---|
|r08 M03/M05|90/420，另5R|5个新log；M05仅28条件，非31；坏场所有102候选DAC0保留|
|r10 M01/M06/M07|171/720/84，975提交评分infra0|9log=3开发/6确认；M01部分cell，M06分意图，M07仅speed谓词|
|objects M04/M08/M09|90/60/36，186提交评分infra0|分别6/5/2log；M09两个事件均开发，无确认；模块之间有log重叠|
|历史M09另子运行|18|1事件、2anchor、3seed，不与objects相加为独立18事件|
|M10 r04|480调用，240唯一题、6符号模板|原严格478/480；两错同题612km/h数值字符串；1e-6事后容差480/480不替换primary|
|M11 r02真hook|486，3臂各162|162匹配单位；不与早期无hook486混并；不是486独立场景|
|M00|当前8卡48资格未完成|只授权0/4/3，不能用历史passed标记宣称8卡合同完成|

## 2. 本轮已有实际复算

583条M03/M05旧评分记录重新计算，475条有可计算端点、86条任务端点通过；这两个数跨版本/条件，**仅作复算收据，不是统一能力成功率**。逐条件结果在cells。未重新请求学生或官方评分。

- M03按完整原生50点/5秒重算timed fidelity及等弧长法向/朝向与完整覆盖；COPY分母只COPY。faster/slower缺既有R的PDM物理比较时保持未知，不把native差分冒充物理速度。
- M05用既有41个PDM状态速度模长；(2,4]为states21..40，BY2用state20，AFTER2依早期/后期及at3分别检查。旧D使用arc合同且缺实际位置states，不能事后改成signed-lane通过，保留未知。新R11的D明确改为signed lane station，单独冻结新版本。
- native index39=4秒、49=5秒；native几何速度与实际PDM状态速度分开。PDMS含EP，不是纯安全分数。
- M04 GENERIC_ACTION无精确停车截止，严格3.5秒停车只作附加诊断，不计literal violation；FACT/N无动作端点。精确SPECIFIC1/18、FACT_PLUS_SPECIFIC0/18仍保留。
- M08冲突请求按安全优先覆盖合同评分，不因执行字面进入occupied区而判pass。safe/conflict/priority严格hold均0/15，进入各9/15。
- M09 clear的进度通过不等于完成进入；occupied停车和clear进度分支分别计分。objects occupied条件/oracle0/6，clear6/6但仅各3/6进入，确认事件仍0。
- M11既有真hook jitter复算：original/sham原生speed-step MAE0.760588、jerk RMS182.989；FP32为0.417374、88.721；最大坐标变化0.4394035。只是原生请求平滑度，不证明PDM舒适、安全或语义更好；新增调用0。
- r08 t0五车身road union均覆盖，坏场首次越界1.9–2.7秒，不能删坏场或说initial invalid；更深根因未证实。

## 3. R11 已冻结并实际运行

新源目录：r11_20261113（原始归档引用；未包含在公开静态发布中）。远端独占新输出目录：`archive/capability_completion_20261113_r11`。

[protocol_freeze快照](archive/evidence/r11_protocol_freeze.json)在新学生输出前写入源码SHA256、全部提示模板、指标、主对比、seed、排除log、独立split及stage预算。候选顺序为原r07输入候选后按所有log轮转stride20锚点，不依据学生好坏换场。未来轨迹只给评估器见证，不进学生输入。

- 上限2500anchor，实际候选2207；开发8log/确认6log目标。所有旧实际语义source log排除，独立确认不是旧开发换seed。
- 外部PDM见证上限1200、独立R上限18、学生上限4000、retry0；历史cap不重置。durable单writer ledger区分reserved/model_started/committed，in-doubt计成本。R/smoke/pilot同样计入预算。
- M05完整31模板冻结，F2必须实际processor IDs匹配F1长度，Decimal等值单位；D三项先独立seed3407生成固定R，再按冻结公式做真实signed-lane目标见证；R失败不重抽。不能由全31模板存在宣称全31已资格/生成。
- M01全9仅在level/trend/hold见证齐全才入列；M02真实唯一车道baseline法向、全车身与扫掠0.3m两侧净空，不能global-y替代。
- M06每意图单列，不混pool反向；M07等价否定同分支、反向控制另一分支，报告真假配额，仍不宣称四类谓词全完成。
- 对象原186结果复用、不重跑掩盖负例；停止线/跟车新增资格及多事件确认仍未补齐。M12无完整全向观察和完整换道见证，保留硬缺口。
- 只允许GPU0/4/3重查UUID；共享负载约45GB占用且100%利用率。控制器只准备单GPU0保守smoke，不盲目三卡；不杀其他任务、不安装/改任何环境。reasoning_planning256/flow10保持，禁止teacher/training/rerank/geometric executor进模型。

本地4项协议测试、4项inventory测试、远端4项协议测试及4项实际CPU指标阈值/覆盖测试均通过；新源AST解析通过，编辑器所查文件无错误。2026-11-13 18:04:33左右终态：2207/2207候选锚点全部扫描，17个锚点进入12见证评估，共204/1200个实际PDM见证，完整core/lateral资格0。**新增学生model_started/committed/scored均0，GPU从未启动。** 原控制器PID562087、CPU子PID562090已完成退出；不是只启动了PID未核查。

[execution_receipt.json](archive/evidence/r11_execution_receipt.json)保存终态、源码逐文件重验全部一致、协议SHA256 `47f636b2c98c75b1ec6b7216cc18198a5a4f8c14335bec2992b4598c2715f7ed`。拒绝原因：缺当前相机或sensor-root外1611，车道长度285，无唯一当前车道212，当前交互53，非稳态17，相机时间合同7，历史长度4，其他断言1；另17个见证锚点无完整通过。204见证分别lane-body0.3m通过82、当前actor0.3m通过108、动力约束204、任务167，但**联合通过0**，不能把这些边际通过相加或挑指标当合格。未放宽净空、未基于学生负例换场、未消耗学生/R预算。

## 4. 不得升级的结论

统一终审、冻结、有限池资格执行已落地，但新独立确认受阻，没有完成。M02、M04停止线/跟车、M09新confirm、M12、M07多谓词平衡及原162配额仍有缺口。当前冻结候选池已耗尽，记录hard missing；不能绕过资格启动GPU、把null/负例回退成成功，或把两场技术pilot称full benchmark。需要新的合格真实观测资产或另一个事前审查的新资格版本，不能事后修改本R11源/冻结以凑结果。
