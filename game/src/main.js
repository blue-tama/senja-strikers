// Senja Strikers — the game loop: read input, step the match, draw the frame.
// Mouse clicks pass toward the clicked spot, or shoot when the click lands
// near the goal the home team attacks. A small test hook on window lets a
// headless browser drive a goal and the full-time screen for screenshots.

import { PITCH, MATCH, TEAMS } from './config.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { createMatch, startMatch, updateMatch } from './match.js';
import { stepBall } from './physics.js';
import {
  updateSquads, passBall, shootBall, goalCenter,
} from './ai.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = PITCH.width + PITCH.margin * 2;
canvas.height = PITCH.height + PITCH.margin * 2;

const input = createInput(canvas);
const sounds = createSoundBank();
const game = createMatch();
game.paused = false;

let lastTime = performance.now();
let fpsFrames = 0;
let fpsTime = 0;
let fps = 0;

function drainEvents() {
  for (const event of game.events) {
    if (event.type === 'pass') sounds.pass();
    if (event.type === 'shoot') sounds.kick(1);
    if (event.type === 'tackle') sounds.kick(0.5);
    if (event.type === 'block') sounds.kick(0.7);
    if (event.type === 'whistle') sounds.whistle(event.blasts);
    if (event.type === 'goal') {
      sounds.cheer();
      if (event.team === 'away') sounds.groan();
    }
    if (event.type === 'halftime' || event.type === 'fulltime') sounds.whistle(3);
  }
  game.events.length = 0;
}

function handleActions() {
  if (game.phase === 'menu') {
    if (input.anyKeyPressed() || input.mouseClicked()) {
      sounds.unlock();
      sounds.blip();
      startMatch(game);
    }
    return;
  }
  if (game.phase === 'fulltime') {
    if (input.restartPressed() || input.mouseClicked()) startMatch(game);
    return;
  }
  if (game.phase !== 'play') return;

  const owner = game.ballOwner;
  const controlled = game.players.find((p) => p.controlled);

  // Mouse: click near the goal we attack to shoot, anywhere else to pass.
  if (input.mouseClicked() && owner && owner.team === 'home' && controlled === owner) {
    const click = input.clickPoint();
    const goal = goalCenter('home');
    const goalPoint = { x: PITCH.margin + goal.x, y: PITCH.margin + goal.y };
    const distToGoal = Math.hypot(click.x - goalPoint.x, click.y - goalPoint.y);
    if (distToGoal < 150) shootBall(game.ball, owner, game.events);
    else passBall(game.players, game.ball, owner, { x: click.x - PITCH.margin, y: click.y - PITCH.margin }, game.events);
  }

  if (owner && owner.team === 'home' && controlled === owner) {
    if (input.passPressed()) {
      const move = input.moveVector();
      const aim = move.x !== 0 || move.y !== 0
        ? { x: owner.x + move.x * 220, y: owner.y + move.y * 220 }
        : { x: owner.x + TEAMS.home.attackDir * 220, y: owner.y };
      passBall(game.players, game.ball, owner, aim, game.events);
    }
    if (input.shootPressed()) shootBall(game.ball, owner, game.events);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  fpsFrames += 1;
  fpsTime += dt;
  if (fpsTime >= 1) {
    fps = fpsFrames;
    fpsFrames = 0;
    fpsTime = 0;
  }

  sounds.setMuted(input.isMuted());
  game.paused = input.isPaused() && game.phase !== 'menu';

  if (!game.paused) {
    handleActions();
    if (game.phase !== 'menu') updateMatch(game, dt);
    // Squads only move once the whistle blows: during the kick-off
    // countdown both teams hold their shape, so the kick-off taker
    // keeps the ball instead of losing it to a converging press.
    if (game.phase === 'play' || game.phase === 'goal') {
      updateSquads(game, input, dt, game.events);
      stepBall(game.ball, dt);
    }
  }
  drainEvents();
  render(ctx, game, now);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Test hook for scripted play in a headless browser: drive a real goal
// through the match code, or jump the clock to full time. Not part of play.
window.__senja = {
  game,
  state() {
    return {
      phase: game.phase,
      half: game.half,
      clock: Math.round(game.clockSeconds * 10) / 10,
      score: { ...game.score },
      ball: { x: Math.round(game.ball.x), y: Math.round(game.ball.y), z: Math.round(game.ball.z) },
      fps,
    };
  },
  scoreGoal(team) {
    if (game.phase !== 'play') return false;
    game.ball.x = team === 'home' ? PITCH.width + 2 : -2;
    game.ball.y = PITCH.height / 2;
    game.ball.vx = team === 'home' ? 120 : -120;
    game.ball.vy = 0;
    game.ball.z = 0;
    game.ball.lastTouch = team;
    return true;
  },
  skipToFullTime() {
    game.half = 2;
    game.clockSeconds = MATCH.halfSeconds - 0.5;
    if (game.phase !== 'play') game.phase = 'play';
    return true;
  },
  passNow() {
    const owner = game.ballOwner;
    if (!owner) return false;
    return passBall(game.players, game.ball, owner,
      { x: owner.x + 220, y: owner.y }, game.events);
  },
};

requestAnimationFrame(frame);
