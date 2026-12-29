// Frostbite Rink — bootstrap and game loop.
// The loop: title → aiming (player or AI) → sliding (physics +
// sweeping) → settle → next throw or end score → next end → game over.
// `?shot=start|aim|play|end` renders a fixed scene for screenshots
// and freezes it, so a screenshot is always the same frame.

import { MATCH, SHEET, VIEW } from './config.js';
import { attachInput, createInput, throwVelocity } from './input.js';
import { collide, isOutOfPlay, makeStone, speedOf, stepStone } from './physics.js';
import { draw } from './render.js';
import { newMatch, nextEnd, nextStone, settleStone, startEnd } from './state.js';
import { chooseShot } from './ai.js';
import {
  ensureAudio, playClick, playScore, playThrow, startSweepSound, stopSweepSound,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const match = newMatch();
const input = createInput();
attachInput(canvas, input);

let activeStone = null;   // the stone being aimed or sliding now
let aiTimer = 0;          // delay before the AI throws, so it reads as thinking
let frozen = false;       // screenshot mode: render once, never advance
let lastTime = performance.now();

applyShotPreset();

function applyShotPreset() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return;
  frozen = true;
  if (shot === 'start') {
    match.phase = 'title';
    return;
  }
  if (shot === 'aim') {
    startEnd(match);
    // The player (red) is aiming: show the guide line and weight bar.
    match.currentTeam = 'red';
    match.message = 'Your stone — aim, set the weight, throw!';
    activeStone = nextStone(match, 'red');
    input.aimAngle = 0.12;
    input.weight = 0.62;
    match.phase = 'aiming';
    return;
  }
  if (shot === 'play') {
    startEnd(match);
    // A mid-slide scene: two stones already in the house, one red
    // stone sliding up the sheet with a fresh brush trail behind it.
    const red = makeStone('red', 'red-1');
    red.x = SHEET.centreX - 30; red.y = SHEET.buttonY + 20; red.thrown = true;
    const yellow = makeStone('yellow', 'yellow-1');
    yellow.x = SHEET.centreX + 44; yellow.y = SHEET.buttonY - 8; yellow.thrown = true;
    const guard = makeStone('red', 'red-2');
    guard.x = SHEET.centreX + 70; guard.y = SHEET.buttonY + 150; guard.thrown = true;
    match.stones.push(red, yellow, guard);
    match.stonesThrown = { red: 2, yellow: 1 };
    match.currentTeam = 'red';
    activeStone = makeStone('red', 'red-3');
    activeStone.x = SHEET.centreX + 26;
    activeStone.y = 430;
    activeStone.vx = 14;
    activeStone.vy = -260;
    activeStone.turn = -1;
    activeStone.sliding = true;
    activeStone.swept = true;
    activeStone.thrown = true;
    activeStone.trail = [
      { x: SHEET.centreX + 40, y: 640 },
      { x: SHEET.centreX + 36, y: 580 },
      { x: SHEET.centreX + 32, y: 520 },
      { x: SHEET.centreX + 28, y: 470 },
      { x: SHEET.centreX + 26, y: 430 },
    ];
    match.phase = 'sliding';
    match.message = 'Hold mouse / S to SWEEP — it carries the stone further and straighter';
    return;
  }
  if (shot === 'end') {
    startEnd(match);
    // A finished end: red shot with two counters, yellow with one.
    const r1 = makeStone('red', 'red-1');
    r1.x = SHEET.centreX - 12; r1.y = SHEET.buttonY + 6; r1.thrown = true;
    const r2 = makeStone('red', 'red-2');
    r2.x = SHEET.centreX + 38; r2.y = SHEET.buttonY + 30; r2.thrown = true;
    const y1 = makeStone('yellow', 'yellow-1');
    y1.x = SHEET.centreX + 70; y1.y = SHEET.buttonY - 24; y1.thrown = true;
    match.stones.push(r1, r2, y1);
    match.stonesThrown = { red: MATCH.stonesPerTeam, yellow: MATCH.stonesPerTeam };
    match.score = { red: 2, yellow: 1 };
    match.lastEndResult = { scorer: 'red', points: 2 };
    match.phase = 'endScore';
    match.message = 'Frost Foxes take 2 in end 1';
  }
}

/** Throw the active stone with the given velocity and turn. */
function throwStone(velocity, turn) {
  if (!activeStone) return;
  activeStone.vx = velocity.vx;
  activeStone.vy = velocity.vy;
  activeStone.turn = turn;
  activeStone.sliding = true;
  activeStone.thrown = true;
  match.stones.push(activeStone);
  match.phase = 'sliding';
  match.message = match.currentTeam === 'red'
    ? 'Sweep! Hold mouse / S while it slides…'
    : 'Polar Bears’ stone is on its way…';
  playThrow();
}

/** One physics step for every sliding stone, with collisions. */
function stepPhysics(dt) {
  let anyMoving = false;
  for (const stone of match.stones) {
    if (!stone.sliding) continue;
    stone.swept = input.sweeping && stone === activeStone;
    if (stone.swept) {
      stone.trail.push({ x: stone.x, y: stone.y - 20 });
      if (stone.trail.length > 60) stone.trail.shift();
    }
    if (stepStone(stone, dt)) anyMoving = true;
    if (isOutOfPlay(stone)) {
      stone.out = true;
      stone.sliding = false;
    }
  }
  // Pairwise collisions between stones on the ice.
  const live = match.stones.filter((s) => !s.out);
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      if (collide(live[i], live[j])) {
        const impact = Math.abs(speedOf(live[i]) - speedOf(live[j])) / 400;
        playClick(Math.min(1, impact));
      }
    }
  }
  for (const stone of match.stones) {
    if (stone.sliding) anyMoving = true;
  }
  return anyMoving;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!frozen) {
    if (match.phase === 'title') {
      if (input.throwRequested || input.startRequested) {
        ensureAudio();
        input.throwRequested = false;
        input.startRequested = false;
        startEnd(match);
        activeStone = nextStone(match, match.currentTeam);
      }
    } else if (match.phase === 'aiming') {
      if (!activeStone) activeStone = nextStone(match, match.currentTeam);
      if (match.currentTeam === 'red') {
        if (input.throwRequested) {
          ensureAudio();
          input.throwRequested = false;
          throwStone(throwVelocity(input), input.turn);
        }
      } else {
        // The AI takes a beat to "think", then throws.
        aiTimer += dt;
        if (aiTimer > 1.1) {
          aiTimer = 0;
          const shot = chooseShot(match);
          throwStone(
            { vx: Math.sin(shot.angle) * shot.speed, vy: -Math.cos(shot.angle) * shot.speed },
            shot.turn,
          );
        }
      }
    } else if (match.phase === 'sliding') {
      const moving = stepPhysics(dt);
      if (input.sweeping) startSweepSound();
      else stopSweepSound();
      if (!moving) {
        stopSweepSound();
        settleStone(match);
        if (match.phase === 'endScore' || match.phase === 'over') {
          playScore();
        }
        if (match.phase === 'aiming') {
          activeStone = nextStone(match, match.currentTeam);
          aiTimer = 0;
        }
      }
    } else if (match.phase === 'endScore') {
      if (input.nextEndRequested || input.throwRequested) {
        input.nextEndRequested = false;
        input.throwRequested = false;
        nextEnd(match);
        activeStone = nextStone(match, match.currentTeam);
      }
    } else if (match.phase === 'over') {
      if (input.restartRequested) {
        input.restartRequested = false;
        Object.assign(match, newMatch());
        activeStone = null;
      }
    }
    if (match.phase !== 'sliding') input.throwRequested = false;
    if (match.phase === 'aiming' && match.currentTeam === 'yellow') input.throwRequested = false;
  }

  draw(ctx, match, input, activeStone);
  if (!frozen) requestAnimationFrame(frame);
}

// Keep the canvas crisp on the page it is served from.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
requestAnimationFrame(frame);

// A readable status line for screen readers and for debugging.
const status = document.getElementById('status');
if (status) {
  status.textContent = 'Frostbite Rink: a curling game. Mouse to aim, click to throw, hold to sweep.';
}
