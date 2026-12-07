// Staged, deterministic scenes for the entry screenshots: real game states, posed by the maker.
import { PITCH } from './config.js';
import { pitchX, pitchY, playerById, resetKickoff, stepMatch } from './world.js';
import { updateAI } from './ai.js';

function place(match, id, fx, fy, dirX = 1, dirY = 0) {
  const p = playerById(match, id);
  p.x = pitchX(fx); p.y = pitchY(fy);
  p.dirX = dirX; p.dirY = dirY;
  p.vx = 0; p.vy = 0;
  return p;
}

function settle(match, seconds) {
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) {
    updateAI(match, dt, 'home-4');
    stepMatch(match, dt);
  }
}

export function stageShot(match, name) {
  match.phase = 'play';
  match.banner = null; match.bannerT = 0;
  if (name === 'start') {
    resetKickoff(match, 'home');
    match.phase = 'play';
    match.clock = 0;
    return 'title';
  }
  if (name === 'play') {
    // A second-half attack: the Comets work the ball toward the right-hand goal.
    match.half = 2;
    match.score.home = 2; match.score.away = 1;
    match.clock = match.halfSeconds * 0.48;
    match.stats.home.possession = 210; match.stats.away.possession = 150;
    match.stats.home.shots = 6; match.stats.away.shots = 4;
    place(match, 'home-0', 0.05, 0.50, 1);
    place(match, 'home-1', 0.24, 0.24, 1);
    place(match, 'home-2', 0.22, 0.76, 1);
    place(match, 'home-3', 0.52, 0.16, 1);
    place(match, 'home-4', 0.60, 0.44, 1, 0.2);
    place(match, 'home-5', 0.55, 0.80, 1);
    place(match, 'home-6', 0.78, 0.55, 1);
    place(match, 'away-0', 0.95, 0.47, -1);
    place(match, 'away-1', 0.80, 0.30, -1);
    place(match, 'away-2', 0.82, 0.70, -1);
    place(match, 'away-3', 0.66, 0.24, -1);
    place(match, 'away-4', 0.68, 0.52, -1);
    place(match, 'away-5', 0.64, 0.82, -1);
    place(match, 'away-6', 0.44, 0.58, -1);
    const carrier = playerById(match, 'home-4');
    match.ball.owner = carrier.id;
    match.ball.x = carrier.x + 14; match.ball.y = carrier.y + 3;
    match.activeId = carrier.id;
    match.excitement = 0.55;
    settle(match, 0.35);
    return 'match';
  }
  if (name === 'shot') {
    // The strike itself: a rising shot beating the dive, crowd on its feet.
    match.half = 2;
    match.score.home = 2; match.score.away = 2;
    match.clock = match.halfSeconds * 0.86;
    match.stats.home.possession = 300; match.stats.away.possession = 260;
    match.stats.home.shots = 9; match.stats.away.shots = 7;
    place(match, 'home-0', 0.05, 0.50, 1);
    place(match, 'home-1', 0.30, 0.22, 1);
    place(match, 'home-2', 0.28, 0.78, 1);
    place(match, 'home-3', 0.62, 0.18, 1);
    place(match, 'home-4', 0.70, 0.62, 1);
    place(match, 'home-5', 0.66, 0.86, 1);
    place(match, 'home-6', 0.845, 0.44, 1, -0.2);
    place(match, 'away-0', 0.955, 0.40, -1);
    place(match, 'away-1', 0.86, 0.30, -1);
    place(match, 'away-2', 0.88, 0.68, -1);
    place(match, 'away-3', 0.74, 0.30, -1);
    place(match, 'away-4', 0.76, 0.56, -1);
    place(match, 'away-5', 0.72, 0.80, -1);
    place(match, 'away-6', 0.52, 0.50, -1);
    match.ball.owner = null;
    match.ball.x = pitchX(0.905); match.ball.y = pitchY(0.415);
    match.ball.vx = 420; match.ball.vy = -40; match.ball.z = 22; match.ball.vz = 60;
    match.ball.lastTouch = 'home';
    match.activeId = 'home-6';
    match.excitement = 0.9;
    return 'match';
  }
  if (name === 'goal') {
    match.half = 2;
    match.score.home = 3; match.score.away = 2;
    match.clock = match.halfSeconds * 0.90;
    match.stats.home.possession = 320; match.stats.away.possession = 270;
    place(match, 'home-0', 0.05, 0.50, 1);
    place(match, 'home-1', 0.32, 0.24, 1);
    place(match, 'home-2', 0.30, 0.76, 1);
    place(match, 'home-3', 0.64, 0.20, 1);
    place(match, 'home-4', 0.72, 0.64, 1);
    place(match, 'home-5', 0.68, 0.84, 1);
    place(match, 'home-6', 0.86, 0.52, 1);
    place(match, 'away-0', 0.96, 0.44, -1);
    place(match, 'away-1', 0.87, 0.32, -1);
    place(match, 'away-2', 0.89, 0.68, -1);
    place(match, 'away-3', 0.76, 0.30, -1);
    place(match, 'away-4', 0.78, 0.58, -1);
    place(match, 'away-5', 0.74, 0.80, -1);
    place(match, 'away-6', 0.55, 0.52, -1);
    match.ball.owner = null;
    match.ball.x = PITCH.x + PITCH.w + 10; match.ball.y = pitchY(0.47);
    match.ball.vx = 60; match.ball.vy = 0; match.ball.z = 6;
    match.phase = 'goal'; match.phaseT = 2.4;
    match.banner = { title: 'GOAL!', sub: 'CRIMSON COMETS  3 – 2' };
    match.bannerT = 2.4;
    match.excitement = 1;
    for (let i = 0; i < 70; i++) {
      match.confetti.push({
        x: match.ball.x + match.rng.range(-90, 10), y: match.ball.y + match.rng.range(-70, 40),
        vx: match.rng.range(-120, 40), vy: match.rng.range(-200, -40),
        t: match.rng.range(0, 0.5), life: match.rng.range(1.4, 2.4),
        color: match.rng.pick(['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#ffffff']),
        rot: match.rng.range(0, 6.28),
      });
    }
    return 'match';
  }
  if (name === 'end') {
    match.half = 2;
    match.clock = match.halfSeconds;
    match.score.home = 3; match.score.away = 2;
    match.stats.home.shots = 11; match.stats.away.shots = 8;
    match.stats.home.onTarget = 6; match.stats.away.onTarget = 4;
    match.stats.home.passes = 64; match.stats.away.passes = 52;
    match.stats.home.possession = 330; match.stats.away.possession = 270;
    match.phase = 'fulltime';
    return 'fulltime';
  }
  return 'match';
}
