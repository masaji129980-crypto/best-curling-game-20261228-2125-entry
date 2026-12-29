// Drawing: the rink, the sheet seen from above, the house, the
// stones, the brush trail, and the scoreboard. Everything is canvas
// vector art — no images, no fonts from the network.

import { HOUSE, MATCH, SHEET, STONE, SWEEP, TEAMS, VIEW } from './config.js';
import { distanceToButton } from './physics.js';

/** Draw one frame of the match onto ctx. */
export function draw(ctx, match, input, activeStone) {
  drawRink(ctx);
  drawSheet(ctx, match);
  drawHouse(ctx);
  drawBrushTrails(ctx, match, activeStone);
  drawStones(ctx, match, activeStone);
  if (match.phase === 'aiming' && match.currentTeam === 'red' && activeStone) {
    drawAimGuide(ctx, input, activeStone);
  }
  drawScoreboard(ctx, match);
  drawHud(ctx, match, input, activeStone);
  if (match.phase === 'title') drawTitle(ctx);
  if (match.phase === 'endScore') drawEndScore(ctx, match);
  if (match.phase === 'over') drawGameOver(ctx, match);
}

/** The rink around the sheet: boards, benches, a few banners. */
function drawRink(ctx) {
  ctx.fillStyle = '#1d2b3a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Wooden boards around the ice.
  ctx.fillStyle = '#7a5c38';
  ctx.fillRect(0, 0, VIEW.width, 14);
  ctx.fillRect(0, VIEW.height - 14, VIEW.width, 14);
  ctx.fillStyle = '#8d6d42';
  ctx.fillRect(0, 0, 14, VIEW.height);
  ctx.fillRect(VIEW.width - 14, 0, 14, VIEW.height);
  // Benches and banners left and right of the sheet.
  ctx.fillStyle = '#24384c';
  ctx.fillRect(30, 90, 320, 90);
  ctx.fillRect(30, 540, 320, 90);
  ctx.fillRect(930, 90, 320, 90);
  ctx.fillRect(930, 540, 320, 90);
  drawBanner(ctx, 60, 110, 'FROSTBITE RINK', '#f4c20d');
  drawBanner(ctx, 60, 560, 'EST. 1962 · LAKE LOUISE', '#9fd8ff');
  drawBanner(ctx, 960, 110, 'FROST FOXES', '#d7263d');
  drawBanner(ctx, 960, 560, 'POLAR BEARS', '#f4c20d');
  // A few spectators as simple dots on the benches.
  ctx.fillStyle = '#e8e2d4';
  for (let i = 0; i < 14; i++) {
    const bx = 60 + (i % 7) * 40;
    const by = 154 + Math.floor(i / 7) * 20;
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(960 + (i % 7) * 40, by, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBanner(ctx, x, y, text, colour) {
  ctx.fillStyle = '#101c28';
  ctx.fillRect(x, y, 260, 34);
  ctx.fillStyle = colour;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 12, y + 18);
}

/** The ice sheet itself: pale blue with pebble speckle and lines. */
function drawSheet(ctx, match) {
  const { x, y, width, height } = SHEET;
  ctx.save();
  roundRect(ctx, x, y, width, height, 26);
  ctx.fillStyle = '#cfe8f5';
  ctx.fill();
  ctx.clip();
  // Ice pebble: faint speckles across the sheet.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 260; i++) {
    const px = x + ((i * 97) % width);
    const py = y + ((i * 61) % height);
    ctx.fillRect(px, py, 2, 2);
  }
  // Centre line and side lines.
  ctx.strokeStyle = 'rgba(30,90,140,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(SHEET.centreX, y);
  ctx.lineTo(SHEET.centreX, y + height);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(30,90,140,0.35)';
  ctx.beginPath();
  ctx.moveTo(x + 40, y);
  ctx.lineTo(x + 40, y + height);
  ctx.moveTo(x + width - 40, y);
  ctx.lineTo(x + width - 40, y + height);
  ctx.stroke();
  // Hog line, tee line and back line.
  line(ctx, x, SHEET.hogY, x + width, SHEET.hogY, '#c0392b', 4);
  line(ctx, x, SHEET.teeY, x + width, SHEET.teeY, '#1e5a8c', 3);
  line(ctx, x, SHEET.backY, x + width, SHEET.backY, '#c0392b', 3);
  // Hack: two footholds at the bottom.
  ctx.fillStyle = '#334155';
  ctx.fillRect(SHEET.centreX - 34, SHEET.hackY - 8, 26, 16);
  ctx.fillRect(SHEET.centreX + 8, SHEET.hackY - 8, 26, 16);
  ctx.restore();
  // Sheet border.
  ctx.save();
  roundRect(ctx, x, y, width, height, 26);
  ctx.strokeStyle = '#1e5a8c';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

/** The house: concentric rings around the button. */
function drawHouse(ctx) {
  for (const ring of HOUSE.rings) {
    ctx.beginPath();
    ctx.arc(SHEET.centreX, SHEET.buttonY, ring.radius, 0, Math.PI * 2);
    ctx.fillStyle = ring.colour;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(SHEET.centreX, SHEET.buttonY, HOUSE.buttonRadius, 0, Math.PI * 2);
  ctx.fillStyle = '#1e5a8c';
  ctx.fill();
}

/** Brush trails: pale swept streaks the sweepers leave on the ice. */
function drawBrushTrails(ctx, match, activeStone) {
  ctx.save();
  ctx.lineCap = 'round';
  const trailed = [...match.stones];
  if (activeStone && !match.stones.includes(activeStone)) trailed.push(activeStone);
  for (const stone of trailed) {
    if (stone.trail.length < 2) continue;
    // A wide soft streak with a brighter core, so the trail reads
    // clearly against the pale ice.
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = SWEEP.trailWidth;
    ctx.beginPath();
    ctx.moveTo(stone.trail[0].x, stone.trail[0].y);
    for (const p of stone.trail) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(stone.trail[0].x, stone.trail[0].y);
    for (const p of stone.trail) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.restore();
}

/** All stones on the ice, plus the stone waiting at the hack. */
function drawStones(ctx, match, activeStone) {
  const all = [...match.stones];
  // The aimed stone is not on the ice yet; the sliding stone already
  // is, so only add it when it is not among the thrown stones.
  if (activeStone && !match.stones.includes(activeStone)) all.push(activeStone);
  // Draw the sliding stone last so it sits on top.
  all.sort((a, b) => (a.sliding ? 1 : 0) - (b.sliding ? 1 : 0));
  for (const stone of all) {
    if (stone.out) continue;
    drawStone(ctx, stone);
  }
}

function drawStone(ctx, stone) {
  const team = TEAMS[stone.team];
  // Shadow.
  ctx.beginPath();
  ctx.arc(stone.x + 2, stone.y + 3, STONE.radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fill();
  // Granite body.
  const grad = ctx.createRadialGradient(
    stone.x - 5, stone.y - 6, 3, stone.x, stone.y, STONE.radius,
  );
  grad.addColorStop(0, '#8a8f96');
  grad.addColorStop(0.7, '#5b6067');
  grad.addColorStop(1, '#3c4046');
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE.radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  // Team-coloured band and handle.
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE.radius - 3, 0, Math.PI * 2);
  ctx.fillStyle = team.colour;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE.radius - 7, 0, Math.PI * 2);
  ctx.fillStyle = team.dark;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#dfe6ec';
  ctx.fill();
  // A curl arrow on the sliding stone shows which way it is turning.
  if (stone.sliding && stone.turn !== 0) {
    drawCurlArrow(ctx, stone.x, stone.y - STONE.radius - 10, stone.turn);
  }
}

/** A small curved arrow, drawn with canvas paths (no font glyphs). */
function drawCurlArrow(ctx, x, y, turn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 7, turn < 0 ? Math.PI * 0.15 : Math.PI * 0.85, turn < 0 ? Math.PI * 0.85 : Math.PI * 0.15, turn < 0);
  ctx.stroke();
  // Arrowhead at the end of the arc.
  const endAngle = turn < 0 ? Math.PI * 0.85 : Math.PI * 0.15;
  const ax = Math.cos(endAngle) * 7;
  const ay = Math.sin(endAngle) * 7;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(ax + (turn < 0 ? 5 : -5), ay - 2);
  ctx.lineTo(ax + (turn < 0 ? 2 : -2), ay + 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Aim guide: dotted path from the hack, weight bar and turn picker. */
function drawAimGuide(ctx, input, stone) {
  const len = 300;
  const ex = stone.x + Math.sin(input.aimAngle) * len;
  const ey = stone.y - Math.cos(input.aimAngle) * len;
  ctx.save();
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(stone.x, stone.y);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.setLineDash([]);
  // Curl preview: a curved arrow at the end of the guide.
  drawCurlArrow(ctx, ex, ey, input.turn);
  ctx.restore();
  drawWeightBar(ctx, input);
}

/** The weight (power) bar, bottom left. */
function drawWeightBar(ctx, input) {
  const x = 40;
  const y = 660;
  const w = 260;
  const h = 16;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x - 8, y - 26, w + 16, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('WEIGHT  (↑↓ or scroll)', x, y - 8);
  ctx.fillStyle = '#24384c';
  ctx.fillRect(x, y, w, h);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#7ec8e3');
  grad.addColorStop(0.6, '#f4c20d');
  grad.addColorStop(1, '#d7263d');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * input.weight, h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(weightName(input.weight), x + w, y - 8);
  ctx.restore();
}

function weightName(weight) {
  if (weight < 0.25) return 'Guard';
  if (weight < 0.55) return 'Draw';
  if (weight < 0.8) return 'Firm draw';
  return 'Take-out!';
}

/** The scoreboard: ends, score, hammer, stones left — top right. */
function drawScoreboard(ctx, match) {
  const x = 930;
  const y = 200;
  const w = 320;
  const h = 190;
  ctx.save();
  ctx.fillStyle = 'rgba(10,20,30,0.85)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#f4c20d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SCOREBOARD', x + 16, y + 30);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`End ${Math.min(match.end, MATCH.ends)} / ${MATCH.ends}`, x + 16, y + 58);
  ctx.textAlign = 'right';
  ctx.fillText(`Hammer: ${match.hammer === 'red' ? 'Foxes' : 'Bears'}`, x + w - 16, y + 58);
  ctx.textAlign = 'left';
  scoreRow(ctx, x + 16, y + 92, TEAMS.red, match.score.red, match.hammer === 'red');
  scoreRow(ctx, x + 16, y + 132, TEAMS.yellow, match.score.yellow, match.hammer === 'yellow');
  // Stones remaining this end.
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8f5';
  ctx.textAlign = 'left';
  const left = MATCH.stonesPerTeam * 2 - match.stonesThrown.red - match.stonesThrown.yellow;
  ctx.fillText(`Stones left this end: ${left}`, x + 16, y + 168);
  ctx.restore();
}

function scoreRow(ctx, x, y, team, score, hasHammer) {
  ctx.beginPath();
  ctx.arc(x + 10, y - 5, 9, 0, Math.PI * 2);
  ctx.fillStyle = team.colour;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(team.name, x + 28, y);
  ctx.textAlign = 'right';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(String(score), x + 205, y + 2);
  if (hasHammer) {
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#f4c20d';
    ctx.fillText('HAMMER', x + 288, y);
  }
}

function drawHud(ctx, match, input, activeStone) {
  // Message line at the bottom centre.
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, 400, 688, 480, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(match.message, 640, 702);
  // Turn + sweep hint while a stone slides, on a short dark pill so
  // it reads over the pale ice and stays clear of the shot-stone line.
  if (match.phase === 'sliding') {
    ctx.fillStyle = 'rgba(10,20,30,0.8)';
    roundRect(ctx, 500, 22, 280, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#f4c20d';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SWEEP: hold mouse / S', 640, 36);
  }
  // Shot clock: closest stone to the button, for the player to read.
  const live = match.stones.filter((s) => !s.out && s.thrown);
  if (live.length > 0) {
    const closest = live.reduce((a, b) => (distanceToButton(a) < distanceToButton(b) ? a : b));
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `Shot stone: ${TEAMS[closest.team].name} (${Math.round(distanceToButton(closest))} px from the button)`,
      40, 34,
    );
  }
  ctx.restore();
}

function drawTitle(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,18,28,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('FROSTBITE RINK', 640, 220);
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillStyle = '#f4c20d';
  ctx.fillText('A curling game — draws, guards & take-outs', 640, 268);
  ctx.fillStyle = '#cfe8f5';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Mouse to aim · scroll or ↑↓ for weight · click or Space to throw', 640, 330);
  ctx.fillText('Hold mouse or S to sweep while the stone slides · 1 / 2 pick the turn', 640, 360);
  ctx.fillText('4 ends · 4 stones a side · the hammer throws last', 640, 390);
  ctx.fillStyle = '#d7263d';
  roundRect(ctx, 520, 430, 240, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('CLICK TO PLAY', 640, 466);
  ctx.restore();
}

function drawEndScore(ctx, match) {
  const r = match.lastEndResult;
  ctx.save();
  ctx.fillStyle = 'rgba(8,18,28,0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(r && r.scorer
    ? `${TEAMS[r.scorer].name} take ${r.points} in end ${match.end}`
    : `End ${match.end} is blank`, 640, 300);
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillStyle = '#f4c20d';
  ctx.fillText(`Foxes ${match.score.red} — ${match.score.yellow} Bears`, 640, 350);
  ctx.fillStyle = '#cfe8f5';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press Enter or click to start the next end', 640, 400);
  ctx.restore();
}

function drawGameOver(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,18,28,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(match.winner === 'draw' ? 'A DRAW!' : `${TEAMS[match.winner].name} WIN!`, 640, 300);
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillStyle = '#f4c20d';
  ctx.fillText(`Final score — Foxes ${match.score.red} · ${match.score.yellow} Bears`, 640, 352);
  ctx.fillStyle = '#cfe8f5';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press R to play again', 640, 402);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function line(ctx, x1, y1, x2, y2, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
