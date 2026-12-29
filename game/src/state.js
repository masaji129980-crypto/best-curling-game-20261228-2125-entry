// Match state: ends, hammer, throws, and scoring.
// One match is 4 ends. The team with the hammer throws last in the
// end; the team that scores gives the hammer away, a blank end keeps
// it. The player is red (Frost Foxes); the AI is yellow (Polar Bears).

import { MATCH, SHEET } from './config.js';
import { isOutOfPlay, makeStone, scoreEnd } from './physics.js';

/** A brand-new match. Red starts with the hammer. */
export function newMatch() {
  return {
    phase: 'title',        // title | aiming | sliding | endScore | over
    end: 1,
    score: { red: 0, yellow: 0 },
    hammer: 'red',
    stones: [],            // stones on the ice this end
    stonesThrown: { red: 0, yellow: 0 },
    currentTeam: 'red',
    message: 'Welcome to Frostbite Rink!',
    lastEndResult: null,   // { scorer, points } of the last finished end
    winner: null,
    shotCount: 0,
  };
}

/** Start a fresh end: clear the ice, red throws first unless yellow holds the hammer. */
export function startEnd(match) {
  match.stones = [];
  match.stonesThrown = { red: 0, yellow: 0 };
  match.currentTeam = match.hammer === 'red' ? 'yellow' : 'red';
  match.phase = 'aiming';
  match.lastEndResult = null;
  match.message = `End ${match.end} — ${match.currentTeam === 'red' ? 'Frost Foxes' : 'Polar Bears'} to throw`;
}

/** The next stone to throw for a team, placed at the hack. */
export function nextStone(match, team) {
  const id = `${team}-${match.stonesThrown[team] + 1}`;
  const stone = makeStone(team, id);
  stone.x = SHEET.centreX + (team === 'red' ? -22 : 22);
  stone.y = SHEET.hackY;
  return stone;
}

/** Whose turn is it to throw next, given stones thrown so far? */
export function throwingTeam(match) {
  const { red, yellow } = match.stonesThrown;
  const total = MATCH.stonesPerTeam * 2;
  if (red + yellow >= total) return null;
  // Alternate throws; the hammer team throws the last stone of the end.
  const hammerThrowsLast = match.hammer === 'red';
  const turnIndex = red + yellow;
  if (turnIndex === total - 1) return match.hammer;
  if (hammerThrowsLast) return turnIndex % 2 === 0 ? 'yellow' : 'red';
  return turnIndex % 2 === 0 ? 'red' : 'yellow';
}

/** After a stone comes to rest: remove out-of-play stones, advance the turn. */
export function settleStone(match) {
  for (const stone of match.stones) {
    if (stone.thrown && !stone.out && isOutOfPlay(stone)) stone.out = true;
  }
  match.stonesThrown[match.currentTeam] += 1;
  const next = throwingTeam(match);
  if (next === null) {
    finishEnd(match);
    return;
  }
  match.currentTeam = next;
  match.phase = 'aiming';
  match.message = next === 'red'
    ? 'Your stone — aim, set the weight, throw!'
    : 'Polar Bears are lining up a shot…';
}

/** Score the end, hand over the hammer, and move on or finish. */
export function finishEnd(match) {
  const result = scoreEnd(match.stones);
  match.lastEndResult = result;
  if (result.scorer) {
    match.score[result.scorer] += result.points;
    // The team that scores loses the hammer.
    match.hammer = result.scorer === 'red' ? 'yellow' : 'red';
  }
  if (match.end >= MATCH.ends) {
    match.phase = 'over';
    match.winner = match.score.red > match.score.yellow ? 'red'
      : match.score.yellow > match.score.red ? 'yellow' : 'draw';
    match.message = match.winner === 'draw'
      ? 'A dead level match — a draw!'
      : `${match.winner === 'red' ? 'Frost Foxes' : 'Polar Bears'} win the match!`;
    return;
  }
  match.phase = 'endScore';
  match.message = result.scorer
    ? `${result.scorer === 'red' ? 'Frost Foxes' : 'Polar Bears'} take ${result.points} in end ${match.end}`
    : `End ${match.end} is blank — no score`;
}

/** Begin the next end after the scoreboard has been shown. */
export function nextEnd(match) {
  match.end += 1;
  startEnd(match);
}

/** Stones still to throw this end, per team. */
export function stonesLeft(match, team) {
  return MATCH.stonesPerTeam - match.stonesThrown[team];
}
