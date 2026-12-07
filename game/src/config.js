// Senja Strikers — shared constants for the pitch, the teams and the match.
// Every number the rest of the game uses lives here, so tuning is one place.

export const PITCH = {
  width: 960,
  height: 600,
  margin: 46, // grass border around the touchlines, where the crowd sits
  lineWidth: 3,
  goalWidth: 150,
  goalDepth: 26,
  centerRadius: 70,
  penaltyWidth: 300,
  penaltyDepth: 110,
  boxWidth: 170,
  boxDepth: 56,
  spotDistance: 78,
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'SENJA FC',
    short: 'SEN',
    shirt: '#ff7a1a',
    shirtDark: '#c85a00',
    shorts: '#1c2733',
    socks: '#ff7a1a',
    skin: '#8d5a2b',
    attackDir: 1, // attacks the right-hand goal
  },
  away: {
    key: 'away',
    name: 'LAWU UTD',
    short: 'LAW',
    shirt: '#1fae5f',
    shirtDark: '#0e7a3c',
    shorts: '#f2f2f2',
    socks: '#1fae5f',
    skin: '#6b4423',
    attackDir: -1, // attacks the left-hand goal
  },
};

export const MATCH = {
  halfSeconds: 90, // two 90-second halves, about three minutes a match
  kickoffCountdownMs: 1200,
  goalCelebrationMs: 2600,
  halfTimeMs: 4000,
  playerRadius: 13,
  ballRadius: 8,
  sprintDrain: 26, // stamina points per second while sprinting
  staminaRegen: 13, // stamina points per second while resting
  sprintSpeed: 1.55, // multiplier on base speed
  passSpeed: 560,
  shotSpeed: 780,
  maxBallSpeed: 900,
};

export const FORMATIONS = {
  // Home-team shape, in pitch fractions (x along the pitch, y across it).
  // The away team mirrors these on x.
  home: [
    { role: 'GK', x: 0.06, y: 0.5 },
    { role: 'DF', x: 0.26, y: 0.22 },
    { role: 'DF', x: 0.26, y: 0.78 },
    { role: 'MF', x: 0.42, y: 0.32 },
    { role: 'FW', x: 0.52, y: 0.5 },
  ],
  away: [
    { role: 'GK', x: 0.94, y: 0.5 },
    { role: 'DF', x: 0.74, y: 0.22 },
    { role: 'DF', x: 0.74, y: 0.78 },
    { role: 'MF', x: 0.5, y: 0.68 },
    { role: 'FW', x: 0.32, y: 0.5 },
  ],
};

export const AI = {
  shootRange: 320, // carrier shoots inside this distance to the goal
  pressDistance: 34, // a defender this close forces a pass
  looseBallChase: 240, // nearest outfielder chases a loose ball inside this
  passCooldown: 2.5,
  shootCooldown: 4.5,
};

export const CROWD = {
  rows: 3,
  perRow: 64,
  colors: ['#ffd166', '#ef476f', '#118ab2', '#f8f9fa', '#ff9f1c', '#06d6a0'],
};
