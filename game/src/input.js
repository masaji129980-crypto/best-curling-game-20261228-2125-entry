// Mouse and keyboard input: aim with the mouse, throw with a click,
// sweep while the stone slides, and do it all from the keyboard too.
//  Mouse: move to aim (a guide line shows the path), scroll or drag
//  up/down to set the weight, click to throw, hold the button to sweep.
//  Keyboard: Left/Right aim, Up/Down weight, Space throw, S sweep,
//  1/2 pick in-turn / out-turn, R restart, Enter start.

import { MATCH, SHEET } from './config.js';

/** Fresh input state, shared between the loop and the renderer. */
export function createInput() {
  return {
    aimAngle: 0,            // radians from straight up the sheet
    weight: 0.62,           // 0..1, maps to min..max throw speed
    turn: -1,               // -1 in-turn, +1 out-turn
    sweeping: false,
    mouse: { x: SHEET.centreX, y: SHEET.hackY, inside: false },
    throwRequested: false,
    startRequested: false,
    restartRequested: false,
    nextEndRequested: false,
  };
}

/** Wire canvas + window events into the input state. Returns a cleanup fn. */
export function attachInput(canvas, input) {
  const toLocal = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const onMove = (event) => {
    const p = toLocal(event);
    input.mouse = { ...p, inside: true };
    // Aim follows the mouse: the angle from the hack to the pointer,
    // clamped so the stone always heads up the sheet.
    const dx = p.x - SHEET.centreX;
    const dy = SHEET.hackY - p.y;
    if (dy > 40) {
      input.aimAngle = Math.max(-0.45, Math.min(0.45, Math.atan2(dx, dy)));
    }
  };
  const onDown = (event) => {
    if (event.button !== 0) return;
    input.sweeping = true;
    input.throwRequested = true;
  };
  const onUp = () => { input.sweeping = false; };
  const onWheel = (event) => {
    event.preventDefault();
    input.weight = Math.max(0, Math.min(1, input.weight - Math.sign(event.deltaY) * 0.05));
  };
  const onKey = (event) => {
    switch (event.key) {
      case 'ArrowLeft': input.aimAngle = Math.max(-0.45, input.aimAngle - 0.02); break;
      case 'ArrowRight': input.aimAngle = Math.min(0.45, input.aimAngle + 0.02); break;
      case 'ArrowUp': input.weight = Math.min(1, input.weight + 0.03); break;
      case 'ArrowDown': input.weight = Math.max(0, input.weight - 0.03); break;
      case ' ': event.preventDefault(); input.throwRequested = true; break;
      case 's': case 'S': input.sweeping = true; break;
      case '1': input.turn = -1; break;
      case '2': input.turn = 1; break;
      case 'Enter': input.startRequested = true; input.nextEndRequested = true; break;
      case 'r': case 'R': input.restartRequested = true; break;
      default: break;
    }
  };
  const onKeyUp = (event) => {
    if (event.key === 's' || event.key === 'S') input.sweeping = false;
  };

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKeyUp);

  return () => {
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('wheel', onWheel);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKeyUp);
  };
}

/** Throw speed in px/s for the current weight. */
export function throwSpeed(input) {
  return MATCH.minSpeed + (MATCH.maxSpeed - MATCH.minSpeed) * input.weight;
}

/** Velocity vector for a throw from the hack at the current aim. */
export function throwVelocity(input) {
  const speed = throwSpeed(input);
  return {
    vx: Math.sin(input.aimAngle) * speed,
    vy: -Math.cos(input.aimAngle) * speed,
  };
}
