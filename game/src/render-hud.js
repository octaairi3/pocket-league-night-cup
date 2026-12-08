// Broadcast furniture: team crests, the momentum meter, the commentary ticker,
// penalty target corners and the Night Cup bracket.
import { VIEW_W, HOME, AWAY } from './config.js';
import { clamp, goalCenterY } from './world.js';
import { momentum } from './commentary.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawTeamCrest(ctx, team, x, y, size = 22) {
  // A little shield: Comets carry a gold star, Waves a white crest line.
  const t = team === 'home' ? HOME : AWAY;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = t.kit;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.lineTo(size, size * 0.62);
  ctx.quadraticCurveTo(size, size, size / 2, size * 1.08);
  ctx.quadraticCurveTo(0, size, 0, size * 0.62);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  if (team === 'home') {
    ctx.font = `bold ${size * 0.62}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('★', size / 2, size * 0.44);
  } else {
    ctx.beginPath();
    ctx.moveTo(3, size * 0.52);
    ctx.quadraticCurveTo(size * 0.3, size * 0.3, size * 0.5, size * 0.52);
    ctx.quadraticCurveTo(size * 0.7, size * 0.74, size - 3, size * 0.52);
    ctx.lineWidth = 2.4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  }
  ctx.restore();
}

export function drawMomentumBar(ctx, match) {
  // The label rides beside the bar, clear of the possession strip above and
  // the shots strip below, so the three broadcast rows never collide.
  const m = momentum(match);
  const x = 470, y = 71, w = 340, h = 8;
  ctx.fillStyle = 'rgba(8,14,32,0.85)';
  roundRect(ctx, x - 86, y - 3, w + 172, h + 6, 6); ctx.fill();
  ctx.fillStyle = HOME.kit;
  roundRect(ctx, x, y, w * m, h, 3); ctx.fill();
  ctx.fillStyle = AWAY.kit;
  roundRect(ctx, x + w * m, y, w * (1 - m), h, 3); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + w * m - 1, y - 2, 2, h + 4);
  ctx.font = 'bold 9.5px "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('MOMENTUM', x - 12, y + h / 2);
  ctx.textAlign = 'left';
  ctx.fillText(m >= 0.5 ? 'COMETS' : 'WAVES', x + w + 12, y + h / 2);
}

export function drawCommentaryTicker(ctx, match) {
  if (!match.ticker) return;
  const x = 190, y = 742, w = 900, h = 24;
  ctx.fillStyle = 'rgba(5,8,20,0.9)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 8); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 10px "Segoe UI", sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('LIVE', x + 12, y + h / 2);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = '13px "Segoe UI", sans-serif';
  ctx.fillText(match.ticker.text, x + 52, y + h / 2);
}

export function drawPenaltyTargets(ctx, match, aimX, aimY) {
  // The four corners glow while the taker picks a spot; the aim ring shows the choice.
  if (match.phase !== 'penalty' || !match.penalty || match.penalty.taken) return;
  const cy = goalCenterY();
  const gx = match.penalty.goalX;
  const pulse = 0.55 + Math.sin(match.time * 6) * 0.2;
  ctx.save();
  for (const dy of [-58, 58]) {
    ctx.fillStyle = `rgba(255,209,102,${pulse})`;
    ctx.beginPath(); ctx.arc(gx, cy + dy, 9, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(gx, cy + dy, 13, 0, 6.29); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,224,102,0.95)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(aimX, aimY, 10, 0, 6.29); ctx.stroke();
  ctx.restore();
}

export const CUP_ROUNDS = ['QUARTER-FINAL', 'SEMI-FINAL', 'THE FINAL'];

export function drawCupBracket(ctx, ui, cx, y) {
  // The road to the cup: three rounds, results inked in as the run goes on.
  const results = ui.cupResults ?? [];
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px "Segoe UI", sans-serif';
  ctx.fillText('ROAD TO THE NIGHT CUP', cx, y);
  CUP_ROUNDS.forEach((label, i) => {
    const bx = cx - 330 + i * 225;
    const done = results[i];
    const current = i === (ui.cupRound ?? 0) && !done;
    ctx.fillStyle = current ? 'rgba(255,209,102,0.16)' : 'rgba(16,29,61,0.9)';
    roundRect(ctx, bx, y + 14, 200, 54, 9); ctx.fill();
    ctx.strokeStyle = current ? '#ffd166' : '#3a5a9e'; ctx.lineWidth = current ? 2 : 1.2;
    roundRect(ctx, bx, y + 14, 200, 54, 9); ctx.stroke();
    ctx.fillStyle = '#9fd0ff';
    ctx.font = 'bold 10.5px "Segoe UI", sans-serif';
    ctx.fillText(label, bx + 100, y + 30);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.fillText(done ? done : current ? 'COMETS vs WAVES' : '—', bx + 100, y + 52);
    if (i < 2) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 16px "Segoe UI", sans-serif';
      ctx.fillText('›', bx + 212, y + 41);
    }
  });
  ctx.restore();
}

export function drawStatsStrip(ctx, match) {
  // Shots and on-target counts ride under the possession strip, broadcast style.
  const x = 480, y = 92, w = 320;
  ctx.fillStyle = 'rgba(8,14,32,0.8)';
  roundRect(ctx, x, y, w, 14, 6); ctx.fill();
  ctx.font = 'bold 9.5px "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffb3b3';
  ctx.fillText(`SHOTS ${match.stats.home.shots} · ON TARGET ${match.stats.home.onTarget}`, x + 10, y + 7);
  ctx.textAlign = 'right'; ctx.fillStyle = '#a9d3ff';
  ctx.fillText(`${match.stats.away.shots} · ${match.stats.away.onTarget} ON TARGET`, x + w - 10, y + 7);
}

export function drawPlayerNameTag(ctx, match, p) {
  // The controlled player's name rides above his ring, so the carrier reads instantly.
  if (!p.name) return;
  ctx.save();
  ctx.font = 'bold 10px "Segoe UI", sans-serif';
  const w = ctx.measureText(p.name).width + 12;
  ctx.fillStyle = 'rgba(5,8,20,0.78)';
  roundRect(ctx, p.x - w / 2, p.y - 34, w, 14, 6); ctx.fill();
  ctx.fillStyle = '#ffe066';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(p.name, p.x, p.y - 27);
  ctx.restore();
}

export function drawCelebrationArms(ctx, p, kit) {
  // Arms aloft: the scorer wheels away with both hands up as the crowd erupts.
  ctx.save();
  ctx.strokeStyle = kit; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const lift = 21 + Math.sin(p.runPhase * 2) * 2.5;
  ctx.beginPath();
  ctx.moveTo(p.x - 7, p.y - 4); ctx.lineTo(p.x - 17, p.y - lift);
  ctx.moveTo(p.x + 7, p.y - 4); ctx.lineTo(p.x + 17, p.y - lift);
  ctx.stroke();
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(p.x - 17, p.y - lift - 2, 3, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(p.x + 17, p.y - lift - 2, 3, 0, 6.29); ctx.fill();
  ctx.restore();
}

export { clamp, VIEW_W };
