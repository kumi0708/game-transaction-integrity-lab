// ステージ。ground は [左端, 右端, 高さ]（上がマイナス）で、すき間は穴
// machine の write / gap / erase はコマ数。gap が「切ると増える」すき間
export const LEVELS = [
  {
    theme: 0, start: 40, n: 1, goal: 1770, end: 2100,
    ground: [[-300, 640, 0], [680, 1040, -12], [1040, 1500, -68], [1545, 2300, -60]],
    machines: [{ a: 250, b: 400, kind: 'cable', write: 70, gap: 62, erase: 60 }, { a: 790, b: 940, kind: 'cable', write: 76, gap: 48, erase: 60 }, { a: 1180, b: 1330, kind: 'cable', write: 80, gap: 38, erase: 60 }],
    scales: [{ x: 520, need: 2 }, { x: 1430, need: 8 }], cliffs: [{ x: 1040, need: 4 }], bugs: [1650],
  },
  {
    theme: 1, start: 40, n: 8, end: 2560, lever: { x: 2250, need: 100 },
    ground: [[-300, 600, 0], [644, 1120, -10], [1120, 1640, -74], [1640, 2800, -158]],
    machines: [{ a: 200, b: 370, kind: 'box', write: 72, gap: 34, erase: 56 }, { a: 820, b: 990, kind: 'box', write: 76, gap: 28, erase: 56 }, { a: 1330, b: 1500, kind: 'box', write: 84, gap: 24, erase: 60 }, { a: 1870, b: 2040, kind: 'box', write: 92, gap: 20, erase: 64 }],
    scales: [{ x: 500, need: 14 }], cliffs: [{ x: 1120, need: 26 }, { x: 1640, need: 50 }], bugs: [735, 1230, 1740],
  },
  {
    theme: 2, start: 40, n: 10, gold: true, goal: 2570, end: 2820, stamp: 455,
    ground: [[-300, 520, 0], [562, 1060, 0], [1102, 1390, -12], [1434, 2095, 0], [2235, 3000, 0]],
    machines: [{ a: 190, b: 360, kind: 'bank', auto: true, write: 110, gap: 20, erase: 70 }, { a: 720, b: 890, kind: 'bank', write: 90, gap: 0, erase: 60 }, { a: 1560, b: 1730, kind: 'bank', write: 110, gap: 0, erase: 60 }, { a: 2050, b: 2280, kind: 'post' }],
    scales: [{ x: 2400, need: 10, exact: true }], cliffs: [], bugs: [],
  },
  {
    theme: 0, start: 60, n: 1, free: true, end: 660,
    ground: [[-300, 900, 0]], machines: [{ a: 250, b: 430, kind: 'cable', write: 64, gap: 40, erase: 50 }], scales: [], cliffs: [], bugs: [],
  },
  {                                                                          // タイトル画面の背景
    theme: 0, start: 150, n: 1, free: true, end: 660,
    ground: [[-300, 900, 0]], machines: [{ a: 250, b: 382, kind: 'cable', write: 64, gap: 46, erase: 50 }], scales: [], cliffs: [], bugs: [],
  },
];
export const FREE = 3, TITLE = 4;
