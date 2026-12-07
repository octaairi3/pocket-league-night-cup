// Team intelligence: shape, pressing, runs, passing choices and goalkeeping.
import { PITCH, GOAL, BOX, BASE_SPEED, SPRINT_MULT } from './config.js';
import {
  clamp, dist, pitchX, pitchY, goalCenterY, attackDir, anchorPoint,
  ballOwner, teammates, opponents, passBall, shootBall, tackle, playerById,
} from './world.js';
import { formationShape, pressTrigger, overlapRun, laneOpenness, counterAttackThreat } from './tactics.js';

function steer(p, tx, ty, speedScale, sprint = false) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.7; p.vy *= 0.7; return; }
  const sp = BASE_SPEED * p.pace * speedScale * (sprint ? SPRINT_MULT : 1);
  const ease = clamp(d / 40, 0.25, 1);
  p.vx = (dx / d) * sp * ease;
  p.vy = (dy / d) * sp * ease;
  p.sprinting = sprint && d > 30;
}

function nearest(list, point) {
  let best = null, bd = Infinity;
  for (const p of list) { const d = dist(p, point); if (d < bd) { bd = d; best = p; } }
  return best;
}

function openness(match, p) {
  const opp = opponents(match, p);
  let min = Infinity;
  for (const o of opp) min = Math.min(min, dist(p, o));
  return min;
}

function goalTarget(match, team) {
  const dir = attackDir(match, team);
  return { x: dir === 1 ? PITCH.x + PITCH.w : PITCH.x, y: goalCenterY() };
}

function aiShoot(match, p) {
  const g = goalTarget(match, p.team);
  const cy = goalCenterY();
  const corner = match.rng.chance(0.5) ? -1 : 1;
  const aimY = cy + corner * GOAL.mouth * match.rng.range(0.22, 0.40);
  const err = (p.team === 'away' ? match.difficulty.shotErr : 0.18) * GOAL.mouth;
  const ty = aimY + match.rng.range(-err, err);
  const d = dist(p, g);
  const power = clamp(0.45 + d / 700, 0.4, 1);
  shootBall(match, p, g.x + attackDir(match, p.team) * 10, ty, power);
}

function aiPassChoice(match, p) {
  const mates = teammates(match, p).filter((m) => m.role !== 'GK');
  const g = goalTarget(match, p.team);
  let best = null, bestScore = -Infinity;
  for (const m of mates) {
    const forward = (attackDir(match, p.team) === 1 ? m.x - p.x : p.x - m.x);
    const open = openness(match, m);
    const laneRisk = opponents(match, p).reduce((acc, o) => {
      const t = clamp(((o.x - p.x) * (m.x - p.x) + (o.y - p.y) * (m.y - p.y)) / Math.max(1, dist(p, m) ** 2), 0, 1);
      const lx = p.x + (m.x - p.x) * t, ly = p.y + (m.y - p.y) * t;
      const gap = Math.hypot(o.x - lx, o.y - ly);
      return acc + (gap < 26 ? 1 : 0);
    }, 0);
    const score = forward * 0.9 + open * 1.6 - laneRisk * 130 - dist(p, m) * 0.12 - dist(m, g) * 0.05
      + laneOpenness(match, p, m) * 95;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

function carrierAI(match, p, dt) {
  const g = goalTarget(match, p.team);
  const dGoal = dist(p, g);
  const pressure = nearest(opponents(match, p), p);
  const pressureD = pressure ? dist(p, pressure) : 999;
  p.thinkT -= dt;
  const thinkEvery = p.team === 'away' ? match.difficulty.react : 0.22;

  // Dribble: head for goal, bending away from the nearest defender and the touchlines.
  let tx = g.x, ty = g.y + clamp(p.y - g.y, -1, 1) * 60;
  if (pressure && pressureD < 90) {
    tx += (p.x - pressure.x) * 1.4;
    ty += (p.y - pressure.y) * 1.4;
  }
  ty = clamp(ty, PITCH.y + 40, PITCH.y + PITCH.h - 40);
  const sprint = pressureD > 60 && dGoal > 220 && p.stamina > 0.35;
  steer(p, tx, ty, 1, sprint);

  if (p.thinkT > 0) return;
  p.thinkT = thinkEvery * match.rng.range(0.8, 1.25);

  const shootRange = p.team === 'away' ? 330 : 320;
  if ((dGoal < shootRange && Math.abs(p.y - g.y) < 215) || dGoal < 185) {
    aiShoot(match, p);
    return;
  }
  // The break is on: release the striker early, before the defence can reset.
  if (counterAttackThreat(match, p.team) || (pressureD > 120 && dGoal > 380 && match.rng.chance(0.3))) {
    const fw = teammates(match, p).find((m) => m.role === 'FW');
    if (fw && laneOpenness(match, p, fw) > 0.45) { passBall(match, p, fw, true); return; }
  }
  // A tired carrier plays it earlier: stamina is spent shaping the move, not saved for one hero run.
  const pressured = pressureD < (p.stamina < 0.3 ? 78 : 55);
  const wide = Math.abs(p.y - goalCenterY()) > 210;
  if (wide && dGoal < 330) {
    // Cross toward the striker arriving in the box.
    const fw = teammates(match, p).find((m) => m.role === 'FW') ?? aiPassChoice(match, p);
    if (fw) { passBall(match, p, fw, false); return; }
  }
  if (pressured || match.rng.chance(0.16)) {
    const target = aiPassChoice(match, p);
    if (target) {
      const forward = attackDir(match, p.team) === 1 ? target.x - p.x : p.x - target.x;
      if (pressured || forward > 30 || openness(match, target) > 85) {
        const through = openness(match, target) > 70 && forward > 0;
        passBall(match, p, target, through && match.rng.chance(0.4));
      }
    }
  }
}

function goalkeeperAI(match, p, dt) {
  const b = match.ball;
  const dir = attackDir(match, p.team);
  const gx = dir === 1 ? PITCH.x : PITCH.x + PITCH.w;
  const cy = goalCenterY();
  const owner = ballOwner(match);
  if (owner === p) {
    p.thinkT -= dt;
    steer(p, gx + dir * 40, cy, 0.5);
    if (p.thinkT <= 0) {
      p.thinkT = 0.8;
      const wide = teammates(match, p).filter((m) => m.role === 'MF' || m.role === 'DF');
      const target = wide.sort((a, c) => openness(match, c) - openness(match, a))[0];
      if (target) passBall(match, p, target, false);
    }
    return;
  }
  const ballDist = Math.hypot(b.x - gx, b.y - cy);
  const loose = !owner;
  if (loose && ballDist < 150 && Math.abs(b.y - cy) < BOX.h / 2) {
    steer(p, b.x, b.y, 1.15, true);
    return;
  }
  // Track the ball's height from a shallow arc in front of the goal.
  const depth = clamp(64 - ballDist * 0.05, 22, 58);
  const ty = cy + clamp(b.y - cy, -GOAL.mouth / 2 - 18, GOAL.mouth / 2 + 18) * 0.82;
  steer(p, gx + dir * depth, ty, 1.05, Math.abs(ty - p.y) > 60);
  p.dirX = dir; p.dirY = clamp((b.y - p.y) / 200, -0.6, 0.6);
}

function supportRun(match, p) {
  const a = anchorPoint(match, p);
  const owner = ballOwner(match);
  if (!owner || owner.team !== p.team) return a;
  const dir = attackDir(match, p.team);
  if (p.role === 'FW') {
    // Run in behind, on the shoulder of the last defender.
    return {
      x: clamp(owner.x + dir * 150, PITCH.x + 30, PITCH.x + PITCH.w - 30),
      y: clamp(goalCenterY() + (p.y < goalCenterY() ? -55 : 55), PITCH.y + 50, PITCH.y + PITCH.h - 50),
    };
  }
  if (p.role === 'MF') {
    // The midfielder on the carrier's side overlaps; the far one tucks in for the switch.
    const carrierSide = owner.y < goalCenterY() ? -1 : 1;
    const mySide = p.anchorFy < 0.5 ? -1 : 1;
    if (mySide === carrierSide && p.stamina > 0.3) return overlapRun(match, p, owner);
    return {
      x: clamp(a.x + dir * 40, PITCH.x + 24, PITCH.x + PITCH.w - 24),
      y: clamp(owner.y + (p.anchorFy < 0.5 ? -120 : 120), PITCH.y + 36, PITCH.y + PITCH.h - 36),
    };
  }
  return formationShape(match, p, 'attack');
}

export function updateAI(match, dt, humanId) {
  if (match.phase !== 'play') return;
  const owner = ballOwner(match);
  const b = match.ball;

  for (const team of ['home', 'away']) {
    const squad = match.players.filter((p) => p.team === team);
    const outfield = squad.filter((p) => p.role !== 'GK');
    const defending = !owner || owner.team !== team;
    // Pressing hunts in pairs on the trigger — a wide trap, a loose ball, a tired carrier.
    const trigger = pressTrigger(match, team);
    const pressCount = team === 'away' && match.difficulty.press <= 0.6 ? 1 : trigger;
    const sorted = [...outfield].sort((a, c) => dist(a, b) - dist(c, b));
    const pressers = new Set(sorted.slice(0, pressCount).map((p) => p.id));
    const chaser = !owner ? sorted[0] : null;

    for (const p of squad) {
      if (p.id === humanId) continue;
      if (p.role === 'GK') { goalkeeperAI(match, p, dt); continue; }
      if (owner === p) { carrierAI(match, p, dt); continue; }
      if (chaser && p.id === chaser.id) {
        steer(p, b.x + b.vx * 0.12, b.y + b.vy * 0.12, 1.02, dist(p, b) > 90);
        continue;
      }
      if (defending && pressers.has(p.id)) {
        const target = owner ?? b;
        // Pressing is stamina-gated: a spent presser jockeys instead of sprinting past the ball.
        const canSprint = p.stamina > 0.25;
        steer(p, target.x, target.y, canSprint ? 1.0 : 0.85, canSprint && dist(p, target) > 80);
        if (owner && dist(p, owner) < 26) {
          const slide = dist(p, owner) > 20 && match.rng.chance(team === 'away' ? 0.35 : 0.2);
          tackle(match, p, slide);
        }
        continue;
      }
      if (defending) {
        // Cover cuts the passing lane: shadow the most dangerous open opponent's lane
        // from the ball, blended with the goal-side anchor so the shape never tears.
        const g = { x: attackDir(match, team) === 1 ? PITCH.x : PITCH.x + PITCH.w, y: goalCenterY() };
        const a = formationShape(match, p, 'defend');
        const threats = opponents(match, p).filter((o) => o.role !== 'GK' && (!owner || o.id !== owner.id));
        let laneX = b.x + (g.x - b.x) * 0.35, laneY = b.y;
        if (owner && threats.length > 0) {
          let best = null, bestScore = -Infinity;
          for (const o of threats) {
            const forward = attackDir(match, o.team) === 1 ? o.x - b.x : b.x - o.x;
            const score = openness(match, o) * 1.4 + forward * 0.8 - dist(b, o) * 0.1;
            if (score > bestScore) { bestScore = score; best = o; }
          }
          if (best) {
            laneX = b.x + (best.x - b.x) * 0.55;
            laneY = b.y + (best.y - b.y) * 0.55;
          }
        }
        const coverX = a.x * 0.45 + laneX * 0.55;
        const coverY = a.y * 0.45 + laneY * 0.55;
        steer(p, coverX, coverY, 0.9);
        continue;
      }
      const run = supportRun(match, p);
      steer(p, run.x, run.y, 0.92, p.role === 'FW' && p.stamina > 0.3);
    }
  }
}

export function bestPassTarget(match, from, aimX, aimY) {
  const mates = teammates(match, from).filter((m) => m.role !== 'GK');
  let best = null, bestScore = -Infinity;
  for (const m of mates) {
    const toMate = Math.atan2(m.y - from.y, m.x - from.x);
    const toAim = Math.atan2(aimY - from.y, aimX - from.x);
    let diff = Math.abs(toMate - toAim);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const score = -diff * 260 + openness(match, m) * 0.8 - dist(from, m) * 0.08;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

// The move the carrier is shaping: the best pass on, and the space a through ball would find.
// The renderer draws both, so shaping a move is something the player can see, not just do.
export function laneHint(match, from, aimX, aimY) {
  const target = bestPassTarget(match, from, aimX, aimY);
  if (!target) return null;
  const dir = attackDir(match, from.team);
  const through = {
    x: clamp(target.x + dir * 95, PITCH.x + 24, PITCH.x + PITCH.w - 24),
    y: clamp(target.y + (target.y - from.y) * 0.35, PITCH.y + 24, PITCH.y + PITCH.h - 24),
  };
  return { target, through, targetOpen: openness(match, target) };
}

export function switchTarget(match) {
  const b = match.ball;
  const home = match.players.filter((p) => p.team === 'home' && p.role !== 'GK');
  home.sort((a, c) => dist(a, b) - dist(c, b));
  const current = playerById(match, match.activeId);
  if (home[0] && home[0].id !== match.activeId) return home[0].id;
  return home[1] ? home[1].id : current.id;
}
