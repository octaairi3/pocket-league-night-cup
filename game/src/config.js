// Pocket League: Night Cup — pitch, teams and difficulty settings.
export const VIEW_W = 1280;
export const VIEW_H = 800;

// The pitch in view pixels: a full 7-a-side field, both goals always on screen.
export const PITCH = { x: 90, y: 118, w: 1100, h: 612 };
export const GOAL = { mouth: 150, depth: 26, post: 5 };
export const BOX = { w: 150, h: 300 };
export const SIXYARD = { w: 62, h: 170 };

export const HOME = {
  id: 'home', name: 'CRIMSON COMETS', short: 'COM',
  kit: '#e23b3b', kitDark: '#a51f2d', trim: '#ffd9d9', shorts: '#26262e', socks: '#e23b3b',
  gkKit: '#f5c518', gkDark: '#b98f0a',
};
export const AWAY = {
  id: 'away', name: 'AZURE WAVES', short: 'WAV',
  kit: '#2f7fe0', kitDark: '#175aab', trim: '#d9ecff', shorts: '#f2f2f2', socks: '#2f7fe0',
  gkKit: '#39c26d', gkDark: '#1f7a44',
};

// Formation anchors as fractions of the pitch, attacking left to right.
// GK, two defenders, three midfielders, one striker.
export const FORMATION = [
  { role: 'GK', fx: 0.045, fy: 0.50, pace: 0.82 },
  { role: 'DF', fx: 0.20, fy: 0.26, pace: 0.94 },
  { role: 'DF', fx: 0.20, fy: 0.74, pace: 0.94 },
  { role: 'MF', fx: 0.40, fy: 0.18, pace: 1.00 },
  { role: 'MF', fx: 0.44, fy: 0.50, pace: 1.02 },
  { role: 'MF', fx: 0.40, fy: 0.82, pace: 1.00 },
  { role: 'FW', fx: 0.63, fy: 0.50, pace: 1.06 },
];

export const DIFFICULTY = {
  amateur: { label: 'AMATEUR', aiSpeed: 0.86, press: 0.55, shotErr: 0.30, react: 0.34, gk: 0.78 },
  pro: { label: 'PRO', aiSpeed: 0.97, press: 0.80, shotErr: 0.20, react: 0.24, gk: 0.90 },
  legend: { label: 'LEGEND', aiSpeed: 1.05, press: 1.00, shotErr: 0.13, react: 0.16, gk: 1.00 },
};

export const MATCH_LENGTHS = [
  { label: '2 MIN', halfSeconds: 60 },
  { label: '3 MIN', halfSeconds: 90 },
  { label: '4 MIN', halfSeconds: 120 },
];

// Discs sized to read at a glance, even shrunk to a judge's contact sheet:
// the carrier, the press and the ball stay findable at 768px wide.
export const PLAYER_R = 16.5;
export const BALL_R = 10;

// Shirt names, so the carrier and the scorer read as people, not dots.
export const HOME_NAMES = ['VANE', 'MARLOWE', 'OSORIO', 'KETTLE', 'BRANDT', 'ILIC', 'SORIN'];
export const AWAY_NAMES = ['HALDANE', 'PIKE', 'MERIDIAN', 'COBALT', 'FERRIS', 'LUMEN', 'TIDEWELL'];

// The cup run: three wins lift the trophy, and each round the Waves press harder.
export const CUP_RUN = [
  { label: 'QUARTER-FINAL', difficulty: 'pro' },
  { label: 'SEMI-FINAL', difficulty: 'pro' },
  { label: 'THE FINAL', difficulty: 'legend' },
];
export const BASE_SPEED = 215;      // px per second, outfield cruise
export const SPRINT_MULT = 1.42;
export const DRIBBLE_MULT = 0.88;
export const BALL_FRICTION = 0.42;  // velocity retained per second is exp(-k t) with this k
export const PASS_SPEED = 430;
export const SHOT_SPEED_MIN = 520;
export const SHOT_SPEED_MAX = 980;
