// Frostbite Rink — shared constants for the curling game.
// All lengths are in ice pixels on a 1280x720 canvas; the sheet is drawn
// vertically (hack at the bottom, house at the top), like a rink seen
// from the stands above the far end.

export const VIEW = { width: 1280, height: 720 };

// The sheet: a rounded rectangle of ice, centred, with the house near
// the top and the hack (where stones are thrown from) near the bottom.
export const SHEET = {
  x: 390, y: 24, width: 500, height: 672,
  // centre line of the sheet (x) and the button (centre of the house).
  centreX: 640,
  buttonY: 150,
  hackY: 640,
  hogY: 500,          // hog line: a stone must cross it to stay in play
  backY: 84,          // back line: past it a stone is out of play
  teeY: 150,
};

export const HOUSE = {
  // Ring radii, outer to inner: 12-foot, 8-foot, 4-foot, button.
  rings: [
    { radius: 96, colour: '#c0392b' },
    { radius: 72, colour: '#fdfefe' },
    { radius: 48, colour: '#c0392b' },
    { radius: 24, colour: '#fdfefe' },
  ],
  buttonRadius: 10,
};

export const STONE = {
  radius: 15,
  // A stone is out when its centre leaves the sheet sideways or passes
  // the back line, or when it stops before the hog line.
  mass: 1,
  restitution: 0.92,
};

// Physics, tuned so a full-power draw stops near the button and a
// take-out clears the house. Speeds are px per second. Friction is a
// deceleration: from the hack (y 640) to the button (y 150) is 490 px,
// so a draw at 767 px/s stops there (767² / (2 · 600) ≈ 490).
export const PHYSICS = {
  // Ice friction: speed lost per second while sliding (swept ice is
  // faster — see SWEEP below).
  friction: 600,
  // Lateral curl acceleration while the stone turns, scaled by speed.
  curl: 45,
  // A stone slower than this is at rest.
  restSpeed: 4,
  // A stone that ends its slide before the hog line is removed.
  hogLineY: SHEET.hogY,
  backLineY: SHEET.backY,
};

export const SWEEP = {
  // While a sweeper brushes in front of a sliding stone the ice is
  // faster and the stone curls less: that is the whole skill of the game.
  // 0.85 keeps the effect real — a swept draw carries about a stone
  // further — without sending every swept draw through the house.
  frictionFactor: 0.85,
  curlFactor: 0.35,
  // Brush strokes paint a visible trail on the ice.
  trailWidth: 34,
};

// Match shape: 4 ends, 4 stones per team per end. Short enough to
// finish in a few minutes, long enough for the hammer to matter.
export const MATCH = {
  ends: 4,
  stonesPerTeam: 4,
  // Draw weight: the speed a stone leaves the hand at, px/s.
  minSpeed: 420,
  maxSpeed: 980,
  // A guard (a stone parked in front of the house) uses a light weight.
  guardSpeed: 600,
};

export const TEAMS = {
  red: {
    name: 'Frost Foxes',
    colour: '#d7263d',
    dark: '#8f1626',
    handle: '#7a0f1d',
  },
  yellow: {
    name: 'Polar Bears',
    colour: '#f4c20d',
    dark: '#a8860a',
    handle: '#8a6d03',
  },
};
