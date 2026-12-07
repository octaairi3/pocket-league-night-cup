// The match world: players, the ball, physics, and the laws that restart play.
import {
  PITCH, GOAL, BOX, FORMATION, HOME, AWAY, DIFFICULTY,
  PLAYER_R, BALL_R, BASE_SPEED, SPRINT_MULT, DRIBBLE_MULT,
  BALL_FRICTION, PASS_SPEED, SHOT_SPEED_MIN, SHOT_SPEED_MAX,
  HOME_NAMES, AWAY_NAMES,
} from './config.js';
import { makeRng } from './random.js';
import { foulIsPenalty, penaltySpotFor, penaltyAimPoints, cornerRoutine, freeKickWall, keeperDiveTarget } from './setpieces.js';

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const pitchX = (fx) => PITCH.x + fx * PITCH.w;
export const pitchY = (fy) => PITCH.y + fy * PITCH.h;
export const goalCenterY = () => PITCH.y + PITCH.h / 2;

export function goalMouth(team) {
  // The goal a team defends: home defends the left goal in the first half.
  const left = team === 'home';
  return { x: left ? PITCH.x : PITCH.x + PITCH.w, y: goalCenterY(), side: left ? -1 : 1 };
}

function makePlayer(team, spec, i, rng) {
  return {
    id: `${team}-${i}`, team, role: spec.role, index: i,
    name: (team === 'home' ? HOME_NAMES : AWAY_NAMES)[i],
    x: 0, y: 0, vx: 0, vy: 0, dirX: team === 'home' ? 1 : -1, dirY: 0,
    pace: spec.pace * rng.range(0.96, 1.04),
    stamina: 1, tackleCd: 0, slideT: 0, stunT: 0, kickCd: 0,
    anchorFx: spec.fx, anchorFy: spec.fy,
    skin: rng.pick(['#f2c79b', '#e0a878', '#c07f4e', '#8a5a33', '#5f3d22']),
    hair: rng.pick(['#1c1c22', '#3a2a18', '#6b4a26', '#b9b9c4', '#8c2f1b']),
    runPhase: rng.range(0, Math.PI * 2),
    targetX: 0, targetY: 0, thinkT: rng.range(0, 0.2),
  };
}

export function createMatch(opts = {}) {
  const rng = makeRng(opts.seed ?? 20261207);
  const difficulty = DIFFICULTY[opts.difficulty ?? 'pro'];
  const halfSeconds = opts.halfSeconds ?? 90;
  const players = [];
  for (const team of ['home', 'away']) {
    FORMATION.forEach((spec, i) => players.push(makePlayer(team, spec, i, rng)));
  }
  const match = {
    rng, difficulty, halfSeconds,
    players,
    ball: { x: pitchX(0.5), y: pitchY(0.5), vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: null, spin: 0, trail: [] },
    phase: 'kickoff', phaseT: 1.2,
    half: 1, clock: 0, goldenGoal: false,
    score: { home: 0, away: 0 },
    stats: {
      home: { shots: 0, onTarget: 0, passes: 0, possession: 0 },
      away: { shots: 0, onTarget: 0, passes: 0, possession: 0 },
    },
    activeId: 'home-4',
    charge: 0, charging: false,
    banner: null, bannerT: 0,
    restart: null,
    penalty: null,
    lastKickerId: null, lastScorerId: null,
    ticker: null,
    cupRound: opts.cupRound ?? 0,
    confetti: [],
    excitement: 0,
    kickoffTeam: 'home',
    events: [],
    time: 0,
  };
  resetKickoff(match, 'home');
  return match;
}

export function attackDir(match, team) {
  // Home attacks right in the first half; the teams swap ends at half time.
  const homeRight = match.half === 1;
  if (team === 'home') return homeRight ? 1 : -1;
  return homeRight ? -1 : 1;
}

export function anchorPoint(match, p) {
  const dir = attackDir(match, p.team);
  const fx = dir === 1 ? p.anchorFx : 1 - p.anchorFx;
  // The whole shape slides toward the ball and squeezes toward its height.
  const ballFx = clamp((match.ball.x - PITCH.x) / PITCH.w, 0, 1);
  const shift = (ballFx - 0.5) * (p.role === 'GK' ? 0.05 : 0.30);
  const ballFy = clamp((match.ball.y - PITCH.y) / PITCH.h, 0, 1);
  const squeeze = (ballFy - p.anchorFy) * (p.role === 'GK' ? 0.10 : 0.22);
  return { x: pitchX(clamp(fx + shift, 0.02, 0.98)), y: pitchY(clamp(p.anchorFy + squeeze, 0.05, 0.95)) };
}

export function resetKickoff(match, teamWithBall) {
  for (const p of match.players) {
    const a = anchorPoint(match, p);
    p.x = a.x; p.y = a.y; p.vx = 0; p.vy = 0; p.slideT = 0; p.stunT = 0;
    p.dirX = attackDir(match, p.team); p.dirY = 0;
    p.targetX = a.x; p.targetY = a.y;
  }
  const fw = match.players.find((p) => p.team === teamWithBall && p.role === 'FW');
  fw.x = pitchX(0.5) - attackDir(match, teamWithBall) * 14;
  fw.y = pitchY(0.5);
  match.ball.x = pitchX(0.5); match.ball.y = pitchY(0.5);
  match.ball.vx = 0; match.ball.vy = 0; match.ball.z = 0; match.ball.vz = 0;
  match.ball.owner = fw.id; match.ball.lastTouch = teamWithBall;
  match.phase = 'kickoff'; match.phaseT = 1.1;
  match.restart = null;
  if (teamWithBall === 'home') match.activeId = fw.id;
}

export function playerById(match, id) { return match.players.find((p) => p.id === id); }
export function ballOwner(match) { return match.ball.owner ? playerById(match, match.ball.owner) : null; }
export function teammates(match, p) { return match.players.filter((q) => q.team === p.team && q.id !== p.id); }
export function opponents(match, p) { return match.players.filter((q) => q.team !== p.team); }

export function kickBall(match, from, tx, ty, speed, lift = 0) {
  const b = match.ball;
  const dx = tx - b.x, dy = ty - b.y;
  const d = Math.hypot(dx, dy) || 1;
  b.vx = (dx / d) * speed; b.vy = (dy / d) * speed;
  b.vz = lift; b.z = Math.max(b.z, lift > 0 ? 2 : 0);
  b.trail = [{ x: b.x, y: b.y, z: b.z }];
  b.owner = null; b.lastTouch = from.team;
  match.lastKickerId = from.id;
  from.kickCd = 0.25;
  match.events.push({ type: 'kick', power: speed / SHOT_SPEED_MAX });
}

export function passBall(match, from, target, through = false) {
  const b = match.ball;
  let tx = target.x, ty = target.y;
  if (through) {
    const dir = attackDir(match, from.team);
    tx = clamp(target.x + dir * 90, PITCH.x + 20, PITCH.x + PITCH.w - 20);
    ty = clamp(target.y + (target.y - b.y) * 0.4, PITCH.y + 20, PITCH.y + PITCH.h - 20);
  } else {
    // Lead a moving team-mate so the pass arrives where they will be.
    const d = dist(b, target);
    const t = d / PASS_SPEED;
    tx = target.x + target.vx * t * 0.85;
    ty = target.y + target.vy * t * 0.85;
  }
  const d = Math.hypot(tx - b.x, ty - b.y);
  const speed = clamp(PASS_SPEED * (0.75 + d / 700), 300, 620);
  kickBall(match, from, tx, ty, speed, d > 330 ? 120 : 0);
  match.stats[from.team].passes += 1;
}

export function shootBall(match, from, tx, ty, power) {
  const speed = SHOT_SPEED_MIN + (SHOT_SPEED_MAX - SHOT_SPEED_MIN) * clamp(power, 0, 1);
  const d = Math.hypot(tx - match.ball.x, ty - match.ball.y);
  const lift = clamp(power * 260 - d * 0.08, 0, 300);
  kickBall(match, from, tx, ty, speed, lift);
  match.stats[from.team].shots += 1;
  match.excitement = Math.min(1, match.excitement + 0.35);
}

function giveBall(match, p) {
  match.ball.owner = p.id;
  match.ball.vx = 0; match.ball.vy = 0; match.ball.z = 0; match.ball.vz = 0;
  match.ball.trail = [];
  match.ball.lastTouch = p.team;
  if (p.team === 'home') match.activeId = p.id;
}

function setBanner(match, title, sub, seconds = 2.4) {
  match.banner = { title, sub };
  match.bannerT = seconds;
}

function onGoal(match, scoringTeam) {
  match.score[scoringTeam] += 1;
  match.stats[scoringTeam].onTarget += 1;
  const scorer = playerById(match, match.lastKickerId);
  match.lastScorerId = scorer && scorer.team === scoringTeam ? scorer.id : null;
  const scorerName = scorer && scorer.team === scoringTeam ? `${scorer.name} scores! ` : '';
  match.phase = 'goal'; match.phaseT = 2.6;
  match.excitement = 1;
  setBanner(match, 'GOAL!', `${scorerName}${scoringTeam === 'home' ? HOME.name : AWAY.name}  ${match.score.home} – ${match.score.away}`, 2.6);
  match.events.push({ type: 'goal', team: scoringTeam });
  const gx = match.ball.x, gy = match.ball.y;
  for (let i = 0; i < 90; i++) {
    match.confetti.push({
      x: gx + match.rng.range(-30, 30), y: gy + match.rng.range(-10, 10),
      vx: match.rng.range(-140, 140), vy: match.rng.range(-260, -60),
      t: 0, life: match.rng.range(1.2, 2.4),
      color: match.rng.pick(['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#ffffff']),
      rot: match.rng.range(0, 6.28),
    });
  }
  if (match.goldenGoal) {
    match.phase = 'fulltime'; match.phaseT = 0;
    setBanner(match, 'FULL TIME', `${match.score.home} – ${match.score.away} · golden goal decides it`, 99);
    match.events.push({ type: 'fulltime' });
  }
}

function startRestart(match, kind, team, x, y) {
  match.phase = 'restart'; match.phaseT = 0.9;
  match.restart = { kind, team, x, y };
  match.ball.x = x; match.ball.y = y;
  match.ball.vx = 0; match.ball.vy = 0; match.ball.z = 0; match.ball.vz = 0;
  match.ball.owner = null;
  match.events.push({ type: 'whistle', short: true });
  const label = { throwin: 'THROW-IN', corner: 'CORNER', goalkick: 'GOAL KICK', freekick: 'FREE KICK' }[kind];
  setBanner(match, label, team === 'home' ? HOME.name : AWAY.name, 1.1);
}

export function startPenalty(match, attackingTeam) {
  // The spot kick: taker on the spot, keeper on his line, everyone else out of the box.
  const defending = attackingTeam === 'home' ? 'away' : 'home';
  const spot = penaltySpotFor(defending, (t) => attackDir(match, t));
  const dir = attackDir(match, attackingTeam);
  const goalX = dir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const taker = match.players.find((p) => p.team === attackingTeam && p.role === 'FW')
    ?? match.players.find((p) => p.team === attackingTeam && p.role !== 'GK');
  const keeper = match.players.find((p) => p.team === defending && p.role === 'GK');
  taker.x = spot.x - dir * 26; taker.y = spot.y;
  taker.dirX = dir; taker.dirY = 0; taker.vx = 0; taker.vy = 0;
  keeper.x = goalX + (dir === 1 ? -6 : 6); keeper.y = goalCenterY();
  keeper.dirX = -dir; keeper.dirY = 0; keeper.vx = 0; keeper.vy = 0;
  for (const p of match.players) {
    if (p.id === taker.id || p.id === keeper.id) continue;
    const a = anchorPoint(match, p);
    p.x = a.x; p.y = a.y; p.vx = 0; p.vy = 0;
    // Clear the box so the kick is one against one.
    if (foulIsPenalty(p.x, p.y, defending, (t) => attackDir(match, t))) {
      p.x = spot.x - dir * (BOX.w - 70);
    }
  }
  match.ball.x = spot.x; match.ball.y = spot.y;
  match.ball.vx = 0; match.ball.vy = 0; match.ball.z = 0; match.ball.vz = 0;
  match.ball.owner = null; match.ball.trail = [];
  match.penalty = {
    team: attackingTeam, takerId: taker.id, keeperId: keeper.id,
    spot, goalX, t: 0, taken: false, kickAt: attackingTeam === 'home' ? 6 : 1.6,
    aim: null,
  };
  match.phase = 'penalty'; match.phaseT = 99;
  match.restart = null;
  if (attackingTeam === 'home') match.activeId = taker.id;
  setBanner(match, 'PENALTY!', `${attackingTeam === 'home' ? HOME.name : AWAY.name} · ${taker.name} steps up`, 1.6);
  match.events.push({ type: 'penalty', team: attackingTeam });
  match.events.push({ type: 'whistle', short: true });
  match.excitement = 1;
}

export function takePenaltyKick(match, aimX, aimY) {
  const pen = match.penalty;
  if (!pen || pen.taken) return;
  const taker = playerById(match, pen.takerId);
  const keeper = playerById(match, pen.keeperId);
  pen.taken = true;
  pen.aim = { x: aimX, y: aimY };
  // The keeper commits: reading the kick is likelier for the sharper keeper.
  const readChance = keeper.team === 'away' ? match.difficulty.gk * 0.55 : 0.42;
  const dive = keeperDiveTarget(pen.spot, pen.aim, match.rng.chance(readChance), match.rng);
  keeper.vx = 0;
  keeper.vy = dive.side * 420;
  keeper.slideT = 0.4;
  keeper.y += dive.side * 16;
  keeper.targetX = keeper.x; keeper.targetY = dive.y;
  match.ball.x = pen.spot.x; match.ball.y = pen.spot.y;
  kickBall(match, taker, aimX, aimY, 860, Math.abs(aimY - goalCenterY()) > 52 ? 90 : 30);
  match.stats[pen.team].shots += 1;
  match.phase = 'play';
  match.penalty = null;
}

function stepPenalty(match, dt) {
  const pen = match.penalty;
  if (!pen) { match.phase = 'play'; return; }
  pen.t += dt;
  const taker = playerById(match, pen.takerId);
  const keeper = playerById(match, pen.keeperId);
  // The keeper bounces on his line; the taker waits for the whistle or the player's pick.
  keeper.y = goalCenterY() + Math.sin(match.time * 7) * 5;
  taker.dirX = attackDir(match, pen.team); taker.dirY = 0;
  if (pen.team === 'away' && pen.t >= pen.kickAt) {
    const corners = penaltyAimPoints('away', (t) => attackDir(match, t));
    const pick = corners[match.rng.int(0, corners.length - 1)];
    const err = match.difficulty.shotErr * 46;
    takePenaltyKick(match, pick.x, pick.y + match.rng.range(-err, err));
  } else if (pen.team === 'home' && pen.t >= pen.kickAt) {
    // No pick in time: the taker goes low to his strong side.
    takePenaltyKick(match, pen.goalX, goalCenterY() + 58);
  }
}

function takeRestart(match) {
  const r = match.restart;
  if (!r) return;
  const takers = match.players.filter((p) => p.team === r.team && p.role !== 'GK');
  takers.sort((a, b) => dist(a, r) - dist(b, r));
  const taker = takers[0];
  taker.x = r.x; taker.y = r.y;
  giveBall(match, taker);
  if (r.kind === 'corner') {
    // The routine: near-post flick, far-post arrival, spot runner, edge of the box.
    const routine = cornerRoutine(r.team, (t) => attackDir(match, t), r.y);
    const mates = teammates(match, taker).filter((p) => p.role !== 'GK');
    const runs = [routine.farPost, routine.nearPost, routine.spot, routine.edge];
    mates.slice(0, runs.length).forEach((mate, i) => { mate.x = runs[i].x; mate.y = runs[i].y; });
    const target = mates[0];
    passBall(match, taker, target, false);
  } else if (r.kind === 'freekick') {
    // Defenders build the wall on the ball-to-goal line before the kick is taken.
    const defending = r.team === 'home' ? 'away' : 'home';
    const goal = { x: attackDir(match, r.team) === 1 ? PITCH.x + PITCH.w : PITCH.x, y: goalCenterY() };
    const wall = freeKickWall(r.x, r.y, goal.x, goal.y, 3);
    const defenders = match.players.filter((p) => p.team === defending && p.role === 'DF');
    defenders.slice(0, wall.length).forEach((d, i) => { d.x = wall[i].x; d.y = wall[i].y; });
  } else if (r.kind === 'goalkick') {
    const gk = match.players.find((p) => p.team === r.team && p.role === 'GK');
    gk.x = r.x; gk.y = r.y;
    giveBall(match, gk);
    const wide = teammates(match, gk).filter((p) => p.role === 'MF');
    passBall(match, gk, wide[match.rng.int(0, wide.length - 1)], false);
  }
  match.restart = null;
  match.phase = 'play';
}

function awardFoul(match, owner, tackler) {
  // A foul in the box is a penalty; anywhere else, a free kick where it happened.
  owner.stunT = 0.7;
  match.events.push({ type: 'foul' });
  if (foulIsPenalty(owner.x, owner.y, tackler.team, (t) => attackDir(match, t))) {
    startPenalty(match, owner.team);
  } else {
    startRestart(match, 'freekick', owner.team, owner.x, owner.y);
  }
}

export function tackle(match, p, slide) {
  if (p.tackleCd > 0 || p.stunT > 0) return;
  const owner = ballOwner(match);
  p.tackleCd = slide ? 0.85 : 0.45;
  if (slide) {
    p.slideT = 0.34;
    p.vx = p.dirX * 330; p.vy = p.dirY * 330;
  }
  if (!owner || owner.team === p.team) return;
  const reach = slide ? 34 : 24;
  const d = dist(p, owner);
  if (d <= reach) {
    const stealChance = slide ? 0.78 : 0.62;
    if (match.rng.chance(stealChance)) {
      giveBall(match, p);
      match.events.push({ type: 'tackle' });
      match.excitement = Math.min(1, match.excitement + 0.12);
    } else if (slide && match.rng.chance(0.45)) {
      awardFoul(match, owner, p);
    } else {
      owner.stunT = Math.max(owner.stunT, 0.18);
    }
  } else if (slide && d <= reach + 16 && match.rng.chance(0.3)) {
    awardFoul(match, owner, p);
  }
}

function movePlayer(match, p, dt) {
  if (p.stunT > 0) { p.stunT -= dt; p.vx *= 0.8; p.vy *= 0.8; }
  const speedCap = BASE_SPEED * p.pace * (0.72 + 0.28 * p.stamina);
  const sp = Math.hypot(p.vx, p.vy);
  const cap = p.slideT > 0 ? 360 : speedCap * (p.sprinting ? SPRINT_MULT : 1) * (match.ball.owner === p.id ? DRIBBLE_MULT : 1);
  if (sp > cap && p.slideT <= 0) { p.vx = (p.vx / sp) * cap; p.vy = (p.vy / sp) * cap; }
  p.x = clamp(p.x + p.vx * dt, PITCH.x - 14, PITCH.x + PITCH.w + 14);
  p.y = clamp(p.y + p.vy * dt, PITCH.y - 14, PITCH.y + PITCH.h + 14);
  if (sp > 12) {
    p.dirX = p.vx / sp; p.dirY = p.vy / sp;
    p.runPhase += dt * (4 + sp * 0.045);
  }
  if (p.sprinting && sp > speedCap * 0.8) p.stamina = clamp(p.stamina - dt * 0.16, 0, 1);
  else p.stamina = clamp(p.stamina + dt * 0.045, 0, 1);
  p.tackleCd = Math.max(0, p.tackleCd - dt);
  p.kickCd = Math.max(0, p.kickCd - dt);
  p.slideT = Math.max(0, p.slideT - dt);
  p.sprinting = false;
}

function separatePlayers(match) {
  const ps = match.players;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i], b = ps[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = ((min - d) / d) * 0.5;
        a.x -= dx * push; a.y -= dy * push;
        b.x += dx * push; b.y += dy * push;
      }
    }
  }
}

function updateBall(match, dt) {
  const b = match.ball;
  const owner = ballOwner(match);
  if (owner) {
    const sp = Math.hypot(owner.vx, owner.vy);
    const ahead = sp > 20 ? 15 : 12;
    b.x = owner.x + owner.dirX * ahead;
    b.y = owner.y + owner.dirY * ahead;
    b.z = 0; b.vz = 0;
    match.stats[owner.team].possession += dt;
    return;
  }
  const drag = Math.exp(-BALL_FRICTION * dt * 1.35);
  b.vx *= drag; b.vy *= drag;
  if (b.z > 0 || b.vz > 0) {
    b.vz -= 620 * dt;
    b.z += b.vz * dt;
    if (b.z <= 0) { b.z = 0; b.vz = 0; b.vx *= 0.82; b.vy *= 0.82; }
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.spin += Math.hypot(b.vx, b.vy) * dt * 0.04;
  // A short motion trail so a struck ball reads at speed (and rising, by its z).
  if (Math.hypot(b.vx, b.vy) > 160) {
    b.trail.push({ x: b.x, y: b.y, z: b.z });
    if (b.trail.length > 16) b.trail.shift();
  } else if (b.trail.length > 0) {
    b.trail.shift();
  }

  // Goal posts bounce the ball back into play.
  const cy = goalCenterY();
  for (const side of [-1, 1]) {
    const gx = side === -1 ? PITCH.x : PITCH.x + PITCH.w;
    for (const py of [cy - GOAL.mouth / 2, cy + GOAL.mouth / 2]) {
      const d = Math.hypot(b.x - gx, b.y - py);
      if (d < BALL_R + GOAL.post && b.z < 26) {
        b.vx = -b.vx * 0.72;
        b.x = gx + (b.x < gx ? -1 : 1) * (BALL_R + GOAL.post);
        match.events.push({ type: 'post' });
        match.excitement = 1;
      }
    }
  }

  // Pickups, interceptions and goalkeeper saves.
  const speed = Math.hypot(b.vx, b.vy);
  for (const p of match.players) {
    if (p.kickCd > 0 || p.stunT > 0) continue;
    const d = dist(p, b);
    if (p.role === 'GK') {
      const reach = 30;
      if (d < reach && b.z < 34) {
        const saveChance = clamp(0.94 - speed / 2400 - Math.max(0, d - 12) / 90, 0.25, 0.96) * (p.team === 'away' ? match.difficulty.gk : 0.94);
        if (match.rng.chance(saveChance)) {
          if (speed > 560 && match.rng.chance(0.4)) {
            // Parried away from danger.
            const dir = attackDir(match, p.team);
            b.vx = dir * match.rng.range(180, 300);
            b.vy = (b.y < cy ? -1 : 1) * match.rng.range(120, 260);
            b.vz = 90; b.z = 4;
            match.events.push({ type: 'save' });
          } else {
            giveBall(match, p);
            match.events.push({ type: 'save' });
            if (b.lastTouch && b.lastTouch !== p.team) match.stats[b.lastTouch].onTarget += 1;
          }
          match.excitement = 1;
          return;
        }
      }
      continue;
    }
    if (d < PLAYER_R + BALL_R + 3 && b.z < 16) {
      if (speed > 640) {
        // A heavy shot or clearance deflects off the player.
        b.vx = -b.vx * 0.35 + match.rng.range(-60, 60);
        b.vy = -b.vy * 0.35 + match.rng.range(-60, 60);
        b.lastTouch = p.team;
        p.kickCd = 0.3;
        return;
      }
      giveBall(match, p);
      return;
    }
  }

  // Goals and out of bounds.
  const inMouth = Math.abs(b.y - cy) < GOAL.mouth / 2;
  if (b.x < PITCH.x - GOAL.depth * 0.4 && inMouth) {
    const scorer = attackDir(match, 'home') === -1 ? 'home' : 'away';
    onGoal(match, scorer);
    return;
  }
  if (b.x > PITCH.x + PITCH.w + GOAL.depth * 0.4 && inMouth) {
    const scorer = attackDir(match, 'home') === 1 ? 'home' : 'away';
    onGoal(match, scorer);
    return;
  }
  if (match.phase !== 'play') return;
  if (b.y < PITCH.y - BALL_R || b.y > PITCH.y + PITCH.h + BALL_R) {
    const team = b.lastTouch === 'home' ? 'away' : 'home';
    startRestart(match, 'throwin', team, clamp(b.x, PITCH.x + 16, PITCH.x + PITCH.w - 16), b.y < PITCH.y ? PITCH.y + 6 : PITCH.y + PITCH.h - 6);
    return;
  }
  if (b.x < PITCH.x - BALL_R || b.x > PITCH.x + PITCH.w + BALL_R) {
    const leftOut = b.x < PITCH.x;
    const defendingTeam = attackDir(match, 'home') === 1 ? (leftOut ? 'home' : 'away') : (leftOut ? 'away' : 'home');
    const attackingTeam = defendingTeam === 'home' ? 'away' : 'home';
    if (b.lastTouch === defendingTeam) {
      startRestart(match, 'corner', attackingTeam, leftOut ? PITCH.x + 8 : PITCH.x + PITCH.w - 8, b.y < cy ? PITCH.y + 8 : PITCH.y + PITCH.h - 8);
    } else {
      startRestart(match, 'goalkick', defendingTeam, leftOut ? PITCH.x + 46 : PITCH.x + PITCH.w - 46, cy + match.rng.range(-50, 50));
    }
  }
}

export function stepMatch(match, dt) {
  match.time += dt;
  match.excitement = Math.max(0, match.excitement - dt * 0.25);
  if (match.bannerT > 0) match.bannerT -= dt;
  for (const c of match.confetti) {
    c.t += dt;
    c.vy += 300 * dt;
    c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 6;
  }
  match.confetti = match.confetti.filter((c) => c.t < c.life);

  if (match.phase === 'penalty') {
    stepPenalty(match, dt);
    for (const p of match.players) movePlayer(match, p, dt);
    separatePlayers(match);
    return;
  }

  if (match.phase === 'kickoff' || match.phase === 'goal' || match.phase === 'halftime' || match.phase === 'restart') {
    match.phaseT -= dt;
    for (const p of match.players) movePlayer(match, p, dt);
    separatePlayers(match);
    if (match.phase === 'goal' && match.phaseT <= 0) {
      resetKickoff(match, match.score.home > match.score.away ? 'away' : match.kickoffTeam === 'home' ? 'away' : 'home');
      match.kickoffTeam = match.kickoffTeam === 'home' ? 'away' : 'home';
    } else if (match.phase === 'restart' && match.phaseT <= 0) {
      takeRestart(match);
    } else if ((match.phase === 'kickoff' || match.phase === 'halftime') && match.phaseT <= 0) {
      match.phase = 'play';
      match.events.push({ type: 'whistle' });
    }
    return;
  }
  if (match.phase !== 'play') return;

  match.clock += dt;
  const halfLimit = match.halfSeconds;
  if (!match.goldenGoal && match.clock >= halfLimit) {
    if (match.half === 1) {
      match.half = 2; match.clock = 0;
      match.phase = 'halftime'; match.phaseT = 2.2;
      setBanner(match, 'HALF TIME', `${match.score.home} – ${match.score.away} · teams swap ends`, 2.2);
      match.events.push({ type: 'whistle', long: true });
      resetKickoff(match, 'away');
      match.phase = 'halftime'; match.phaseT = 2.2;
      return;
    }
    if (match.score.home === match.score.away) {
      match.goldenGoal = true; match.clock = 0;
      setBanner(match, 'GOLDEN GOAL', 'Next goal wins the Night Cup', 2.4);
      match.events.push({ type: 'whistle', long: true });
      resetKickoff(match, 'home');
      return;
    }
    match.phase = 'fulltime';
    setBanner(match, 'FULL TIME', `${match.score.home} – ${match.score.away}`, 99);
    match.events.push({ type: 'fulltime' });
    return;
  }
  if (match.goldenGoal && match.clock >= 45) {
    // A scoreless golden-goal period is settled on shots on target, then shots.
    const h = match.stats.home, a = match.stats.away;
    if (h.onTarget !== a.onTarget) match.score[h.onTarget > a.onTarget ? 'home' : 'away'] += 1;
    else if (h.shots !== a.shots) match.score[h.shots > a.shots ? 'home' : 'away'] += 1;
    else match.score.home += 1;
    match.phase = 'fulltime';
    setBanner(match, 'FULL TIME', `${match.score.home} – ${match.score.away} · decided on chances`, 99);
    match.events.push({ type: 'fulltime' });
    return;
  }

  for (const p of match.players) movePlayer(match, p, dt);
  separatePlayers(match);
  updateBall(match, dt);
}

export function displayClock(match) {
  if (match.goldenGoal) return `GG ${Math.floor(match.clock)}s`;
  const frac = clamp(match.clock / match.halfSeconds, 0, 1);
  const minutes = (match.half - 1) * 45 + frac * 45;
  const m = Math.floor(minutes);
  const s = Math.floor((minutes - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function possessionPct(match) {
  const h = match.stats.home.possession, a = match.stats.away.possession;
  const total = h + a;
  if (total <= 0) return 50;
  return Math.round((h / total) * 100);
}
