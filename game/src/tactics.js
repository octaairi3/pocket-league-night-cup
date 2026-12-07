// Tactics: formation shapes that breathe with the ball, pressing triggers and overlap runs.
// The AI steers to these anchors, so a move is shaped by the whole team, not one chaser.
import { PITCH } from './config.js';
import { clamp, pitchX, pitchY, goalCenterY } from './world.js';

export function formationShape(match, p, phase) {
  // Attacking shape stretches the pitch; defending shape compacts toward the ball side.
  const dir = match.half === 1 ? (p.team === 'home' ? 1 : -1) : (p.team === 'home' ? -1 : 1);
  const ballFx = clamp((match.ball.x - PITCH.x) / PITCH.w, 0, 1);
  const ballFy = clamp((match.ball.y - PITCH.y) / PITCH.h, 0, 1);
  const baseFx = dir === 1 ? p.anchorFx : 1 - p.anchorFx;
  const attacking = phase === 'attack';
  const slide = (ballFx - 0.5) * (attacking ? 0.34 : 0.22);
  const width = attacking ? 1.12 : 0.78;
  const fy = 0.5 + (p.anchorFy - 0.5) * width + (ballFy - 0.5) * (attacking ? 0.10 : 0.26);
  const lift = attacking && p.role === 'FW' ? 0.05 * dir : 0;
  return {
    x: pitchX(clamp(baseFx + slide + lift, 0.02, 0.98)),
    y: pitchY(clamp(fy, 0.05, 0.95)),
  };
}

export function pressTrigger(match, team) {
  // Press in pairs when the ball is trapped wide or the carrier's touch runs loose.
  const b = match.ball;
  const wide = Math.abs(b.y - goalCenterY()) > PITCH.h * 0.30;
  const loose = !b.owner;
  const owner = b.owner ? match.players.find((p) => p.id === b.owner) : null;
  const tiredCarrier = owner && owner.team !== team && owner.stamina < 0.35;
  if (loose || tiredCarrier) return 2;
  return wide ? 2 : 1;
}

export function overlapRun(match, p, carrier) {
  // The wide midfielder on the carrier's side runs beyond him to offer the overlap.
  const dir = match.half === 1 ? (p.team === 'home' ? 1 : -1) : (p.team === 'home' ? -1 : 1);
  const side = p.anchorFy < 0.5 ? -1 : 1;
  return {
    x: clamp(carrier.x + dir * 120, PITCH.x + 26, PITCH.x + PITCH.w - 26),
    y: clamp(carrier.y + side * 95, PITCH.y + 34, PITCH.y + PITCH.h - 34),
  };
}

export function laneOpenness(match, from, to) {
  // How clean the passing lane is: 1 is wide open, 0 is threaded through a defender.
  let worst = 1;
  for (const o of match.players) {
    if (o.team === from.team || o.role === 'GK') continue;
    const vx = to.x - from.x, vy = to.y - from.y;
    const len2 = vx * vx + vy * vy || 1;
    const t = clamp(((o.x - from.x) * vx + (o.y - from.y) * vy) / len2, 0, 1);
    const gap = Math.hypot(o.x - (from.x + vx * t), o.y - (from.y + vy * t));
    worst = Math.min(worst, clamp(gap / 46, 0, 1));
  }
  return worst;
}

export function counterAttackThreat(match, team) {
  // A loose ball in midfield with the striker already beyond the press is a break.
  const b = match.ball;
  if (b.owner) return false;
  const fw = match.players.find((p) => p.team === team && p.role === 'FW');
  if (!fw) return false;
  const dir = match.half === 1 ? (team === 'home' ? 1 : -1) : (team === 'home' ? -1 : 1);
  return (fw.x - b.x) * dir > 60 && Math.abs(fw.y - goalCenterY()) < 130;
}
