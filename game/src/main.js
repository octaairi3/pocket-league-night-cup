// Pocket League: Night Cup — the game loop, screens and human controls.
import { MATCH_LENGTHS, BASE_SPEED, SPRINT_MULT } from './config.js';
import { createMatch, stepMatch, ballOwner, playerById, passBall, shootBall, tackle, clamp } from './world.js';
import { updateAI, bestPassTarget, switchTarget, laneHint } from './ai.js';
import { drawMatch, drawTitle, drawFullTime } from './render.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';
import { seedFromQuery } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const audio = makeAudio();
const query = new URLSearchParams(location.search);
const shotMode = query.get('shot');

const ui = {
  screen: 'title',
  difficulty: 'pro',
  lengthIndex: 1,
  lengths: MATCH_LENGTHS,
  buttons: [],
  paused: false,
  muted: false,
  aimX: 900, aimY: 424,
};

let match = createMatch({ seed: seedFromQuery(), difficulty: ui.difficulty, halfSeconds: MATCH_LENGTHS[ui.lengthIndex].halfSeconds });
if (shotMode) {
  ui.screen = stageShot(match, shotMode);
  if (ui.screen === 'title') ui.screen = 'title';
  // Staged scenes aim where the move is going, so the aim line tells the same story as the lanes.
  if (match.hint) { ui.aimX = match.hint.through.x; ui.aimY = match.hint.through.y; }
}

function startMatch() {
  match = createMatch({ seed: seedFromQuery(), difficulty: ui.difficulty, halfSeconds: MATCH_LENGTHS[ui.lengthIndex].halfSeconds });
  ui.screen = 'match';
  ui.paused = false;
  audio.unlock();
  audio.play({ type: 'whistle' });
}

function humanControl(dt) {
  if (match.phase !== 'play') return;
  const p = playerById(match, match.activeId);
  if (!p) return;
  input.poll();
  const owner = ballOwner(match);
  const hasBall = owner && owner.id === p.id;

  const speed = BASE_SPEED * p.pace * (input.sprint && p.stamina > 0.05 ? SPRINT_MULT : 1);
  p.vx = input.moveX * speed;
  p.vy = input.moveY * speed;
  p.sprinting = input.sprint && (input.moveX !== 0 || input.moveY !== 0);
  if (!hasBall && (input.moveX !== 0 || input.moveY !== 0)) {
    p.dirX = input.moveX; p.dirY = input.moveY;
  }
  if (hasBall) {
    const dx = ui.aimX - p.x, dy = ui.aimY - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 24) { p.dirX = dx / d; p.dirY = dy / d; }
  }

  if (input.consume('c') || input.consume('tab')) {
    if (!hasBall) match.activeId = switchTarget(match);
  }

  if (hasBall) {
    if (input.consume(' ') || input.mouse.clicked) {
      const target = bestPassTarget(match, p, ui.aimX, ui.aimY);
      if (target) passBall(match, p, target, false);
    } else if (input.consume('l')) {
      const target = bestPassTarget(match, p, ui.aimX, ui.aimY);
      if (target) passBall(match, p, target, true);
    }
    const shootHeld = input.keys.has('j') || input.mouse.rightDown;
    if (shootHeld) {
      match.charging = true;
      match.charge = clamp(match.charge + dt * 1.5, 0, 1);
    } else if (match.charging) {
      shootBall(match, p, ui.aimX, ui.aimY, match.charge);
      match.charging = false;
      match.charge = 0;
    }
  } else {
    match.charging = false; match.charge = 0;
    if (input.consume(' ') || input.mouse.clicked) tackle(match, p, false);
    if (input.consume('j') || input.mouse.rightReleased) tackle(match, p, true);
  }
}

function handleButtons() {
  if (!input.mouse.clicked) return;
  for (const b of ui.buttons) {
    const m = input.mouse;
    if (m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h) {
      audio.unlock();
      if (b.id === 'start') startMatch();
      else if (b.id.startsWith('diff-')) ui.difficulty = b.id.slice(5);
      else if (b.id.startsWith('len-')) ui.lengthIndex = Number(b.id.slice(4));
      return;
    }
  }
}

let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dtReal = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode) { ui.aimX = input.mouse.x; ui.aimY = input.mouse.y; }
  ui.buttons = [];

  if (input.consume('m')) ui.muted = audio.toggleMute();
  if (input.consume('p') || input.consume('escape')) {
    if (ui.screen === 'match') ui.paused = !ui.paused;
  }
  if (input.consume('r') && ui.screen === 'match') startMatch();

  if (ui.screen === 'title') {
    match.time += dtReal;
    drawTitle(ctx, match, ui);
    handleButtons();
    if (input.consume('enter') || input.consume(' ')) startMatch();
  } else if (ui.screen === 'match') {
    if (shotMode) {
      // Staged screenshot scenes hold their pose; only the crowd keeps moving.
      match.time += dtReal;
    } else if (!ui.paused) {
      acc += dtReal;
      const step = 1 / 60;
      while (acc >= step) {
        humanControl(step);
        updateAI(match, step, match.activeId);
        stepMatch(match, step);
        acc -= step;
      }
      for (const ev of match.events) audio.play(ev);
      match.events = [];
      const carrier = ballOwner(match);
      match.hint = carrier && carrier.id === match.activeId ? laneHint(match, carrier, ui.aimX, ui.aimY) : null;
      audio.setExcitement(match.excitement);
      if (match.phase === 'fulltime') ui.screen = 'fulltime';
    }
    drawMatch(ctx, match, ui);
  } else if (ui.screen === 'fulltime') {
    drawFullTime(ctx, match, ui);
    handleButtons();
    if (input.consume('enter') || input.consume(' ')) startMatch();
  }
  input.endFrame();
}
requestAnimationFrame(frame);

// A tiny handle for the maker's own play-tests and screenshot staging.
window.__nightCup = { get match() { return match; }, ui, startMatch };
