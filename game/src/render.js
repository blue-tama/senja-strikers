// Senja Strikers — everything drawn: pitch, crowd, players, ball and HUD.
// One canvas, no images: the grass is mowed stripes, the crowd is dots that
// jump when the ball crosses the line, the ball is a shaded pentagon ball.

import { PITCH, TEAMS, MATCH, CROWD } from './config.js';
import { clockText, resultText } from './match.js';

function drawPitch(ctx, time) {
  const { width, height, margin } = PITCH;
  // Surroundings: dusk stands.
  ctx.fillStyle = '#241a2e';
  ctx.fillRect(0, 0, width + margin * 2, height + margin * 2);
  // Grass with mowing stripes.
  const stripeW = PITCH.width / 12;
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3da33d' : '#359636';
    ctx.fillRect(margin + i * stripeW, margin, stripeW + 1, height);
  }
  // Touchlines and markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = PITCH.lineWidth;
  ctx.strokeRect(margin, margin, width, height);
  ctx.beginPath();
  ctx.moveTo(margin + width / 2, margin);
  ctx.lineTo(margin + width / 2, margin + height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(margin + width / 2, margin + height / 2, PITCH.centerRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(margin + width / 2, margin + height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty areas, six-yard boxes and spots, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? margin : margin + width;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(
      side === 0 ? margin : margin + width - PITCH.penaltyDepth,
      margin + (height - PITCH.penaltyWidth) / 2,
      PITCH.penaltyDepth, PITCH.penaltyWidth,
    );
    ctx.strokeRect(
      side === 0 ? margin : margin + width - PITCH.boxDepth,
      margin + (height - PITCH.boxWidth) / 2,
      PITCH.boxDepth, PITCH.boxWidth,
    );
    ctx.beginPath();
    ctx.arc(margin + (side === 0 ? PITCH.spotDistance : width - PITCH.spotDistance),
      margin + height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    const cy = side === 0 ? margin : margin + height;
    const cx = side === 0 ? margin : margin + width;
    ctx.beginPath();
    ctx.arc(cx, margin, 14, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, margin + height, 14, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }
  drawGoals(ctx);
  drawBoards(ctx);
}

// Advertising boards on the free left and right margins, naming the derby.
function drawBoards(ctx) {
  const { height, margin } = PITCH;
  const spots = [
    { text: 'SENJA FC', color: '#ff7a1a', x: 14, y: margin + 110 },
    { text: 'DERBY SENJA', color: '#ffd166', x: 14, y: margin + height - 110 },
    { text: 'LAWU UTD', color: '#1fae5f', x: PITCH.width + margin * 2 - 14, y: margin + 110 },
    { text: 'DERBY SENJA', color: '#ffd166', x: PITCH.width + margin * 2 - 14, y: margin + height - 110 },
  ];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 13px system-ui, sans-serif';
  for (const b of spots) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = 'rgba(12, 16, 24, 0.85)';
    ctx.fillRect(-62, -9, 124, 18);
    ctx.fillStyle = b.color;
    ctx.fillText(b.text, 0, 1);
    ctx.restore();
  }
}

function drawGoals(ctx) {
  const { margin, height, goalWidth, goalDepth } = PITCH;
  const top = margin + height / 2 - goalWidth / 2;
  for (const side of [0, 1]) {
    const x = side === 0 ? margin - goalDepth : margin + PITCH.width;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, top, goalDepth, goalWidth);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + (goalDepth / 4) * i, top);
      ctx.lineTo(x + (goalDepth / 4) * i, top + goalWidth);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x, top + (goalWidth / 6) * i);
      ctx.lineTo(x + goalDepth, top + (goalWidth / 6) * i);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + (side === 0 ? goalDepth : 0), top);
    ctx.lineTo(x + (side === 0 ? goalDepth : 0), top + goalWidth);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + goalDepth, top);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, top + goalWidth);
    ctx.lineTo(x + goalDepth, top + goalWidth);
    ctx.stroke();
  }
}

function drawCrowd(ctx, game, time) {
  const { width, height, margin } = PITCH;
  const excitement = game.crowdExcitement;
  for (let row = 0; row < CROWD.rows; row++) {
    for (const edge of ['top', 'bottom']) {
      const yBase = edge === 'top'
        ? margin - 14 - row * 11
        : margin + height + 14 + row * 11;
      for (let i = 0; i < CROWD.perRow; i++) {
        const x = margin + (i + 0.5) * (width / CROWD.perRow);
        const seed = (i * 7 + row * 13 + (edge === 'top' ? 3 : 0)) % CROWD.colors.length;
        const jump = excitement > 0
          ? Math.abs(Math.sin(time / 130 + i * 0.9 + row)) * 9 * excitement
          : Math.sin(time / 900 + i) * 0.8;
        ctx.fillStyle = CROWD.colors[seed];
        ctx.beginPath();
        ctx.arc(x, yBase - jump, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Floodlight glow when the crowd erupts.
  if (excitement > 0) {
    ctx.fillStyle = `rgba(255, 220, 120, ${0.10 * excitement})`;
    ctx.fillRect(0, 0, width + margin * 2, height + margin * 2);
  }
}

function drawPlayer(ctx, player, time) {
  const x = PITCH.margin + player.x;
  const y = PITCH.margin + player.y;
  const r = MATCH.playerRadius;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.85, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs: a little run cycle while moving.
  const stride = player.moving ? Math.sin(time / 90 + player.number * 2) * 5 : 0;
  ctx.strokeStyle = '#20242a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 4, y + r * 0.4);
  ctx.lineTo(x - 4 + stride, y + r * 1.05);
  ctx.moveTo(x + 4, y + r * 0.4);
  ctx.lineTo(x + 4 - stride, y + r * 1.05);
  ctx.stroke();
  // Body: shirt with a darker trim and shorts.
  ctx.fillStyle = player.shirt;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.shirtDark;
  ctx.fillRect(x - r, y + r * 0.45, r * 2, 4);
  ctx.fillStyle = player.shorts;
  ctx.fillRect(x - r * 0.7, y + r * 0.55, r * 1.4, 5);
  // Head.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(x, y - r * 0.55, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), x, y + 1);
  // Controlled-player ring and stamina bar.
  if (player.controlled) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r + 5 + Math.sin(time / 240) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    const barW = 34;
    const frac = Math.max(0, player.stamina / 100);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - barW / 2, y - r - 13, barW, 5);
    ctx.fillStyle = frac > 0.35 ? '#7CFC66' : '#ff5a5a';
    ctx.fillRect(x - barW / 2, y - r - 13, barW * frac, 5);
  }
  // Goalkeeper gloves.
  if (player.role === 'GK') {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(x - r * 0.8, y, 3.5, 0, Math.PI * 2);
    ctx.arc(x + r * 0.8, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  const x = PITCH.margin + ball.x;
  const y = PITCH.margin + ball.y - ball.z * 0.55;
  const groundY = PITCH.margin + ball.y;
  const r = MATCH.ballRadius;
  // Shadow shrinks and fades as the ball rises.
  const shadowScale = Math.max(0.35, 1 - ball.z / 220);
  ctx.fillStyle = `rgba(0,0,0,${0.32 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 4, r * shadowScale, r * 0.4 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball: white with a dark pentagon patch that spins with the roll.
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ball.spin);
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * r * 0.45;
    const py = Math.sin(a) * r * 0.45;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Motion trail when it is travelling.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - (ball.vx / speed) * 26, y - (ball.vy / speed) * 26);
    ctx.stroke();
  }
}

function drawScoreboard(ctx, game) {
  const w = PITCH.width + PITCH.margin * 2;
  const boardW = 340;
  const boardH = 52;
  const x = (w - boardW) / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(12, 16, 24, 0.88)';
  roundRect(ctx, x, y, boardW, boardH, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, boardW, boardH, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillText('SEN', x + 34, y + boardH / 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${game.score.home}  –  ${game.score.away}`, x + boardW / 2, y + boardH / 2 - 1);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('LAW', x + boardW - 34, y + boardH / 2);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(clockText(game), x + boardW / 2, y + boardH - 12);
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

function banner(ctx, title, subtitle) {
  const w = PITCH.width + PITCH.margin * 2;
  const h = PITCH.height + PITCH.margin * 2;
  ctx.fillStyle = 'rgba(10, 12, 20, 0.55)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(title, w / 2, h / 2 - 24);
  if (subtitle) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(subtitle, w / 2, h / 2 + 34);
  }
}

function drawMenu(ctx, time) {
  const w = PITCH.width + PITCH.margin * 2;
  const h = PITCH.height + PITCH.margin * 2;
  ctx.fillStyle = 'rgba(10, 12, 20, 0.62)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('SENJA STRIKERS', w / 2, h / 2 - 110);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Senja FC  vs  Lawu Utd  —  a dusk derby under the lights', w / 2, h / 2 - 62);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('Move: WASD / arrows      Pass: Space or J      Shoot: K or L', w / 2, h / 2 - 8);
  ctx.fillText('Sprint: Shift (watch stamina)      Mouse: click to pass, click near goal to shoot', w / 2, h / 2 + 22);
  ctx.fillText('Pause: P      Mute: M', w / 2, h / 2 + 52);
  const pulse = 0.6 + Math.sin(time / 300) * 0.4;
  ctx.fillStyle = `rgba(255, 209, 102, ${pulse})`;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to kick off', w / 2, h / 2 + 108);
}

function drawFullTime(ctx, game) {
  const w = PITCH.width + PITCH.margin * 2;
  const h = PITCH.height + PITCH.margin * 2;
  ctx.fillStyle = 'rgba(10, 12, 20, 0.66)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('FULL TIME', w / 2, h / 2 - 96);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`SENJA FC  ${game.score.home} – ${game.score.away}  LAWU UTD`, w / 2, h / 2 - 30);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText(resultText(game), w / 2, h / 2 + 22);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to play again', w / 2, h / 2 + 72);
}

function drawHint(ctx, game) {
  const w = PITCH.width + PITCH.margin * 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '14px system-ui, sans-serif';
  const hint = game.phase === 'play'
    ? 'Space pass · K shoot · Shift sprint · P pause'
    : '';
  if (hint) ctx.fillText(hint, w / 2, PITCH.height + PITCH.margin * 2 - 12);
}

export function render(ctx, game, time) {
  drawPitch(ctx, time);
  drawCrowd(ctx, game, time);
  // Depth order: players sorted by y, ball drawn with them by height.
  const actors = [...game.players].sort((a, b) => a.y - b.y);
  for (const p of actors) drawPlayer(ctx, p, time);
  drawBall(ctx, game.ball);
  drawScoreboard(ctx, game);
  drawHint(ctx, game);

  if (game.phase === 'menu') drawMenu(ctx, time);
  if (game.phase === 'kickoff') {
    banner(ctx, game.message, game.half === 1 ? 'Senja FC kick off' : 'Lawu Utd kick off');
  }
  if (game.phase === 'goal') {
    const team = TEAMS[game.lastGoal];
    banner(ctx, 'GOAL!', `${team.name} score — ${game.score.home} : ${game.score.away}`);
  }
  if (game.phase === 'halftime') {
    banner(ctx, 'HALF TIME', `Senja FC ${game.score.home} – ${game.score.away} Lawu Utd`);
  }
  if (game.phase === 'fulltime') drawFullTime(ctx, game);
  if (game.paused) banner(ctx, 'PAUSED', 'Press P to resume');
}
