// Set pieces: penalty spots, corner routines and free-kick walls.
// Pure geometry helpers the match world calls when play restarts.
import { PITCH, BOX, SIXYARD } from './config.js';

const goalCenterY = () => PITCH.y + PITCH.h / 2;

export function penaltySpotFor(defendingTeam, attackDirFn) {
  // The spot sits 100px in front of the goal the defending team protects.
  const dir = attackDirFn(defendingTeam);
  const gx = dir === 1 ? PITCH.x : PITCH.x + PITCH.w;
  return { x: gx + dir * 100, y: goalCenterY() };
}

export function foulIsPenalty(x, y, defendingTeam, attackDirFn) {
  // A foul inside the defending team's penalty box is a penalty, not a free kick.
  const dir = attackDirFn(defendingTeam);
  const gx = dir === 1 ? PITCH.x : PITCH.x + PITCH.w;
  const inX = dir === 1 ? x <= gx + BOX.w : x >= gx - BOX.w;
  const inY = Math.abs(y - goalCenterY()) <= BOX.h / 2;
  return inX && inY;
}

export function penaltyAimPoints(attackingTeam, attackDirFn) {
  // The four corners a taker can pick, just inside each post and under the bar.
  const dir = attackDirFn(attackingTeam);
  const gx = dir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const cy = goalCenterY();
  return [
    { id: 'top-left', x: gx, y: cy - 58 },
    { id: 'top-right', x: gx, y: cy + 58 },
    { id: 'low-left', x: gx, y: cy - 62 },
    { id: 'low-right', x: gx, y: cy + 62 },
  ];
}

export function cornerRoutine(attackingTeam, attackDirFn, cornerY) {
  // Attackers split near-post, far-post and penalty-spot runs; the taker swings it in.
  const dir = attackDirFn(attackingTeam);
  const gx = dir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const cy = goalCenterY();
  const nearSide = cornerY < cy ? -1 : 1;
  return {
    nearPost: { x: gx - dir * (SIXYARD.w + 14), y: cy + nearSide * 34 },
    farPost: { x: gx - dir * (SIXYARD.w + 22), y: cy - nearSide * 46 },
    spot: { x: gx - dir * 100, y: cy + nearSide * 10 },
    edge: { x: gx - dir * (BOX.w + 18), y: cy - nearSide * 60 },
  };
}

export function freeKickWall(ballX, ballY, goalX, goalY, count = 3) {
  // Defenders line up shoulder to shoulder on the line from ball to goal, 9.15m out.
  const dx = goalX - ballX, dy = goalY - ballY;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d;
  const px = -uy, py = ux;
  const wall = [];
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) / 2) * 17;
    wall.push({ x: ballX + ux * 74 + px * off, y: ballY + uy * 74 + py * off });
  }
  return wall;
}

export function keeperDiveTarget(spot, aim, guessCorrect, rng) {
  // A keeper who reads the kick gets fingertips to it; a wrong guess is a spectator.
  const side = Math.sign(aim.y - spot.y) || (rng.chance(0.5) ? -1 : 1);
  const diveSide = guessCorrect ? side : -side;
  return { x: spot.x, y: spot.y + diveSide * 56, side: diveSide };
}
