// The AI skip: Polar Bears pick a shot worth playing.
// Three shot shapes, chosen by what the house looks like:
//  a draw to the button when the house is empty, a guard when the
//  other team sits shot, a take-out when a red stone is there to hit.
// The aim is deliberately a little imperfect, so the player can win.

import { MATCH, SHEET } from './config.js';
import { distanceToButton } from './physics.js';

/** Pick the AI's throw: { angle, speed, turn } for the stone at the hack. */
export function chooseShot(match) {
  const stones = match.stones.filter((s) => !s.out && s.thrown);
  const reds = stones.filter((s) => s.team === 'red');
  const yellows = stones.filter((s) => s.team === 'yellow');
  const redClosest = reds.length
    ? Math.min(...reds.map(distanceToButton))
    : Infinity;
  const yellowClosest = yellows.length
    ? Math.min(...yellows.map(distanceToButton))
    : Infinity;

  // A small wobble so no two AI shots are ever identical.
  const wobble = () => (Math.random() - 0.5) * 0.05;

  // Take-out: a red stone sits shot — hit it, hard, straight at it.
  if (redClosest < 90 && redClosest < yellowClosest) {
    const target = reds.reduce((a, b) => (distanceToButton(a) < distanceToButton(b) ? a : b));
    return aimAt(target.x + (Math.random() - 0.5) * 14, target.y, 940, wobble());
  }
  // Guard: red sits shot and we have stones to spare — park one in front.
  if (redClosest < 70 && match.stonesThrown.yellow < MATCH.stonesPerTeam - 1) {
    const guardX = SHEET.centreX + (Math.random() - 0.5) * 60;
    return aimAt(guardX, SHEET.buttonY + 130, MATCH.guardSpeed, wobble());
  }
  // Draw: put one on the button, or just in front of the red stone.
  const aimY = redClosest < Infinity ? SHEET.buttonY + 10 : SHEET.buttonY;
  const aimX = SHEET.centreX + (Math.random() - 0.5) * 26;
  const speed = MATCH.minSpeed + (MATCH.maxSpeed - MATCH.minSpeed) * 0.62;
  return aimAt(aimX, aimY, speed, wobble());
}

/**
 * Turn a target point on the ice into a throw from the hack:
 * angle (radians from straight up the sheet) and speed. The speed
 * already accounts for friction — a draw at 767 px/s stops on the
 * button — so no extra margin is added here.
 */
function aimAt(targetX, targetY, speed, wobble) {
  const fromX = SHEET.centreX;
  const fromY = SHEET.hackY;
  const dx = targetX - fromX;
  const dy = targetY - fromY;
  const angle = Math.atan2(dx, -dy) + wobble;
  return { angle, speed, turn: Math.random() < 0.5 ? -1 : 1 };
}
