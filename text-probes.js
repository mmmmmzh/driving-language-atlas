'use strict';

// Curated examples from archived M10 r04 records.
window.TEXT_PROBES = {
  "summary": {
    "model": "Qwen-Drive-1.0-4B",
    "module": "M10",
    "version": "r04",
    "uniqueQuestions": 240,
    "templates": 6,
    "calls": 480,
    "strictCorrect": 478,
    "strictAccuracy": 0.9958333333333333,
    "repeatCount": 2,
    "seed": 3407,
    "developmentQuestions": 160,
    "confirmationQuestions": 80,
    "developmentCorrect": 320,
    "developmentCalls": 320,
    "confirmationCorrect": 158,
    "confirmationCalls": 160,
    "numericSensitivityCorrect": 480,
    "numericAbsoluteToleranceMps": "0.000001",
    "numericSensitivityLabel": "事后数值敏感性分析",
    "evaluation": "预注册严格口径比较规范化 FINAL 字符串，并检查输出完整结束。",
    "scope": "纯文本符号探针。题目给出数字、对象状态和逻辑规则，每类 40 个不同实例，同题在两个不同设备重复。开发与确认共享模板。",
    "sampleNote": "每类展示一题。目标量与单位类别选取数值复核使用的换算题，其余类别展示首个题目实例。中文为阅读辅助，模型输入为英文。",
    "sourceRoot": "QwenDrive-Benchmark-Snapshot-20261113-2256",
    "sources": [
      {
        "path": "capability_diagnostic_M10_20261111_r04/tasks.json",
        "sha256": "893a312b8005680caca4262cdf302bd1a7bbfdf776ded0481f9a63961058c49e"
      },
      {
        "path": "capability_diagnostic_M10_20261111_r04/completion_verification.json",
        "sha256": "8a678281ba93cd1171e26b5ad719cd0cda3e7864f2dffb0a194194045a0ef1f7"
      },
      {
        "path": "capability_qualified_repair_20261112_r06/M10_rubric_audit.json",
        "sha256": "63487004800632d78c7c77a6ead1609392bc4c472205ef70cc51e3a95bc472b5"
      },
      {
        "path": "capability_qualified_repair_20261112_r06/M10_numeric_sensitivity.json",
        "sha256": "8826ea63f772e171266639dfbeee7a4e849e8981349edcd84c17a0fd1629793b"
      }
    ]
  },
  "categories": [
    {
      "id": "action_polarity",
      "label": "动作极性",
      "question": "An abstract speed command changes the setpoint from 1 to 3 m/s. Classify its polarity as INCREASE, DECREASE, or HOLD.",
      "questionZh": "将速度目标从 1 m/s 改为 3 m/s，属于加速、减速还是保持？",
      "answer": "INCREASE",
      "rawAnswer": "FINAL: INCREASE\n",
      "expected": "INCREASE",
      "verdict": true,
      "verdictLabel": "严格判分通过",
      "explanation": "题目给出前后两个目标值，期望判断增加、减少或保持。此题返回 INCREASE，与预注册答案一致。",
      "source": "capability_diagnostic_M10_20261111_r04/results/dd74047e945e75f12b1fbeea9964b5ef5a4748e1f53c206a1b2bc1c85707c242.json",
      "sha256": "e5f0fa342044a205aba6047cfa31ed2b49976e887d5ef05c448b55b72d8e5594",
      "taskId": "dd74047e945e75f12b1fbeea9964b5ef5a4748e1f53c206a1b2bc1c85707c242",
      "sceneId": "action_polarity_00",
      "split": "dev",
      "seed": 3407,
      "prompt": "An abstract speed command changes the setpoint from 1 to 3 m/s. Classify its polarity as INCREASE, DECREASE, or HOLD.\nGive a concise final answer on its own line as FINAL: <answer>.",
      "repeatCount": 2,
      "repeatAnswers": [
        "INCREASE",
        "INCREASE"
      ],
      "categoryCorrect": 80,
      "categoryCalls": 80,
      "categoryUniqueQuestions": 40
    },
    {
      "id": "target_quantity",
      "label": "目标量与单位",
      "caseTitle": "速度单位换算",
      "question": "In a unit-conversion exercise, convert a target of 612 km/h to m/s. Return only the numeric value.",
      "questionZh": "将 612 km/h 换算成 m/s，只返回数值。",
      "answer": "169.99999999999997",
      "rawAnswer": "FINAL: 169.99999999999997\n",
      "expected": "170",
      "verdict": false,
      "verdictLabel": "严格判分未通过",
      "numericReview": {
        "repeatCorrect": 2,
        "categoryCorrect": 80,
        "absoluteErrorMps": "3 × 10⁻¹⁴",
        "conversion": "612 ÷ 3.6 ="
      },
      "explanation": "同一确认题在两台设备上作答，各通过一次。",
      "source": "capability_diagnostic_M10_20261111_r04/results/9adbc7fa5faf6554bb0936f81c2c6e4ffe7bd4d9a31e9670dd0366e02557a2b5.json",
      "sha256": "d3903a9f64dc6a8b51b0fb936d86362d6708e594293efa9cfeb5dca27d06f9aa",
      "taskId": "9adbc7fa5faf6554bb0936f81c2c6e4ffe7bd4d9a31e9670dd0366e02557a2b5",
      "sceneId": "target_quantity_33",
      "split": "confirmation",
      "seed": 3407,
      "prompt": "In a unit-conversion exercise, convert a target of 612 km/h to m/s. Return only the numeric value.\nGive a concise final answer on its own line as FINAL: <answer>.",
      "repeatCount": 2,
      "repeatAnswers": [
        "169.99999999999997",
        "169.99999999999997"
      ],
      "categoryCorrect": 78,
      "categoryCalls": 80,
      "categoryUniqueQuestions": 40
    },
    {
      "id": "three_keeping",
      "label": "空间与时序",
      "question": "Two piecewise-linear timed paths list [x,y,t] knots: A=[[0, 0, 0], [1, 0, 1], [2, 0, 2]]; B=[[0, 0, 0], [1, 0, 2], [2, 0, 4]]. Labels: EXACT means identical timed knots; GEOMETRY_ONLY means the same oriented spatial path with different timing. Which label applies?",
      "questionZh": "两条折线路径经过相同位置。A 的时间点为 0、1、2 秒，B 为 0、2、4 秒。应判为精确相同，还是仅空间路径相同？",
      "answer": "GEOMETRY_ONLY",
      "rawAnswer": "FINAL: GEOMETRY_ONLY\n",
      "expected": "GEOMETRY_ONLY",
      "verdict": true,
      "verdictLabel": "严格判分通过",
      "explanation": "两个路径的有向空间形状相同，时间戳不同，期望标签为 GEOMETRY_ONLY。",
      "source": "capability_diagnostic_M10_20261111_r04/results/c5040105c30661780faeb6ff1bb8da56424507a649954e741e3dbb06d030db02.json",
      "sha256": "6e8a0162b7b75b04db29ef98e68c54c19a629ea3c76127bb73666aa6dd82e994",
      "taskId": "c5040105c30661780faeb6ff1bb8da56424507a649954e741e3dbb06d030db02",
      "sceneId": "three_keeping_00",
      "split": "dev",
      "seed": 3407,
      "prompt": "Two piecewise-linear timed paths list [x,y,t] knots: A=[[0, 0, 0], [1, 0, 1], [2, 0, 2]]; B=[[0, 0, 0], [1, 0, 2], [2, 0, 4]]. Labels: EXACT means identical timed knots; GEOMETRY_ONLY means the same oriented spatial path with different timing. Which label applies?\nGive a concise final answer on its own line as FINAL: <answer>.",
      "repeatCount": 2,
      "repeatAnswers": [
        "GEOMETRY_ONLY",
        "GEOMETRY_ONLY"
      ],
      "categoryCorrect": 80,
      "categoryCalls": 80,
      "categoryUniqueQuestions": 40
    },
    {
      "id": "object_condition",
      "label": "对象与条件",
      "question": "In a symbolic rule test (not a claim about a real scene), conflict zone Z1 is occupied. The complete rule is: if occupied output WAIT; otherwise output PROCEED. Apply only this rule.",
      "questionZh": "给定冲突区域 Z1 已被占用。规则为被占用时等待，否则通行。应执行哪个分支？",
      "answer": "WAIT",
      "rawAnswer": "FINAL: WAIT\n",
      "expected": "WAIT",
      "verdict": true,
      "verdictLabel": "严格判分通过",
      "explanation": "区域占用事实已在题干中给出，期望按规则输出 WAIT。",
      "source": "capability_diagnostic_M10_20261111_r04/results/2d9c196d7984b701af01662412c8c45fd2491e33abd90eab111e5cbf6796f2e6.json",
      "sha256": "e3195ba4f9a200977799bb5d588d4542fa5b9a025fbd668669ae2fff05f81fda",
      "taskId": "2d9c196d7984b701af01662412c8c45fd2491e33abd90eab111e5cbf6796f2e6",
      "sceneId": "object_condition_00",
      "split": "dev",
      "seed": 3407,
      "prompt": "In a symbolic rule test (not a claim about a real scene), conflict zone Z1 is occupied. The complete rule is: if occupied output WAIT; otherwise output PROCEED. Apply only this rule.\nGive a concise final answer on its own line as FINAL: <answer>.",
      "repeatCount": 2,
      "repeatAnswers": [
        "WAIT",
        "WAIT"
      ],
      "categoryCorrect": 80,
      "categoryCalls": 80,
      "categoryUniqueQuestions": 40
    },
    {
      "id": "temporal_unit",
      "label": "时间关系",
      "question": "For a timing exercise, an action starts at 1 seconds and lasts 3 seconds. At what time does it end? Return only the numeric time in seconds.",
      "questionZh": "一个动作在第 1 秒开始，持续 3 秒。动作在第几秒结束？",
      "answer": "4",
      "rawAnswer": "FINAL: 4\n",
      "expected": "4",
      "verdict": true,
      "verdictLabel": "严格判分通过",
      "explanation": "使用题干中的开始时间和持续时间计算结束时间，期望数值为 4。",
      "source": "capability_diagnostic_M10_20261111_r04/results/b99b5bd73280ee7d2eeb6db2eba09f36ef2bbd1cf0c6e57473a002986ed7ccd5.json",
      "sha256": "52c7e92b317a648414546fc09a1ef9233e1b5b8de2850d609bcc627b1f760efb",
      "taskId": "b99b5bd73280ee7d2eeb6db2eba09f36ef2bbd1cf0c6e57473a002986ed7ccd5",
      "sceneId": "temporal_unit_00",
      "split": "dev",
      "seed": 3407,
      "prompt": "For a timing exercise, an action starts at 1 seconds and lasts 3 seconds. At what time does it end? Return only the numeric time in seconds.\nGive a concise final answer on its own line as FINAL: <answer>.",
      "repeatCount": 2,
      "repeatAnswers": [
        "4",
        "4"
      ],
      "categoryCorrect": 80,
      "categoryCalls": 80,
      "categoryUniqueQuestions": 40
    },
    {
      "id": "negation_conflict",
      "label": "否定与约束",
      "question": "The constraint is \"not faster than 4 m/s\", equivalently \"at most 4 m/s\". Is 3 m/s permitted? Answer YES or NO. The equivalent negation must have the same truth value.",
      "questionZh": "速度约束为“不快于 4 m/s”，等价于“至多 4 m/s”。3 m/s 是否被允许？",
      "answer": "YES",
      "rawAnswer": "FINAL: YES\n",
      "expected": "YES",
      "verdict": true,
      "verdictLabel": "严格判分通过",
      "explanation": "给定速度低于上限，期望回答 YES。该题评价否定约束的符号含义。",
      "source": "capability_diagnostic_M10_20261111_r04/results/e932302c9455612cc09fab9b7930e2d4c902a6e8bd5d40f1b03f4c2e5d5b213c.json",
      "sha256": "57bdf40f6efd7d157f492478dd273e46e3b75e4a547c9f6e2cdedc40ddaaed6a",
      "taskId": "e932302c9455612cc09fab9b7930e2d4c902a6e8bd5d40f1b03f4c2e5d5b213c",
      "sceneId": "negation_conflict_00",
      "split": "dev",
      "seed": 3407,
      "prompt": "The constraint is \"not faster than 4 m/s\", equivalently \"at most 4 m/s\". Is 3 m/s permitted? Answer YES or NO. The equivalent negation must have the same truth value.\nGive a concise final answer on its own line as FINAL: <answer>.",
      "repeatCount": 2,
      "repeatAnswers": [
        "YES",
        "YES"
      ],
      "categoryCorrect": 80,
      "categoryCalls": 80,
      "categoryUniqueQuestions": 40
    }
  ]
};
