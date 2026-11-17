window.TRAJECTORY_FILMS = {
  "M01": [
    {
      "title": "提速和减速",
      "src": "assets/motion-films/longitudinal-control.mp4",
      "poster": "assets/motion-films/longitudinal-control.jpg",
      "caption": "同一起点要求在 2–4 秒内高于或低于初速。虚线给出初始速度，两条实线是车辆模型跟踪后的实际速度。 三路实拍沿日志车辆行进。",
      "evidence": "evidence/motion-film-trajectories.json",
      "evidenceLabel": "查看视频选用的轨迹与原指令"
    }
  ],
  "M02": [
    {
      "title": "车道内左右横移",
      "src": "assets/motion-films/lane-positioning.mp4",
      "poster": "assets/motion-films/lane-positioning.jpg",
      "caption": "两句指令分别要求左、右移 0.30 m。实线给出相对起点的车道法向横移，正值向左，虚线给出各自目标。 三路实拍沿日志车辆行进。",
      "evidence": "evidence/motion-film-trajectories.json",
      "evidenceLabel": "查看视频选用的轨迹与原指令"
    }
  ],
  "M03": [
    {
      "title": "保持路径与复制轨迹",
      "src": "assets/motion-films/trajectory-fidelity.mp4",
      "poster": "assets/motion-films/trajectory-fidelity.jpg",
      "caption": "两条模型预测与同一条固定参考逐点对照。右图给出同一时刻与参考的距离；路径保持另按同一弧长位置判定。 三路实拍沿日志车辆行进。",
      "evidence": "evidence/motion-film-trajectories.json",
      "evidenceLabel": "查看视频选用的轨迹与原指令"
    }
  ],
  "M05": [
    {
      "title": "拉开快慢指令的目标速度",
      "src": "assets/motion-films/speed-targets.mp4",
      "poster": "assets/motion-films/speed-targets.jpg",
      "caption": "桥面同场景将目标提高或降低 2.0 m/s。虚线是两种目标，实线为模型轨迹经 PDM 跟踪后的速度。 三路实拍沿日志车辆行进。",
      "evidence": "evidence/motion-film-trajectories.json",
      "evidenceLabel": "查看视频选用的轨迹与原指令"
    }
  ],
  "M06": [
    {
      "title": "同一降速意图的两种表达",
      "src": "assets/motion-films/instruction-forms.mp4",
      "poster": "assets/motion-films/instruction-forms.jpg",
      "caption": "相同的减速意图用英文、中文各说一次。相机、初始噪声和评分窗口一致，虚线给出起始速度。 三路实拍沿日志车辆行进。",
      "evidence": "evidence/motion-film-trajectories.json",
      "evidenceLabel": "查看视频选用的轨迹与原指令"
    }
  ],
  "M07": [
    {
      "title": "条件成立时，交换分支动作",
      "src": "assets/motion-films/conditional-instructions.mp4",
      "poster": "assets/motion-films/conditional-instructions.jpg",
      "caption": "起始速度 11.93 m/s，高于指令阈值 5 m/s。两条条件句分别要求在真分支提速与减速，画面来自同一真实观测。 三路实拍沿日志车辆行进。",
      "evidence": "evidence/motion-film-trajectories.json",
      "evidenceLabel": "查看视频选用的轨迹与原指令"
    }
  ]
};
