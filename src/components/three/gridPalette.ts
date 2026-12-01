export const GRID_PALETTE = {
  light: {
    wall: 0x33b1ff,
    path: 0x05ffdb,
    pathGlow: 0x06b5a4,
    floor: 0x0064ab,
    keyLight: 0xe4f4ff,
  },
  dark: {
    wall: 0x24435d,
    path: 0x10b981,
    pathGlow: 0x059669,
    floor: 0x142a43,
    keyLight: 0x38bdf8,
  },
}

export const PATHFINDING_PALETTE = {
  light: {
    board: 0xa9c1de,
    tiles: {
      empty: 0xe5eef9,
      wall: GRID_PALETTE.light.wall,
      start: 0x00aa92,
      target: 0xe43e61,
      path: 0x1456d9,
      current: 0x233757,
      frontier: 0xfbbf24,
      visited: 0x9bb8dd,
    },
  },
  dark: {
    board: 0x101922,
    tiles: {
      empty: GRID_PALETTE.dark.floor,
      wall: GRID_PALETTE.dark.wall,
      start: GRID_PALETTE.dark.path,
      target: 0xfb7185,
      path: 0x38bdf8,
      current: 0xf4f4f5,
      frontier: 0xfbbf24,
      visited: 0x42668c,
    },
  },
}
