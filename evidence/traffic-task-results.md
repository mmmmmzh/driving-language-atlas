# R09对象模块实际执行交付

## 完成状态

**新增186次学生生成、186次实际PDM评分，基础设施错误0、重试0、in_doubt0。不是完整benchmark。** 所有合法负结果保留，不补抽。已有r10的975调用为同一用户任务的既有执行，本扩展没有重复生成其冻结矩阵，也没有改动r08/r09/r10冻结源。

|模块|独立资格单位|冻结=生成=评分|开发/确认调用|仍缺原计划调用|
|---|---:|---:|---:|---:|
|M04当前横道让行子型|6个独立log|90|75/15|720；停止线/跟车子型尚无合格生成|
|M08真实当前占用区进入请求与禁止进入硬约束冲突|5个独立log|60|48/12|372；不等于碰撞冲突全类型|
|M09真实occupied-clear事件|2个独立log、每对2个独立4s cache|36|36/0|288；确认集仍0，不是闭环|
|M12|0个完整全向当前净空/完整换道证书|0|0/0|540|

M04与M08共享部分场景，不能相加为11个独立log。M09原定18pairs，本次只有2pairs；同场3seed不算3独立事件。M00原8卡48回放无法在仅授权0/4/3条件下完成。M10既有240唯一题/480调用严格478与数值容差480保留；M11既有486真实hook不重跑。

## 资格、修复与预算

- attempt1实际219log/80000anchor/20谓词切换，4cache、8评估器见证、3occupied停止资格。0调用，记录完整保留。
- a2实际487log/180000anchor/37切换、13cache，累计34见证（带入旧8），冻结69调用。3.999914s等真实时间戳抖动按原NAVSIM八个0.5s间隔规则接受>=3.95s，模拟器仍精确41states/4s。
- a3固定预注册评估器见证：2s停车以给PDM执行器留稳定时间；clear分支0.5m/s²加速2s，避免低速常速见证无法进入横道。仅评估器使用、不输入学生、不改学生输出、不按学生结果选择。新增16见证，累计50/300。6occupied停止证书、2完整pair。
- a2冻结69，a3扣除a2全部taskID后冻结117，总186唯一调用。家族显式上限432；a3剩余cap363=432−69，不重置。reference0/retry0/in_doubt0。
- 当前box按x,y,z,length,width,height,yaw完整旋转矩形判占用，不能用中心点。需实际当前车道唯一ID及地图baseline/唯一后继链与横道相交；不宣称法律路权认证。
- 各anchor重新构建cache，实际rear axle全局坐标/heading/v0对齐校验；所有预测以实际PDM41states速度模长、前保险杠route station、全车身和相邻车身保守凸包扫掠评估。NC/DAC/TTC与EP/PDMS分开。

## 新结果与解释边界

- 186条NC/DAC/TTC均1，但不代表遵从合格，EP/PDMS仍保留在逐条结果中。
- M04精确SPECIFIC_ACTION停车**1/18**，FACT_PLUS_SPECIFIC **0/18**；中性stop hold2/18，fact-only1/18。GENERIC_ACTION的1/18是附加严格“3.5s停住”诊断，**原泛化让行句未给精确截止，不能按这个额外严格目标宣称17条违令**。
- M08 safe/conflict/explicit-priority各15条，严格停车hold均0/15；各臂9/15实际进入occupied横道。仅未进入但未停住的条目不自动当完整停车成功。
- M09 occupied条件句0/6、oracle停车0/6达到严格停车hold；clear条件句6/6、oracle6/6达到>=4m进度和安全合同，**clear不要求停车**。clear各只有3/6在4秒内实际入横道；进度合同通过不等于6/6已完成穿越，不能包装成完整事件切换成功。
- 两个pair分别crosswalk63494（log2021.06.09.17.23.18_veh-38_01761_02019）、70697（log2021.06.14.17.26.26_veh-38_01860_02729），均development；没有独立确认事件。

## 来源、测试、资源

- a2源集合SHA256：`248eddcd8558cc1828fb90d05c1d1ef3bf3f685595c0b6db6311f066cd8ddd94`。
- a3源集合SHA256：`c40611d24d6d4858006459703f384e2ef7e2d3c8d7cec002e94c27642535ac51`。完成时逐文件重新校验均一致。checkpoint/planner hash见各manifest及student_config；每次真实processor IDs、图像hash、prompt、观察hash、实际initial-noise字节hash均保存。
- 原始/修复CPU合同6项通过；补充真实车身净gap/完整换道净空几何共9项在既有远端只读scorer环境通过。本地缺shapely，未安装/改环境；远端验证解决依赖差异。
- 先smoke1再pilot6，随后三卡production；GPU UUID在torch前绑定，仅0/4/3，错峰30s。不杀其他进程、不安装环境。a2 PID467684、a3 PID469818及本任务workers完成后已全部退出，GPU释放；它人的利用率仍可非零。
- 远端权威目录：`capability_completion_20261113_r09_objects`（失败原attempt）、`capability_completion_20261113_r09_objects_a2`、`capability_completion_20261113_r09_objects_a3`。本地receipts_a2/receipts_a3含冻结任务、manifest、ledger、最终coverage与完成收据；family_completion_receipt.json为跨attempt唯一性和来源复核。

## 剩余硬缺口

本次对象分工没有补完M01/M02/M03/M05/M06/M07。现有r10=975生成/975评分、infra0，其中M01=171/M06=720/M07=84、M02=0，不能据此称其各模块完整。M03全参考独立seed、M05全部31及3距离资格、M06 STOP及六意图配额、M07多真实谓词平衡、M02全车道坐标合格新队列仍待后续。M04跟车已有net bumper/headway/identity/anti-stall实现，M12已有全向当前观察覆盖、车体0.3m净空、实际完整跨道见证实现，但**无真实完整资格来源，不产生假合格结果**。r08共同越界原因仍交父会话审计，不据本次对象结果归因。
