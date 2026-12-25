export const GAME = {
  time: 120000,
  reward: 100,
  clear: 980,
  snap: 245,
  dpr: 1.75,
  store: 'pg:lantern-lens:',
  epsilon: 1e-7,
}
export const COLORS = ['#1dd4c7', '#fa6654', '#9d84fa']
export const HALF_PI = Math.PI / 2
export const VIEW = { paper: 7.8, height: 8.5, width: 10.2, spacing: 2.72, maxFPS: 45 }
// Faces are counterclockwise in local X/Y. Each lens has its own fixed paper offset.
// Pose bits 0..1 specify quarter turns. Bit 2 selects the side profile.
const gem = (x, y, face, depth, start, end = 0) => ({ x, y, face, depth, start, end })
const peak = (w, h) => [
  [-w, -h],
  [w, -h],
  [0, h],
]
const box = (w, h) => [
  [-w, -h],
  [w, -h],
  [w, h],
  [-w, h],
]
const sail = (w, h) => [
  [-w, -h],
  [w, -h],
  [w, h],
]
const wing = [
  [-2, -1.55],
  [-0.65, -1.9],
  [1.8, -0.35],
  [1.8, 0.4],
  [-1.95, 2.3],
]
export const levels = [
  // Cottage
  [gem(0, 1.05, peak(2.23, 1.08), 1.25, 3), gem(0, -1.25, box(1.81, 1.22), 1.6, 0)],
  // Skiff
  [
    gem(-1.22, 0.7, sail(1.1, 1.85), 1.1, 1),
    gem(
      0,
      -1.85,
      [
        [-2.25, -0.65],
        [2.25, -0.65],
        [3.6, 0.65],
        [-3.6, 0.65],
      ],
      1.35,
      0,
    ),
    gem(
      1.06,
      0.28,
      [
        [-0.94, -1.43],
        [0.94, -1.43],
        [-0.94, 1.43],
      ],
      0.92,
      3,
    ),
  ].map((p) => ({
    ...p,
    x: p.x * 0.64,
    y: p.y * 0.64,
    depth: p.depth * 0.64,
    face: p.face.map(([x, y]) => [x * 0.64, y * 0.64]),
  })),
  // Spruce
  [
    gem(0, 1.26, peak(1.82, 1.52), 1.25, 4),
    gem(0, -0.18, peak(2.48, 1.52), 1.6, 1),
    gem(0, -2.14, peak(1.38, 0.54), 0.85, 0, 4),
  ],
  // Minnow
  [
    gem(-2.87, 0, peak(1.82, 1.15), 1.12, 1, 3),
    gem(
      0.56,
      0,
      [
        [-2.47, 0],
        [-0.21, -1.56],
        [1.55, -1.23],
        [2.95, 0],
        [1.55, 1.23],
        [-0.21, 1.56],
      ],
      1.4,
      1,
    ),
    gem(0.04, 1.62, sail(1.04, 0.91), 1.1, 3, 2),
  ],
  // Battlements
  [
    gem(
      -2.18,
      0,
      [
        [-1, -2.42],
        [1, -2.42],
        [1, 1],
        [0, 2.42],
        [-1, 1],
      ],
      1,
      6,
    ),
    gem(0, -1.04, peak(1.86, 1.38), 2.42, 0, 4),
    gem(
      2.18,
      0,
      [
        [-1, -2.42],
        [1, -2.42],
        [1, 1],
        [0, 2.42],
        [-1, 1],
      ],
      1,
      1,
    ),
  ],
  // Moth
  [
    gem(-1.91, 0, wing, 1.12, 6),
    gem(0, -0.06, peak(1.27, 1.82), 0.54, 1, 4),
    gem(1.91, 0, wing.map(([x, y]) => [-x, y]).reverse(), 1.12, 3),
  ],
]
