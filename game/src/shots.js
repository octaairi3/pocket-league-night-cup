// Staged, deterministic scenes for the entry screenshots: real game states, posed by the maker.
import { PITCH } from './config.js';
import { pitchX, pitchY, playerById, resetKickoff, stepMatch, startPenalty, goalCenterY } from './world.js';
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
    // Level late on, the move being shaped: the carrier rides the press while the striker
    // bends a run in behind, the through-ball lane open, stamina already spent to get here.
    match.half = 2;
    match.score.home = 2; match.score.away = 2;
    match.clock = match.halfSeconds * 0.94;
    match.stats.home.possession = 310; match.stats.away.possession = 290;
    match.stats.home.shots = 9; match.stats.away.shots = 8;
    match.stats.home.onTarget = 5; match.stats.away.onTarget = 4;
    match.stats.home.passes = 58; match.stats.away.passes = 51;
    match.ticker = { text: '87:17  Brandt rides the press — Sorin bends his run in behind, one pass from the final!', t: 9 };
    place(match, 'home-0', 0.05, 0.50, 1);
    place(match, 'home-1', 0.26, 0.22, 1);
    place(match, 'home-2', 0.24, 0.78, 1);
    place(match, 'home-3', 0.66, 0.14, 1);
    const carrier = place(match, 'home-4', 0.705, 0.455, 1, 0.12);
    place(match, 'home-5', 0.60, 0.80, 1);
    const striker = place(match, 'home-6', 0.83, 0.375, 1, -0.25);
    place(match, 'away-0', 0.955, 0.43, -1);
    place(match, 'away-1', 0.865, 0.33, -1);
    place(match, 'away-2', 0.875, 0.66, -1);
    place(match, 'away-3', 0.74, 0.22, -1);
    const presser = place(match, 'away-4', 0.662, 0.405, 1, 0.3);
    place(match, 'away-5', 0.66, 0.78, -1);
    place(match, 'away-6', 0.50, 0.55, -1);
    carrier.stamina = 0.46;
    carrier.vx = 190; carrier.vy = 24; carrier.sprinting = true; carrier.runPhase = 2.2;
    striker.stamina = 0.58;
    striker.vx = 268; striker.vy = -42; striker.sprinting = true; striker.runPhase = 4.1;
    presser.stamina = 0.38;
    presser.vx = 215; presser.vy = 40; presser.sprinting = true; presser.runPhase = 1.3;
    match.ball.owner = carrier.id;
    match.ball.x = carrier.x + 19; match.ball.y = carrier.y + 3;
    // A short dribble trail behind the ball, so the carrier reads at speed
    // even when the cover is shrunk to contact-sheet size.
    match.ball.trail = [];
    for (let i = 6; i >= 1; i--) {
      match.ball.trail.push({
        x: match.ball.x - carrier.vx * i * 0.016,
        y: match.ball.y - carrier.vy * i * 0.016,
        z: 0,
      });
    }
    match.activeId = carrier.id;
    match.charging = true;
    match.charge = 0.62;
    match.hint = {
      target: striker,
      through: { x: pitchX(0.885), y: pitchY(0.345) },
      targetOpen: 64,
    };
    match.excitement = 0.85;
    return 'match';
  }
  if (name === 'shot') {
    // The penalty that decides the final: Sorin's kick rising for the top corner,
    // Haldane at full stretch, both teams frozen on the edge of the box.
    match.half = 2;
    match.score.home = 2; match.score.away = 2;
    match.clock = match.halfSeconds * 0.975;
    match.stats.home.possession = 330; match.stats.away.possession = 300;
    match.stats.home.shots = 11; match.stats.away.shots = 8;
    match.stats.home.onTarget = 6; match.stats.away.onTarget = 4;
    match.ticker = { text: '89:02  PENALTY! Sorin steps up — the Night Cup on one kick of the ball.', t: 9 };
    place(match, 'home-0', 0.05, 0.50, 1);
    place(match, 'home-1', 0.55, 0.20, 1);
    place(match, 'home-2', 0.55, 0.80, 1);
    place(match, 'home-3', 0.80, 0.24, 1);
    place(match, 'home-4', 0.83, 0.66, 1);
    place(match, 'home-5', 0.80, 0.78, 1);
    const shooter = place(match, 'home-6', 0.895, 0.50, 1, -0.35);
    shooter.stamina = 0.4;
    shooter.vx = 90; shooter.vy = -40; shooter.runPhase = 5.2;
    place(match, 'away-0', 0.988, 0.455, -1);
    place(match, 'away-1', 0.82, 0.32, -1);
    place(match, 'away-2', 0.82, 0.68, -1);
    place(match, 'away-3', 0.78, 0.42, -1);
    place(match, 'away-4', 0.78, 0.58, -1);
    place(match, 'away-5', 0.74, 0.80, -1);
    place(match, 'away-6', 0.60, 0.50, -1);
    match.ball.owner = null;
    match.ball.x = pitchX(0.948); match.ball.y = pitchY(0.42);
    match.ball.vx = 640; match.ball.vy = -95; match.ball.z = 42; match.ball.vz = 95;
    match.ball.lastTouch = 'home';
    match.ball.trail = [];
    for (let i = 11; i >= 1; i--) {
      match.ball.trail.push({
        x: match.ball.x - match.ball.vx * i * 0.016,
        y: match.ball.y - match.ball.vy * i * 0.016,
        z: Math.max(0, match.ball.z - i * 2.6),
      });
    }
    match.activeId = 'home-6';
    match.excitement = 1;
    return 'match';
  }
  if (name === 'goal') {
    match.half = 2;
    match.score.home = 3; match.score.away = 2;
    match.clock = match.halfSeconds * 0.90;
    match.stats.home.possession = 320; match.stats.away.possession = 270;
    match.stats.home.shots = 10; match.stats.away.shots = 8;
    match.stats.home.onTarget = 6; match.stats.away.onTarget = 4;
    match.stats.home.passes = 61; match.stats.away.passes = 52;
    place(match, 'home-0', 0.05, 0.50, 1);
    place(match, 'home-1', 0.32, 0.24, 1);
    place(match, 'home-2', 0.30, 0.76, 1);
    place(match, 'home-3', 0.64, 0.20, 1);
    place(match, 'home-4', 0.72, 0.64, 1);
    place(match, 'home-5', 0.68, 0.84, 1);
    const scorer = place(match, 'home-6', 0.86, 0.52, 0.3, -1);
    scorer.stamina = 0.35;
    scorer.vx = 40; scorer.vy = -150; scorer.sprinting = true; scorer.runPhase = 0.7;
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
    match.lastScorerId = 'home-6';
    match.ticker = { text: '85:30  GOAL! Sorin buries it — the red end erupts, the cup is coming home!', t: 9 };
    match.banner = { title: 'GOAL!', sub: 'SORIN scores! CRIMSON COMETS  3 – 2' };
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
  if (name === 'penalty') {
    // The spot kick itself: Sorin on the spot, the corners glowing, the aim
    // ring in the top corner and Haldane bouncing on his line — the set
    // piece the whole final hangs on, posed the moment before the kick.
    // First half, so the Comets attack the right-hand goal like the other
    // staged scenes (the teams swap ends after the break).
    match.half = 1;
    match.score.home = 1; match.score.away = 1;
    match.clock = match.halfSeconds * 0.97;
    match.stats.home.possession = 300; match.stats.away.possession = 280;
    match.stats.home.shots = 6; match.stats.away.shots = 5;
    match.stats.home.onTarget = 3; match.stats.away.onTarget = 2;
    match.stats.home.passes = 34; match.stats.away.passes = 30;
    place(match, 'home-0', 0.05, 0.50, 1);
    place(match, 'home-1', 0.62, 0.18, 1);
    place(match, 'home-2', 0.62, 0.82, 1);
    place(match, 'home-3', 0.76, 0.26, 1);
    place(match, 'home-4', 0.78, 0.72, 1);
    place(match, 'home-5', 0.72, 0.86, 1);
    place(match, 'away-1', 0.80, 0.30, -1);
    place(match, 'away-2', 0.82, 0.70, -1);
    place(match, 'away-3', 0.74, 0.44, -1);
    place(match, 'away-4', 0.74, 0.58, -1);
    place(match, 'away-5', 0.68, 0.80, -1);
    place(match, 'away-6', 0.60, 0.50, -1);
    startPenalty(match, 'home');
    const taker = playerById(match, match.penalty.takerId);
    taker.stamina = 0.42;
    match.bannerT = 9;
    match.ticker = { text: '44:02  PENALTY! Sorin picks his corner — Haldane has to guess right.', t: 9 };
    // Staged scenes aim where the move is going: the ring sits in the top
    // corner the taker has chosen (main.js reads the aim from the hint).
    match.hint = {
      target: taker,
      through: { x: match.penalty.goalX - 3, y: goalCenterY() - 58 },
      targetOpen: 64,
    };
    match.excitement = 1;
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
