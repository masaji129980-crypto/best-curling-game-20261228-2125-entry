// Stone physics: sliding, curling, sweeping and collisions.
// Pure functions over plain stone objects {x, y, vx, vy, turn} so the
// same code can be unit-tested in Node and run in the browser.

import { PHYSICS, SHEET, STONE, SWEEP } from './config.js';

/** A fresh stone at the hack, not yet thrown. */
export function makeStone(team, id) {
  return {
    id,
    team,                 // 'red' | 'yellow'
    x: SHEET.centreX,
    y: SHEET.hackY,
    vx: 0,
    vy: 0,
    turn: 0,              // -1 in-turn (curls left), +1 out-turn (curls right)
    sliding: false,
    swept: false,         // a sweeper is brushing in front of it now
    thrown: false,
    out: false,
    trail: [],            // brush-trail points painted while sweeping
  };
}

/** Speed of a stone in px/s. */
export function speedOf(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

/**
 * Advance one stone by dt seconds. Friction slows it; while it still
 * moves fast its turn bends the line sideways (the curl); sweeping
 * makes the ice faster and the curl weaker. Returns true while the
 * stone is still moving.
 */
export function stepStone(stone, dt) {
  if (!stone.sliding) return false;
  const speed = speedOf(stone);
  if (speed <= PHYSICS.restSpeed) {
    stone.vx = 0;
    stone.vy = 0;
    stone.sliding = false;
    return false;
  }
  const friction = PHYSICS.friction * (stone.swept ? SWEEP.frictionFactor : 1);
  const curl = PHYSICS.curl * stone.turn * (stone.swept ? SWEEP.curlFactor : 1);
  // Curl acts sideways to the direction of travel, scaled by speed so
  // a slow stone barely curls and a fast one bends visibly.
  const nx = -stone.vy / speed;
  const ny = stone.vx / speed;
  const curlScale = Math.min(1, speed / 500);
  stone.vx += nx * curl * curlScale * dt;
  stone.vy += ny * curl * curlScale * dt;
  // Friction opposes motion.
  const newSpeed = Math.max(0, speed - friction * dt);
  const keep = newSpeed / speed;
  stone.vx *= keep;
  stone.vy *= keep;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  return speedOf(stone) > PHYSICS.restSpeed;
}

/** Resolve a collision between two stones (equal mass, elastic). */
export function collide(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = STONE.radius * 2;
  if (dist === 0 || dist >= min) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  // Push the stones apart so they never overlap.
  const overlap = (min - dist) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;
  // Exchange the velocity along the line of centres.
  const av = a.vx * nx + a.vy * ny;
  const bv = b.vx * nx + b.vy * ny;
  const e = STONE.restitution;
  const exchange = (bv - av) * ((1 + e) / 2);
  a.vx += nx * exchange;
  a.vy += ny * exchange;
  b.vx -= nx * exchange;
  b.vy -= ny * exchange;
  // A stone hit hard enough starts sliding (and keeps its turn).
  if (speedOf(a) > PHYSICS.restSpeed) a.sliding = true;
  if (speedOf(b) > PHYSICS.restSpeed) b.sliding = true;
  return true;
}

/** Distance from a stone's centre to the button (house centre). */
export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.centreX, stone.y - SHEET.buttonY);
}

/**
 * A stone is out of play when it leaves the sheet sideways, passes the
 * back line, or comes to rest before the hog line.
 */
export function isOutOfPlay(stone) {
  if (stone.x < SHEET.x + STONE.radius || stone.x > SHEET.x + SHEET.width - STONE.radius) return true;
  if (stone.y < PHYSICS.backLineY) return true;
  if (!stone.sliding && stone.y > PHYSICS.hogLineY && stone.thrown) return true;
  return false;
}

/**
 * Score one end: only stones inside the house (within the 12-foot
 * ring) count. The team whose stone is closest to the button scores
 * one point per stone closer than the opponent's closest stone.
 * Returns { scorer: 'red' | 'yellow' | null, points }.
 */
export function scoreEnd(stones) {
  const inHouse = stones.filter((s) => !s.out && s.thrown && distanceToButton(s) <= 96);
  if (inHouse.length === 0) return { scorer: null, points: 0 };
  const byTeam = { red: [], yellow: [] };
  for (const s of inHouse) byTeam[s.team].push(distanceToButton(s));
  byTeam.red.sort((a, b) => a - b);
  byTeam.yellow.sort((a, b) => a - b);
  if (byTeam.red.length === 0) return { scorer: 'yellow', points: byTeam.yellow.length };
  if (byTeam.yellow.length === 0) return { scorer: 'red', points: byTeam.red.length };
  if (byTeam.red[0] < byTeam.yellow[0]) {
    const points = byTeam.red.filter((d) => d < byTeam.yellow[0]).length;
    return { scorer: 'red', points };
  }
  const points = byTeam.yellow.filter((d) => d < byTeam.red[0]).length;
  return { scorer: 'yellow', points };
}
