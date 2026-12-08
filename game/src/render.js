// Rendering: the floodlit stadium, the pitch, both teams, and the scoreboard.
import { VIEW_W, VIEW_H, PITCH, GOAL, BOX, SIXYARD, HOME, AWAY, PLAYER_R, BALL_R } from './config.js';
import { clamp, pitchX, pitchY, goalCenterY, displayClock, possessionPct, ballOwner, playerById } from './world.js';
import {
  drawTeamCrest, drawMomentumBar, drawCommentaryTicker, drawPenaltyTargets,
  drawCupBracket, drawStatsStrip, drawPlayerNameTag, drawCelebrationArms,
} from './render-hud.js';
import { pressTrigger } from './tactics.js';

// Who is pressing right now: the nearest outfield defenders to the carrier,
// as many as the tactics layer sends (one, or a pair when the trigger fires).
// The ring and tag below make the press readable even in a single still frame.
function presserIds(match) {
  if (match.phase !== 'play') return new Set();
  const owner = ballOwner(match);
  if (!owner) return new Set();
  const defending = owner.team === 'home' ? 'away' : 'home';
  const count = pressTrigger(match, defending);
  const near = match.players
    .filter((p) => p.team === defending && p.role !== 'GK')
    .map((p) => ({ id: p.id, d: Math.hypot(p.x - owner.x, p.y - owner.y) }))
    .filter((p) => p.d < 200)
    .sort((a, b) => a.d - b.d)
    .slice(0, count);
  return new Set(near.map((p) => p.id));
}

const CROWD_COLORS = ['#ffd166', '#ef476f', '#4cc9f0', '#f8f9fa', '#06d6a0', '#f78c6b', '#b8b8ff'];

function crowdDots(seed, count, x0, y0, w, h) {
  const dots = [];
  let s = seed;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < count; i++) {
    dots.push({ x: x0 + rnd() * w, y: y0 + rnd() * h, c: CROWD_COLORS[Math.floor(rnd() * CROWD_COLORS.length)], ph: rnd() * 6.28, r: 2 + rnd() * 2.2 });
  }
  return dots;
}

const crowdTop = crowdDots(777, 520, 60, 56, 1160, 34);
const crowdBottom = crowdDots(31337, 520, 60, 738, 1160, 34);

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStadium(ctx, match) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#0a1128');
  grad.addColorStop(0.5, '#101d3d');
  grad.addColorStop(1, '#0a1128');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Floodlight glow in the four corners.
  for (const [fx, fy] of [[70, 60], [1210, 60], [70, 740], [1210, 740]]) {
    const glow = ctx.createRadialGradient(fx, fy, 4, fx, fy, 190);
    glow.addColorStop(0, 'rgba(255,244,190,0.55)');
    glow.addColorStop(1, 'rgba(255,244,190,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 190, fy - 190, 380, 380);
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath(); ctx.arc(fx, fy, 7, 0, 6.29); ctx.fill();
  }

  // Stands with a crowd that bounces harder as the match heats up.
  const bounce = 1 + match.excitement * 4;
  for (const [dots, y0] of [[crowdTop, 50], [crowdBottom, 732]]) {
    ctx.fillStyle = '#16244a';
    ctx.fillRect(52, y0, 1176, 46);
    ctx.fillStyle = '#1e3060';
    ctx.fillRect(52, y0, 1176, 5);
    for (const d of dots) {
      // Each fan is a head over shoulders, bouncing harder as the match heats up.
      const bob = Math.sin(match.time * (3 + match.excitement * 6) + d.ph) * bounce;
      ctx.fillStyle = d.c;
      ctx.beginPath(); ctx.arc(d.x, d.y + bob, d.r, 0, 6.29); ctx.fill();
      ctx.fillRect(d.x - d.r, d.y + bob + d.r * 0.7, d.r * 2, d.r * 1.5);
      ctx.fillStyle = 'rgba(255,220,190,0.9)';
      ctx.beginPath(); ctx.arc(d.x, d.y + bob - d.r * 0.4, d.r * 0.55, 0, 6.29); ctx.fill();
    }
  }
  // Hanging banners and flags: each end of the ground belongs to one set of fans.
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [bx, label, bg, fg] of [[150, '★ COMETS ★', '#7d1220', '#ffd9d9'], [1130, '★ WAVES ★', '#0d3f7d', '#d9ecff']]) {
    ctx.fillStyle = bg;
    roundRect(ctx, bx - 78, 58, 156, 30, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
    roundRect(ctx, bx - 78, 58, 156, 30, 5); ctx.stroke();
    ctx.fillStyle = fg;
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.fillText(label, bx, 74);
  }
  const flagWave = 2 + match.excitement * 5;
  for (let i = 0; i < 16; i++) {
    const fx = 90 + i * 72;
    const lift = Math.sin(match.time * (2.5 + match.excitement * 4) + i * 1.7) * flagWave;
    ctx.fillStyle = i % 2 === 0 ? HOME.kit : AWAY.kit;
    ctx.beginPath();
    ctx.moveTo(fx, 96 + lift);
    ctx.lineTo(fx + 16, 100 + lift * 0.6);
    ctx.lineTo(fx, 105 + lift);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? AWAY.kit : HOME.kit;
    ctx.beginPath();
    ctx.moveTo(fx, 704 - lift);
    ctx.lineTo(fx + 16, 708 - lift * 0.6);
    ctx.lineTo(fx, 713 - lift);
    ctx.closePath(); ctx.fill();
  }

  // Ad boards between the stands and the pitch.
  ctx.fillStyle = '#0e2a5c';
  ctx.fillRect(PITCH.x - 26, PITCH.y - 18, PITCH.w + 52, 12);
  ctx.fillRect(PITCH.x - 26, PITCH.y + PITCH.h + 6, PITCH.w + 52, 12);
  ctx.fillStyle = '#9fd0ff';
  ctx.font = 'bold 9px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < 6; i++) {
    const x = PITCH.x + 90 + i * 185;
    ctx.fillText('POCKET LEAGUE · NIGHT CUP', x, PITCH.y - 8);
    ctx.fillText('POCKET LEAGUE · NIGHT CUP', x, PITCH.y + PITCH.h + 16);
  }
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3d';
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  // Grass grain and worn patches where the game is fought hardest.
  let gs = 4242;
  const grnd = () => { gs = (gs * 1664525 + 1013904223) >>> 0; return gs / 4294967296; };
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = grnd() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,60,0,0.07)';
    ctx.fillRect(x + grnd() * w, y + grnd() * h, 2.4, 1.2);
  }
  for (const [wx, wy] of [[x + w / 2, y + h / 2], [x + 100, y + h / 2], [x + w - 100, y + h / 2]]) {
    const worn = ctx.createRadialGradient(wx, wy, 4, wx, wy, 64);
    worn.addColorStop(0, 'rgba(214,196,130,0.16)');
    worn.addColorStop(1, 'rgba(214,196,130,0)');
    ctx.fillStyle = worn;
    ctx.fillRect(wx - 64, wy - 64, 128, 128);
  }
  // Corner flags, one at each quadrant.
  for (const [fx, fy] of [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]) {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 13); ctx.stroke();
    ctx.fillStyle = '#ef476f';
    ctx.beginPath();
    ctx.moveTo(fx, fy - 13); ctx.lineTo(fx + 9, fy - 10); ctx.lineTo(fx, fy - 7);
    ctx.closePath(); ctx.fill();
  }
  // Floodlit sheen.
  const sheen = ctx.createRadialGradient(x + w / 2, y + h / 2, 60, x + w / 2, y + h / 2, w * 0.62);
  sheen.addColorStop(0, 'rgba(255,255,220,0.10)');
  sheen.addColorStop(1, 'rgba(0,40,0,0.16)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 72, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 3.5, 0, 6.29); ctx.fill();

  const cy = goalCenterY();
  for (const side of [-1, 1]) {
    const gx = side === -1 ? x : x + w;
    const inward = side === -1 ? 1 : -1;
    // Penalty box and six-yard box.
    ctx.strokeRect(side === -1 ? gx : gx - BOX.w, cy - BOX.h / 2, BOX.w, BOX.h);
    ctx.strokeRect(side === -1 ? gx : gx - SIXYARD.w, cy - SIXYARD.h / 2, SIXYARD.w, SIXYARD.h);
    // Penalty spot and arc.
    const spotX = gx + inward * 100;
    ctx.beginPath(); ctx.arc(spotX, cy, 3, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, cy, 58, side === -1 ? -0.95 : Math.PI - 0.95, side === -1 ? 0.95 : Math.PI + 0.95);
    ctx.stroke();
    // Goal frame and net.
    const depth = GOAL.depth;
    ctx.fillStyle = 'rgba(240,248,255,0.20)';
    ctx.fillRect(side === -1 ? gx - depth : gx, cy - GOAL.mouth / 2, depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const nx = (side === -1 ? gx - depth : gx) + (depth / 5) * i;
      ctx.beginPath(); ctx.moveTo(nx, cy - GOAL.mouth / 2); ctx.lineTo(nx, cy + GOAL.mouth / 2); ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx, cy - GOAL.mouth / 2);
    ctx.lineTo(gx - inward * 0 + (side === -1 ? -depth : depth) * 0 + (side === -1 ? 0 : 0), cy - GOAL.mouth / 2);
    ctx.stroke();
    ctx.strokeRect(side === -1 ? gx - depth : gx, cy - GOAL.mouth / 2, depth, GOAL.mouth);
    ctx.fillStyle = '#fff';
    for (const py of [cy - GOAL.mouth / 2, cy + GOAL.mouth / 2]) {
      ctx.beginPath(); ctx.arc(gx, py, GOAL.post, 0, 6.29); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 2.5;
  }
  // Corner arcs.
  for (const [cx, cyy, a0] of [[x, y, 0], [x + w, y, Math.PI / 2], [x + w, y + h, Math.PI], [x, y + h, Math.PI * 1.5]]) {
    ctx.beginPath(); ctx.arc(cx, cyy, 12, a0, a0 + Math.PI / 2); ctx.stroke();
  }
}

function drawPlayer(ctx, match, p) {
  const team = p.team === 'home' ? HOME : AWAY;
  const kit = p.role === 'GK' ? team.gkKit : team.kit;
  const kitDark = p.role === 'GK' ? team.gkDark : team.kitDark;
  const sp = Math.hypot(p.vx, p.vy);
  const bob = sp > 20 ? Math.abs(Math.sin(p.runPhase)) * 2.2 : 0;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + PLAYER_R + 2, PLAYER_R + 2, 4.5, 0, 0, 6.29); ctx.fill();

  const isActive = p.id === match.activeId && match.phase === 'play';

  // Stamina pip under every outfield player: the legs left in the tank,
  // readable at a glance (the active player keeps his fuller arc instead).
  if (!isActive && p.role !== 'GK' && match.phase === 'play') {
    const pw = 28, px = p.x - pw / 2, py = p.y + PLAYER_R + 6;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, px, py, pw, 4.5, 2); ctx.fill();
    ctx.fillStyle = p.stamina > 0.55 ? '#7CFC98' : p.stamina > 0.3 ? '#ffd166' : '#ff6b6b';
    roundRect(ctx, px + 0.75, py + 0.75, (pw - 1.5) * clamp(p.stamina, 0, 1), 3, 1.5); ctx.fill();
  }

  // Pressing cue: an orange ring and tag on the defenders hunting the carrier.
  const pressing = presserIds(match).has(p.id);
  if (pressing) {
    ctx.strokeStyle = 'rgba(255,140,40,0.95)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R + 8, 0, 6.29); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(90,32,0,0.88)';
    roundRect(ctx, p.x - 22, p.y - PLAYER_R - 22, 44, 13, 5); ctx.fill();
    ctx.fillStyle = '#ffb066';
    ctx.font = 'bold 8.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PRESS', p.x, p.y - PLAYER_R - 15.5);
  }
  if (isActive) {
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R + 6 + Math.sin(match.time * 6) * 1.2, 0, 6.29); ctx.stroke();
    // Stamina arc on a dark backing ring, so the cost of sprinting reads at a glance.
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R + 11, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = p.stamina > 0.55 ? '#7CFC98' : p.stamina > 0.3 ? '#ffd166' : '#ff6b6b';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R + 11, -Math.PI / 2, -Math.PI / 2 + p.stamina * Math.PI * 2); ctx.stroke();
  }

  // Turf flecks kicked up by a sprinting stride.
  if (sp > 235) {
    ctx.fillStyle = 'rgba(190,240,170,0.75)';
    for (let i = 0; i < 3; i++) {
      const back = 10 + i * 7 + Math.sin(p.runPhase * 2 + i * 2.1) * 3;
      ctx.beginPath();
      ctx.arc(p.x - p.dirX * back, p.y - p.dirY * back + 5 + i * 1.5, 1.8 - i * 0.4, 0, 6.29);
      ctx.fill();
    }
  }

  // A keeper at full stretch: when a fast loose ball is close, the body leans and a gloved arm reaches for it.
  const ball = match.ball;
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const diving = p.role === 'GK' && !ball.owner && ballSpeed > 380 && Math.hypot(ball.x - p.x, ball.y - p.y) < 150 && ball.z < 40;
  if (diving) {
    const dx = ball.x - p.x, dy = ball.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    const reach = Math.min(40, d * 0.7);
    // The body stretches toward the ball behind the arm.
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.fillStyle = kit;
    ctx.beginPath(); ctx.ellipse(reach * 0.32, 0, PLAYER_R + reach * 0.3, PLAYER_R * 0.72, 0, 0, 6.29); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = kitDark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + (dx / d) * reach, p.y + (dy / d) * reach);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(p.x + (dx / d) * (reach + 4), p.y + (dy / d) * (reach + 4), 5, 0, 6.29); ctx.fill();
  }

  // Legs in stride.
  if (sp > 20) {
    ctx.strokeStyle = kitDark;
    ctx.lineWidth = 4;
    const stride = Math.sin(p.runPhase) * 6;
    const px = -p.dirY, py = p.dirX;
    ctx.beginPath();
    ctx.moveTo(p.x + px * 3, p.y + py * 3);
    ctx.lineTo(p.x + px * 3 + p.dirX * stride, p.y + py * 3 + p.dirY * stride + 4);
    ctx.moveTo(p.x - px * 3, p.y - py * 3);
    ctx.lineTo(p.x - px * 3 - p.dirX * stride, p.y - py * 3 - p.dirY * stride + 4);
    ctx.stroke();
  }

  // A little footballer, not a dot: torso in the kit, arms pumping, head up, number on his back.
  const bodyY = p.y - bob;
  const ang = Math.atan2(p.dirY, p.dirX);
  const celebrating = match.phase === 'goal' && p.id === match.lastScorerId;
  ctx.save();
  ctx.translate(p.x, bodyY);
  ctx.rotate(ang);
  // Shorts and sock stripes trailing behind the stride.
  ctx.fillStyle = team.shorts;
  ctx.beginPath(); ctx.ellipse(-PLAYER_R * 0.55, 0, PLAYER_R * 0.62, PLAYER_R * 0.78, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = team.socks;
  ctx.fillRect(-PLAYER_R - 3, -6, 5, 3.4);
  ctx.fillRect(-PLAYER_R - 3, 2.6, 5, 3.4);
  // Torso: shoulders broad to the run, kit pattern across the chest.
  ctx.fillStyle = kit;
  ctx.beginPath(); ctx.ellipse(0, 0, PLAYER_R * 0.92, PLAYER_R * 1.02, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = kitDark;
  ctx.beginPath(); ctx.ellipse(PLAYER_R * 0.34, 0, PLAYER_R * 0.5, PLAYER_R * 0.94, 0, -1.1, 1.1); ctx.fill();
  if (p.role !== 'GK' && p.team === 'home') {
    // The Comets' gold sash.
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-6, -PLAYER_R * 0.85); ctx.lineTo(7, PLAYER_R * 0.85); ctx.stroke();
  } else if (p.role !== 'GK') {
    // The Waves' white crest band.
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(2, -PLAYER_R * 0.9);
    ctx.quadraticCurveTo(9, 0, 2, PLAYER_R * 0.9);
    ctx.stroke();
  }
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(0, 0, PLAYER_R * 0.92, PLAYER_R * 1.02, 0, 0, 6.29); ctx.stroke();
  // Arms swing against the stride — or fly up in celebration.
  if (!celebrating) {
    const swing = sp > 20 ? Math.sin(p.runPhase) * 5 : 0;
    ctx.strokeStyle = kitDark; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -PLAYER_R * 0.8); ctx.lineTo(-3 + swing * 0.4, -PLAYER_R - 3);
    ctx.moveTo(2, PLAYER_R * 0.8); ctx.lineTo(-3 - swing * 0.4, PLAYER_R + 3);
    ctx.stroke();
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(-3 + swing * 0.4, -PLAYER_R - 4, 2.4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(-3 - swing * 0.4, PLAYER_R + 4, 2.4, 0, 6.29); ctx.fill();
  }
  // Shirt number on the back.
  ctx.fillStyle = 'rgba(255,255,255,0.97)';
  ctx.font = 'bold 10.5px "Segoe UI", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.index + 1), -4, 0);
  ctx.restore();
  if (celebrating) drawCelebrationArms(ctx, { ...p, y: bodyY }, kit);
  // Head, hair swept by the run.
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(p.x + p.dirX * 3, bodyY + p.dirY * 3, 5.6, 0, 6.29); ctx.fill();
  ctx.fillStyle = p.hair;
  ctx.beginPath(); ctx.arc(p.x + p.dirX * 1.6, bodyY + p.dirY * 1.6 - 1.4, 4.4, Math.PI * 0.9, Math.PI * 2.05); ctx.fill();
  if (isActive) drawPlayerNameTag(ctx, match, p);

  if (p.slideT > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R + 4, 0, 6.29); ctx.stroke();
  }
}

function drawBall(ctx, match) {
  const b = match.ball;
  // Motion trail: fading echoes along the flight, lifted with the ball, so pace and rise read in a still.
  if (b.trail && b.trail.length > 1) {
    for (let i = 0; i < b.trail.length; i++) {
      const t = b.trail[i];
      const f = (i + 1) / b.trail.length;
      const tl = clamp(t.z / 60, 0, 1);
      ctx.fillStyle = `rgba(255,255,255,${0.10 + f * 0.26})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y - t.z * 0.35, BALL_R * (0.45 + f * 0.5) * (1 + tl * 0.4), 0, 6.29);
      ctx.fill();
    }
  }
  const lift = clamp(b.z / 60, 0, 1);
  ctx.fillStyle = `rgba(0,0,0,${0.32 - lift * 0.14})`;
  // The shadow stretches and drifts as the ball rises, so height reads in a still.
  ctx.beginPath(); ctx.ellipse(b.x + lift * 10, b.y + 5 + lift * 5, (BALL_R + 1) * (1 + lift * 0.4), 3.2 + lift * 1.2, 0, 0, 6.29); ctx.fill();
  const r = BALL_R * (1 + lift * 0.55);
  const by = b.y - b.z * 0.35;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, by, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#3a3f4a';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(b.x, by, r, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#22242c';
  for (let i = 0; i < 5; i++) {
    const a = b.spin + (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * r * 0.58, by + Math.sin(a) * r * 0.58, r * 0.22, 0, 6.29);
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(b.x, by, r * 0.26, 0, 6.29); ctx.fill();
  // Floodlight glint, so the ball pops off the grass at speed.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(b.x - r * 0.34, by - r * 0.38, r * 0.18, 0, 6.29); ctx.fill();
}

function drawScoreboard(ctx, match) {
  const x = 330, y = 8, w = 620, h = 42;
  ctx.fillStyle = 'rgba(8,14,32,0.92)';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#3a5a9e'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();

  ctx.textBaseline = 'middle';
  drawTeamCrest(ctx, 'home', x + 14, y + 9, 22);
  drawTeamCrest(ctx, 'away', x + w - 36, y + 9, 22);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(HOME.name, x + 44, y + 21);
  ctx.textAlign = 'right';
  ctx.fillText(AWAY.name, x + w - 44, y + 21);
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px "Segoe UI", sans-serif';
  ctx.fillText(`${match.score.home} – ${match.score.away}`, x + w / 2 - 46, y + 21);
  ctx.font = 'bold 17px "Segoe UI", monospace';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(displayClock(match), x + w / 2 + 52, y + 21);
  ctx.font = '10px "Segoe UI", sans-serif';
  ctx.fillStyle = '#9fd0ff';
  const halfLabel = match.goldenGoal ? 'GOLDEN GOAL' : match.half === 1 ? '1ST HALF' : '2ND HALF';
  ctx.fillText(halfLabel, x + w / 2 + 52, y + 36);
  ctx.fillText('NIGHT CUP', x + w / 2 - 46, y + 36);

  // Possession strip under the board.
  const pct = possessionPct(match);
  ctx.fillStyle = 'rgba(8,14,32,0.85)';
  roundRect(ctx, x + 150, y + h + 4, 320, 12, 6); ctx.fill();
  ctx.fillStyle = HOME.kit;
  roundRect(ctx, x + 150, y + h + 4, 320 * (pct / 100), 12, 6); ctx.fill();
  ctx.fillStyle = AWAY.kit;
  roundRect(ctx, x + 150 + 320 * (pct / 100), y + h + 4, 320 * (1 - pct / 100), 12, 6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 9px "Segoe UI", sans-serif';
  ctx.fillText(`${pct}%  POSSESSION  ${100 - pct}%`, x + 310, y + h + 10);
  drawStatsStrip(ctx, match);
  drawMomentumBar(ctx, match);
}

function drawBanner(ctx, match) {
  if (!match.banner || match.bannerT <= 0) return;
  const alpha = clamp(Math.min(match.bannerT, 1), 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  const isGoal = match.banner.title === 'GOAL!';
  ctx.fillStyle = isGoal ? 'rgba(120,10,20,0.88)' : 'rgba(8,14,32,0.88)';
  roundRect(ctx, 390, 300, 500, 110, 16); ctx.fill();
  ctx.strokeStyle = isGoal ? '#ffd166' : '#3a5a9e'; ctx.lineWidth = 3;
  roundRect(ctx, 390, 300, 500, 110, 16); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = isGoal ? '#ffd166' : '#fff';
  ctx.font = 'bold 54px "Segoe UI", sans-serif';
  ctx.fillText(match.banner.title, 640, 342);
  ctx.fillStyle = '#dbe9ff';
  ctx.font = 'bold 19px "Segoe UI", sans-serif';
  ctx.fillText(match.banner.sub, 640, 384);
  ctx.restore();
}

function drawChargeAndAim(ctx, match, ui) {
  const owner = ballOwner(match);
  if (!owner || owner.id !== match.activeId || match.phase !== 'play') return;
  // The lanes the carrier is shaping: the pass on, and the space a through ball finds.
  const hint = match.hint;
  if (hint && hint.target) {
    ctx.save();
    ctx.strokeStyle = 'rgba(124,252,152,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(owner.x, owner.y);
    ctx.lineTo(hint.target.x, hint.target.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,209,102,0.75)';
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(hint.target.x, hint.target.y);
    ctx.lineTo(hint.through.x, hint.through.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const pulse = 8 + Math.sin(match.time * 5) * 1.6;
    ctx.strokeStyle = 'rgba(255,209,102,0.95)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hint.through.x, hint.through.y, pulse, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(255,209,102,0.95)';
    ctx.beginPath(); ctx.arc(hint.through.x, hint.through.y, 2.2, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  // Aim line toward the mouse.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,224,102,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(owner.x, owner.y);
  ctx.lineTo(ui.aimX, ui.aimY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,224,102,0.9)';
  ctx.beginPath(); ctx.arc(ui.aimX, ui.aimY, 7, 0, 6.29); ctx.stroke();
  ctx.restore();
  if (match.charging) {
    const w = 90, x = owner.x - w / 2, y = owner.y - 54;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x, y, w, 9, 4); ctx.fill();
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#7CFC98'); grad.addColorStop(0.6, '#ffd166'); grad.addColorStop(1, '#ff6b6b');
    ctx.fillStyle = grad;
    roundRect(ctx, x + 1, y + 1, (w - 2) * clamp(match.charge, 0, 1), 7, 3); ctx.fill();
  }
}

function drawConfetti(ctx, match) {
  for (const c of match.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = clamp(1 - c.t / c.life, 0, 1);
    ctx.fillStyle = c.color;
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}

function drawHelp(ctx, match, ui) {
  ctx.fillStyle = 'rgba(8,14,32,0.88)';
  roundRect(ctx, 90, 776, 1100, 20, 8); ctx.fill();
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const owner = ballOwner(match);
  const text = owner && owner.team === 'home'
    ? 'WASD move · mouse aims · SPACE / click pass · L through ball · hold J / right-click shoot · SHIFT sprint · C switch · P pause · M mute'
    : 'WASD move · SPACE standing tackle · J slide tackle (careful: fouls) · C switch to nearest · SHIFT sprint · P pause · M mute';
  ctx.fillText(text, 640, 786);
  if (ui.muted) {
    ctx.fillStyle = '#ff9f9f';
    ctx.textAlign = 'right';
    ctx.fillText('MUTED', 1252, 786);
  }
}

export function drawMatch(ctx, match, ui) {
  drawStadium(ctx, match);
  drawPitch(ctx);
  drawChargeAndAim(ctx, match, ui);
  const sorted = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, match, p);
  drawBall(ctx, match);
  drawConfetti(ctx, match);
  drawPenaltyTargets(ctx, match, ui.aimX, ui.aimY);
  drawScoreboard(ctx, match);
  drawBanner(ctx, match);
  drawCommentaryTicker(ctx, match);
  drawHelp(ctx, match, ui);
  if (ui.paused) {
    ctx.fillStyle = 'rgba(5,8,20,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px "Segoe UI", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', 640, 380);
    ctx.font = '18px "Segoe UI", sans-serif';
    ctx.fillText('Press P to resume · R to restart the match', 640, 424);
  }
}

export function drawTitle(ctx, match, ui) {
  drawStadium(ctx, match);
  drawPitch(ctx);
  const sorted = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, match, p);
  drawBall(ctx, match);
  ctx.fillStyle = 'rgba(5,8,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px "Segoe UI", sans-serif';
  ctx.fillText('POCKET LEAGUE PRESENTS', 640, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 74px "Segoe UI", sans-serif';
  ctx.fillText('NIGHT CUP', 640, 205);
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('7-a-side soccer under the floodlights · pass, press, shoot, last the match', 640, 252);

  ctx.font = 'bold 17px "Segoe UI", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${HOME.name}  vs  ${AWAY.name}`, 640, 300);

  // Difficulty and match-length pickers.
  const diffs = ['amateur', 'pro', 'legend'];
  diffs.forEach((d, i) => {
    const x = 440 + i * 140, y = 350;
    const active = ui.difficulty === d;
    ctx.fillStyle = active ? '#ffd166' : 'rgba(20,34,66,0.9)';
    roundRect(ctx, x, y, 124, 38, 9); ctx.fill();
    ctx.fillStyle = active ? '#231a04' : '#cfe3ff';
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.fillText(d.toUpperCase(), x + 62, y + 19);
    ui.buttons.push({ id: `diff-${d}`, x, y, w: 124, h: 38 });
  });
  ui.lengths.forEach((len, i) => {
    const x = 440 + i * 140, y = 402;
    const active = ui.lengthIndex === i;
    ctx.fillStyle = active ? '#7CFC98' : 'rgba(20,34,66,0.9)';
    roundRect(ctx, x, y, 124, 38, 9); ctx.fill();
    ctx.fillStyle = active ? '#0b2a12' : '#cfe3ff';
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.fillText(len.label, x + 62, y + 19);
    ui.buttons.push({ id: `len-${i}`, x, y, w: 124, h: 38 });
  });

  ctx.fillStyle = '#e23b3b';
  roundRect(ctx, 520, 472, 240, 56, 12); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px "Segoe UI", sans-serif';
  ctx.fillText('KICK OFF', 640, 500);
  ui.buttons.push({ id: 'start', x: 520, y: 472, w: 240, h: 56 });

  ctx.fillStyle = '#cfe3ff';
  ctx.font = '15px "Segoe UI", sans-serif';
  ctx.fillText('Move WASD / arrows · aim with the mouse · Space pass · hold J to shoot · Shift sprint · C switch · Space tackle', 640, 580);
  ctx.fillText('Two halves, real restarts, and a golden goal if it is level. Your stamina is the green ring around your player.', 640, 606);
  ctx.font = '13px "Segoe UI", sans-serif';
  ctx.fillStyle = '#8fb4e8';
  ctx.fillText('Win three rounds to lift the cup — quarter-final, semi-final, final. Lose and the run ends.', 640, 636);
  drawCupBracket(ctx, ui, 640, 652);
}

export function drawFullTime(ctx, match, ui) {
  drawMatch(ctx, match, ui);
  ctx.fillStyle = 'rgba(5,8,20,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const homeWon = match.score.home > match.score.away;
  // The cup itself, drawn in gold above the scoreline.
  ctx.strokeStyle = '#ffd166'; ctx.fillStyle = '#ffd166'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(640, 124, 24, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(616, 108); ctx.lineTo(664, 108); ctx.lineTo(658, 134); ctx.lineTo(622, 134); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(612, 116, 9, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(668, 116, 9, Math.PI * 1.5, Math.PI * 0.5); ctx.stroke();
  ctx.fillRect(636, 134, 8, 12);
  ctx.fillRect(622, 146, 36, 5);
  ctx.font = 'bold 30px "Segoe UI", sans-serif';
  const champion = homeWon && (ui.cupRound ?? 0) >= 2;
  ctx.fillText(champion ? 'CHAMPIONS OF THE NIGHT CUP!' : homeWon ? 'THROUGH TO THE NEXT ROUND!' : 'THE WAVES TAKE THE CUP', 640, 186);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 84px "Segoe UI", sans-serif';
  ctx.fillText(`${match.score.home} – ${match.score.away}`, 640, 266);
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText(`${HOME.name}  ·  ${AWAY.name}`, 640, 324);

  const rows = [
    ['Shots', match.stats.home.shots, match.stats.away.shots],
    ['On target', match.stats.home.onTarget, match.stats.away.onTarget],
    ['Passes', match.stats.home.passes, match.stats.away.passes],
    ['Possession', `${possessionPct(match)}%`, `${100 - possessionPct(match)}%`],
  ];
  ctx.font = 'bold 19px "Segoe UI", sans-serif';
  rows.forEach(([label, h, a], i) => {
    const y = 392 + i * 42;
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffb3b3'; ctx.fillText(String(h), 560, y);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(label, 640, y);
    ctx.textAlign = 'left'; ctx.fillStyle = '#a9d3ff'; ctx.fillText(String(a), 720, y);
  });

  drawCupBracket(ctx, ui, 640, 540);

  ctx.fillStyle = '#e23b3b';
  roundRect(ctx, 500, 626, 280, 54, 12); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(champion || !homeWon ? 'PLAY AGAIN' : 'NEXT ROUND', 640, 653);
  ui.buttons.push({ id: 'start', x: 500, y: 626, w: 280, h: 54 });
}
