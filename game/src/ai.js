// Senja Strikers — the squads and how they think.
// The player controls the home outfielder nearest the ball; everyone else
// runs a small set of jobs: support the carrier, press the carrier, mark a
// man, or guard the goal. Stamina makes sprinting a choice, not a default.

import { PITCH, TEAMS, MATCH, FORMATIONS, AI } from './config.js';
import { clamp, distance, angleTo, moveToward, kickBall, separatePlayers } from './physics.js';

function baseSpeed(role) {
  if (role === 'FW') return 205;
  if (role === 'MF') return 195;
  if (role === 'DF') return 185;
  return 175; // GK
}

export function createSquads() {
  const players = [];
  for (const side of ['home', 'away']) {
    const team = TEAMS[side];
    FORMATIONS[side].forEach((slot, i) => {
      players.push({
        team: side,
        role: slot.role,
        number: i + 1,
        shirt: team.shirt,
        shirtDark: team.shirtDark,
        shorts: team.shorts,
        x: slot.x * PITCH.width,
        y: slot.y * PITCH.height,
        homeX: slot.x * PITCH.width,
        homeY: slot.y * PITCH.height,
        facing: team.attackDir > 0 ? 0 : Math.PI,
        stamina: 100,
        speed: baseSpeed(slot.role),
        moving: false,
        controlled: false,
        tackleClock: 0,
        pressClock: 0,
        passClock: 1.5 + Math.random() * 2,
        shootClock: 1 + Math.random() * 2,
      });
    });
  }
  return players;
}

export function playersOf(players, team) {
  return players.filter((p) => p.team === team);
}

export function nearestPlayer(players, point, team) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (team && p.team !== team) continue;
    const d = distance(p, point);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export function goalCenter(team) {
  // The goal the given team attacks.
  const dir = TEAMS[team].attackDir;
  return {
    x: dir > 0 ? PITCH.width : 0,
    y: PITCH.height / 2,
  };
}

export function ownGoalCenter(team) {
  const dir = TEAMS[team].attackDir;
  return {
    x: dir > 0 ? 0 : PITCH.width,
    y: PITCH.height / 2,
  };
}

// Who has the ball: the nearest player inside trapping range, ball slow enough.
export function ballOwner(players, ball) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    const d = distance(p, ball);
    if (d < MATCH.playerRadius + MATCH.ballRadius + 6 && d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (!best) return null;
  if (Math.hypot(ball.vx, ball.vy) > 420) return null; // too hot to trap
  return best;
}

function supportSpot(player, ball, team) {
  // Teammates spread out ahead of the ball, one making a run behind the line.
  const dir = TEAMS[team].attackDir;
  const ahead = clamp(ball.x + dir * 150, 60, PITCH.width - 60);
  const laneY = player.homeY + (ball.y - PITCH.height / 2) * 0.25;
  if (player.role === 'FW') {
    return { x: clamp(ball.x + dir * 260, 90, PITCH.width - 90), y: clamp(laneY, 70, PITCH.height - 70) };
  }
  if (player.role === 'MF') {
    return { x: clamp(ahead, 80, PITCH.width - 80), y: clamp(laneY, 60, PITCH.height - 60) };
  }
  // Defenders hold a line between the ball and their own goal.
  const own = ownGoalCenter(team);
  return {
    x: clamp(own.x + (ball.x - own.x) * 0.35, 50, PITCH.width - 50),
    y: clamp(player.homeY, 60, PITCH.height - 60),
  };
}

function keeperSpot(player, ball, team) {
  const own = ownGoalCenter(team);
  const depth = 26;
  const y = clamp(ball.y, PITCH.height / 2 - 62, PITCH.height / 2 + 62);
  return { x: own.x === 0 ? depth : PITCH.width - depth, y };
}

function applyStamina(player, sprinting, dt) {
  if (sprinting && player.stamina > 1) {
    player.stamina = Math.max(0, player.stamina - MATCH.sprintDrain * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + MATCH.staminaRegen * dt);
  }
  // A tired player runs slower; fresh legs are worth saving for the break.
  const tired = 0.72 + 0.28 * (player.stamina / 100);
  return player.speed * tired;
}

function stepAIPlayer(player, ball, owner, game, dt) {
  const team = player.team;
  const hasBall = owner === player;
  const teamHasBall = owner && owner.team === team;
  let target;
  let speedScale = 0.92;

  // A loose ball is a scramble: the nearest outfielder of each team chases
  // it, so passes get collected instead of rolling away untouched.
  if (!owner && Math.hypot(ball.vx, ball.vy) > 40 && player.role !== 'GK') {
    const mates = playersOf(game.players, team).filter((p) => p.role !== 'GK');
    const nearest = [...mates].sort((a, b) => distance(a, ball) - distance(b, ball))[0];
    if (nearest === player && distance(player, ball) < AI.looseBallChase) {
      moveToward(player, ball, applyStamina(player, false, dt) * 1.05, dt);
      return;
    }
  }

  if (player.role === 'GK') {
    if (hasBall) {
      // A keeper with the ball distributes it to a defender, never dribbles.
      player.passClock -= dt;
      if (player.passClock <= 0) {
        player.passClock = AI.passCooldown;
        const defenders = playersOf(game.players, team).filter((p) => p.role === 'DF');
        const nearest = [...defenders].sort((a, b) => distance(a, ball) - distance(b, ball))[0];
        if (nearest) passBall(game.players, ball, player, nearest, game.events);
      }
      target = { x: player.homeX, y: player.homeY };
      speedScale = 0.7;
    } else if (teamHasBall) {
      target = { x: player.homeX, y: player.homeY };
      speedScale = 0.7;
    } else {
      target = keeperSpot(player, ball, team);
      // Rush out when a shot is screaming toward this goal.
      const own = ownGoalCenter(team);
      const closing = Math.hypot(ball.vx, ball.vy) > 430
        && distance(ball, own) < 260
        && ((own.x === 0 && ball.vx < 0) || (own.x === PITCH.width && ball.vx > 0));
      if (closing) {
        target = { x: ball.x, y: ball.y };
        speedScale = 1.25;
      }
    }
  } else if (hasBall) {
    // Carry it forward; drift toward the open side of the pitch.
    const dir = TEAMS[team].attackDir;
    const goal = goalCenter(team);
    const openSide = ball.y < PITCH.height / 2 ? 1 : -1;
    target = {
      x: clamp(ball.x + dir * 60, 60, PITCH.width - 60),
      y: clamp(ball.y + openSide * 70, 60, PITCH.height - 60),
    };
    if (Math.abs(goal.y - ball.y) < 120) target.y = goal.y;
    speedScale = 0.9;
    // Shoot when close enough to the goal, pass when a defender is on us.
    player.shootClock -= dt;
    player.passClock -= dt;
    const goalDist = distance(ball, goal);
    const nearestFoe = nearestPlayer(game.players, ball, team === 'home' ? 'away' : 'home');
    if (goalDist < AI.shootRange && player.shootClock <= 0) {
      player.shootClock = AI.shootCooldown;
      shootBall(ball, player, game.events);
      return;
    }
    if (nearestFoe && distance(nearestFoe, ball) < AI.pressDistance && player.passClock <= 0) {
      player.passClock = AI.passCooldown;
      const mates = playersOf(game.players, team).filter((p) => p !== player && p.role !== 'GK');
      const best = [...mates].sort((a, b) => (b.x - player.x) * dir - (a.x - player.x) * dir)[0];
      if (best) {
        passBall(game.players, ball, player, best, game.events);
        return;
      }
    }
  } else if (teamHasBall) {
    target = supportSpot(player, ball, team);
    speedScale = 0.85;
  } else {
    // Defending: the two nearest outfielders press, the rest cover.
    const mates = playersOf(game.players, team).filter((p) => p.role !== 'GK');
    const sorted = [...mates].sort((a, b) => distance(a, ball) - distance(b, ball));
    const pressing = sorted[0] === player || sorted[1] === player;
    if (pressing) {
      target = { x: ball.x, y: ball.y };
      speedScale = 1.0;
    } else {
      const own = ownGoalCenter(team);
      target = {
        x: clamp(own.x + (ball.x - own.x) * 0.45, 50, PITCH.width - 50),
        y: clamp(player.homeY * 0.6 + ball.y * 0.4, 60, PITCH.height - 60),
      };
      speedScale = 0.8;
    }
  }

  const speed = applyStamina(player, false, dt) * speedScale;
  moveToward(player, target, speed, dt);
}

// A fast ball (a shot, not a pass) is blocked by the first body in its way:
// the keeper gets a save, a defender gets a block. The ball deflects away
// and stays loose, so a rebound can be fought over.
function tryBlocks(players, ball, owner, events) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < 620) return;
  for (const p of players) {
    if (p === owner) continue;
    if (distance(p, ball) < MATCH.playerRadius + MATCH.ballRadius) {
      const nx = (ball.x - p.x) / Math.max(1, distance(p, ball));
      const ny = (ball.y - p.y) / Math.max(1, distance(p, ball));
      const dot = ball.vx * nx + ball.vy * ny;
      ball.vx = (ball.vx - 2 * dot * nx) * 0.5;
      ball.vy = (ball.vy - 2 * dot * ny) * 0.5;
      ball.vz = 70;
      ball.lastTouch = p.team;
      events.push({ type: 'block', by: p });
      return;
    }
  }
}

// A defender glued to the carrier for a beat pokes the ball loose.
// No tackles during the kick-off grace period, so the taker can play.
function tryTackles(players, ball, owner, dt, events, graceSeconds) {
  if (!owner || graceSeconds > 0) return;
  for (const p of players) {
    if (p.team === owner.team || p.role === 'GK') continue;
    if (distance(p, ball) < MATCH.playerRadius + MATCH.ballRadius + 4) {
      p.tackleClock += dt;
      if (p.tackleClock > 0.45) {
        p.tackleClock = 0;
        const away = angleTo(p, owner) + Math.PI + (Math.random() - 0.5) * 0.8;
        kickBall(ball, away, 300, 60);
        ball.lastTouch = p.team;
        events.push({ type: 'tackle' });
      }
    } else {
      p.tackleClock = Math.max(0, p.tackleClock - dt);
    }
  }
}

// Pick the teammate the pass should go to: nearest the aim point, with a
// bonus for one ahead of the passer in the pass direction.
export function findPassTarget(players, passer, aim) {
  let best = null;
  let bestScore = Infinity;
  const dir = TEAMS[passer.team].attackDir;
  for (const p of players) {
    if (p.team !== passer.team || p === passer || p.role === 'GK') continue;
    const d = distance(p, aim);
    const forward = (p.x - passer.x) * dir;
    const score = d - Math.max(0, forward) * 0.35;
    if (score < bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

export function passBall(players, ball, passer, aim, events) {
  const target = findPassTarget(players, passer, aim);
  if (!target) return false;
  const lead = {
    x: target.x + (target.x - passer.x) * 0.12,
    y: target.y + (target.y - passer.y) * 0.12,
  };
  const angle = angleTo(ball, lead);
  kickBall(ball, angle, MATCH.passSpeed, 25);
  ball.lastTouch = passer.team;
  events.push({ type: 'pass', from: passer, to: target });
  return true;
}

export function shootBall(ball, shooter, events) {
  const goal = goalCenter(shooter.team);
  const spread = (Math.random() - 0.5) * (PITCH.goalWidth * 0.5);
  const aim = { x: goal.x, y: goal.y + spread };
  const angle = angleTo(ball, aim);
  kickBall(ball, angle, MATCH.shotSpeed, 150);
  ball.lastTouch = shooter.team;
  events.push({ type: 'shoot', from: shooter });
}

export function updateSquads(game, input, dt, events) {
  const { players, ball } = game;
  // Possession is sticky: once a player owns the ball they keep it until
  // they pass, shoot, or are tackled. A nearby opponent running through
  // cannot steal it by proximity alone — only a loose ball can be picked up.
  let owner = game.ballOwner || null;
  if (owner && Math.hypot(ball.vx, ball.vy) > 60) owner = null;
  if (owner && distance(owner, ball) > 45) owner = null;
  if (!owner) owner = ballOwner(players, ball);
  game.ballOwner = owner;

  // The player controls the home outfielder nearest the ball.
  const homeField = playersOf(players, 'home').filter((p) => p.role !== 'GK');
  const controlled = nearestPlayer(homeField, ball, 'home');
  for (const p of players) p.controlled = p === controlled;

  if (game.phase === 'play' && controlled) {
    const move = input.moveVector();
    const sprinting = input.isSprinting() && (move.x !== 0 || move.y !== 0);
    const speed = applyStamina(controlled, sprinting, dt)
      * (sprinting ? MATCH.sprintSpeed : 1);
    controlled.x = clamp(controlled.x + move.x * speed * dt, MATCH.playerRadius, PITCH.width - MATCH.playerRadius);
    controlled.y = clamp(controlled.y + move.y * speed * dt, MATCH.playerRadius, PITCH.height - MATCH.playerRadius);
    if (move.x !== 0 || move.y !== 0) {
      controlled.facing = Math.atan2(move.y, move.x);
      controlled.moving = true;
    } else {
      controlled.moving = false;
    }
  }

  for (const p of players) {
    if (p.controlled) continue;
    stepAIPlayer(p, ball, owner, game, dt);
  }

  // Keep the pack from stacking on one spot.
  separatePlayers(players);

  tryTackles(players, ball, owner, dt, events, game.graceSeconds);
  tryBlocks(players, ball, owner, events);

  // The ball rides with its owner, a step ahead of their feet. A ball that
  // was just kicked, tackled or blocked is loose until someone traps it.
  let ownerNow = game.ballOwner;
  if (ownerNow && Math.hypot(ball.vx, ball.vy) > 60) ownerNow = null;
  if (ownerNow && distance(ownerNow, ball) > 45) ownerNow = null;
  if (!ownerNow) ownerNow = ballOwner(players, ball);
  game.ballOwner = ownerNow;
  if (ownerNow && Math.hypot(ball.vx, ball.vy) < 60) {
    const ahead = 16;
    ball.x = ownerNow.x + Math.cos(ownerNow.facing) * ahead;
    ball.y = ownerNow.y + Math.sin(ownerNow.facing) * ahead;
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.vz = 0;
  }
  return ownerNow;
}
