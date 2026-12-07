// Senja Strikers — ball physics and movement helpers.
// The ball has a 2D position plus a height (z) so shots can rise and fall;
// its shadow stays on the grass and shrinks as the ball climbs.

import { PITCH, MATCH } from './config.js';

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function angleTo(from, to) {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

export function createBall() {
  return {
    x: PITCH.width / 2,
    y: PITCH.height / 2,
    z: 0,
    vz: 0,
    vx: 0,
    vy: 0,
    spin: 0,
    lastTouch: 'home',
    rolling: false,
  };
}

export function resetBallToCenter(ball) {
  ball.x = PITCH.width / 2;
  ball.y = PITCH.height / 2;
  ball.z = 0;
  ball.vz = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.spin = 0;
  ball.rolling = false;
}

// One physics step: friction on the grass, gravity on height, goal-line posts.
export function stepBall(ball, dt) {
  const groundFriction = ball.z > 1 ? 0.12 : 0.9;
  const decay = Math.exp(-groundFriction * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;

  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 620 * dt; // gravity, in pitch units per second squared
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = -ball.vz * 0.32; // a small bounce, then it settles
      if (Math.abs(ball.vz) < 40) ball.vz = 0;
    }
  }

  // Keep the ball inside the pitch, except through the goal mouths.
  const inGoalMouth = (ball.y > PITCH.height / 2 - PITCH.goalWidth / 2)
    && (ball.y < PITCH.height / 2 + PITCH.goalWidth / 2);
  if (ball.x < MATCH.ballRadius && !inGoalMouth) {
    ball.x = MATCH.ballRadius;
    ball.vx = Math.abs(ball.vx) * 0.45;
  }
  if (ball.x > PITCH.width - MATCH.ballRadius && !inGoalMouth) {
    ball.x = PITCH.width - MATCH.ballRadius;
    ball.vx = -Math.abs(ball.vx) * 0.45;
  }
  if (ball.y < MATCH.ballRadius) {
    ball.y = MATCH.ballRadius;
    ball.vy = Math.abs(ball.vy) * 0.45;
  }
  if (ball.y > PITCH.height - MATCH.ballRadius) {
    ball.y = PITCH.height - MATCH.ballRadius;
    ball.vy = -Math.abs(ball.vy) * 0.45;
  }
  ball.rolling = Math.hypot(ball.vx, ball.vy) > 20;
}

export function kickBall(ball, angle, speed, lift) {
  const capped = Math.min(speed, MATCH.maxBallSpeed);
  ball.vx = Math.cos(angle) * capped;
  ball.vy = Math.sin(angle) * capped;
  ball.vz = lift;
  ball.rolling = true;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

// Move a player toward a target point at a capped speed, with soft arrival.
// Players never leave the pitch, whatever they are chasing.
export function moveToward(player, target, speed, dt) {
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) return;
  const step = Math.min(dist, speed * dt);
  player.x = clamp(player.x + (dx / dist) * step, MATCH.playerRadius, PITCH.width - MATCH.playerRadius);
  player.y = clamp(player.y + (dy / dist) * step, MATCH.playerRadius, PITCH.height - MATCH.playerRadius);
  player.facing = Math.atan2(dy, dx);
  player.moving = step > 0.5;
}

// Push two overlapping players apart so the pack never stacks on one spot.
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = MATCH.playerRadius * 2 - 2;
      if (dist > 0.01 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x = clamp(a.x - nx * push, MATCH.playerRadius, PITCH.width - MATCH.playerRadius);
        a.y = clamp(a.y - ny * push, MATCH.playerRadius, PITCH.height - MATCH.playerRadius);
        b.x = clamp(b.x + nx * push, MATCH.playerRadius, PITCH.width - MATCH.playerRadius);
        b.y = clamp(b.y + ny * push, MATCH.playerRadius, PITCH.height - MATCH.playerRadius);
      }
    }
  }
}
