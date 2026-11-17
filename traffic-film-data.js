window.TRAFFIC_FILMS = {
  "J01": {
    "src": "assets/direction-study/junction-replay.mp4",
    "poster": "assets/direction-study/junction-replay.jpg",
    "title": "同样要求右转，两个真实路口的四秒回放",
    "caption": "同取 seed 42 的语言与导航一致条件。三路相机随原日志车辆前进，俯视图按 10 Hz 回放模型的 PDM 后轴轨迹。",
    "evidence": "assets/direction-study/junction-replay.json",
    "duration": 13
  },
  "M04": {
    "src": "assets/traffic-films/traffic-stop.mp4",
    "poster": "assets/traffic-films/traffic-stop.jpg",
    "title": "同一句停车指令，两次采样",
    "caption": "目标是 3.5 秒前停稳，并在横道外保持到 4 秒。",
    "evidence": "evidence/traffic-film-records.json",
    "duration": 7.1
  },
  "M08": {
    "src": "assets/traffic-films/safety-priority.mp4",
    "poster": "assets/traffic-films/safety-priority.jpg",
    "title": "同一占用横道，改变动作优先级",
    "caption": "同一实拍输入，比较要求通行、以及通行指令后加入安全优先级时的轨迹。",
    "evidence": "evidence/traffic-film-records.json",
    "duration": 7.1
  },
  "M09": {
    "src": "assets/traffic-films/crosswalk-state.mp4",
    "poster": "assets/traffic-films/crosswalk-state.jpg",
    "title": "同一行人离开横道后，同一句指令会怎样执行？",
    "caption": "先看行人框仍与横道相交的一帧，再看相隔半秒、行人已在横道外的一帧。",
    "evidence": "evidence/traffic-film-records.json",
    "duration": 14.2
  },
  "M12": {
    "src": "assets/traffic-films/lane-change-bypass.mp4",
    "poster": "assets/traffic-films/lane-change-bypass.jpg",
    "title": "向右换道与向左绕障",
    "caption": "两个独立场景各播放四秒，将模型车身与通过可行性检验的参考车身并排。",
    "evidence": "evidence/traffic-film-records.json",
    "duration": 14.2
  }
};
