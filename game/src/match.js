// Senja Strikers — the match itself: clock, score, phases and restarts.
// Phases: menu -> kickoff -> play -> goal -> play ... -> halftime -> play
// -> fulltime. The clock only runs while the ball is in play.

import { PITCH, MATCH } from './config.js';
import { createBall, resetBallToCenter } from './physics.js';
import { createSquads } from './ai.js';

export function createMatch() {
  return {
    phase: 'menu', // menu | kickoff | play | goal | halftime | fulltime
    phaseMs: 0,
    half: 1,
    clockSeconds: 0,
    score: { home: 0, away: 0 },
    lastGoal: null, // 'home' | 'away' | null
    goalScorer: null,
    players: createSquads(),
    ball: createBall(),
    ballOwner: null, // the player currently carrying the ball, if any
    events: [], // sounds and banners the loop drains each frame
    crowdExcitement: 0,
    graceSeconds: 0, // no tackles right after a kick-off: let the taker play
    message: '',
  };
}

export function startMatch(game) {
  game.score = { home: 0, away: 0 };
  game.half = 1;
  game.clockSeconds = 0;
  game.lastGoal = null;
  game.goalScorer = null;
  game.players = createSquads();
  game.ball = createBall();
  game.crowdExcitement = 0;
  beginKickoff(game);
}

export function beginKickoff(game) {
  resetBallToCenter(game.ball);
  game.ballOwner = null;
  // Both teams jog back to their shape for the restart.
  for (const p of game.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.facing = p.team === 'home' ? 0 : Math.PI;
    p.tackleClock = 0;
  }
  game.phase = 'kickoff';
  game.phaseMs = 0;
  game.graceSeconds = 2.5;
  game.message = game.half === 1 ? 'KICK OFF' : 'SECOND HALF';
}

function goalLineCrossed(game) {
  const { ball } = game;
  const mouthTop = PITCH.height / 2 - PITCH.goalWidth / 2;
  const mouthBottom = PITCH.height / 2 + PITCH.goalWidth / 2;
  const inMouth = ball.y > mouthTop && ball.y < mouthBottom && ball.z < 26;
  if (!inMouth) return null;
  if (ball.x < -6) return 'away'; // ball crossed the left line: away attacked it
  if (ball.x > PITCH.width + 6) return 'home';
  return null;
}

function ballOutOfPlay(game) {
  const { ball } = game;
  return ball.x < -MATCH.ballRadius - 30 || ball.x > PITCH.width + MATCH.ballRadius + 30
    || ball.y < -MATCH.ballRadius - 30 || ball.y > PITCH.height + MATCH.ballRadius + 30;
}

function restartAfterOut(game) {
  // Simple restart: the team that did not touch it last takes a kick-in
  // from the nearest touchline spot, ball placed back inside the pitch.
  const { ball } = game;
  ball.x = Math.max(MATCH.ballRadius + 4, Math.min(PITCH.width - MATCH.ballRadius - 4, ball.x));
  ball.y = Math.max(MATCH.ballRadius + 4, Math.min(PITCH.height - MATCH.ballRadius - 4, ball.y));
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.z = 0;
  game.events.push({ type: 'whistle', blasts: 1 });
}

function endHalf(game) {
  if (game.half === 1) {
    game.half = 2;
    game.clockSeconds = 0;
    game.phase = 'halftime';
    game.phaseMs = 0;
    game.events.push({ type: 'whistle', blasts: 2 });
    game.events.push({ type: 'halftime' });
  } else {
    game.phase = 'fulltime';
    game.phaseMs = 0;
    game.events.push({ type: 'whistle', blasts: 3 });
    game.events.push({ type: 'fulltime' });
  }
}

// Advance the match clock and phases. Returns nothing; the loop reads
// game.events afterwards and plays the sounds.
export function updateMatch(game, dt) {
  game.phaseMs += dt * 1000;

  if (game.phase === 'kickoff' && game.phaseMs >= MATCH.kickoffCountdownMs) {
    game.phase = 'play';
    game.phaseMs = 0;
    game.events.push({ type: 'whistle', blasts: 1 });
  }

  if (game.phase === 'play') {
    game.clockSeconds += dt;
    game.graceSeconds = Math.max(0, game.graceSeconds - dt);
    if (game.clockSeconds >= MATCH.halfSeconds) {
      game.clockSeconds = MATCH.halfSeconds;
      endHalf(game);
      return;
    }
    const scorer = goalLineCrossed(game);
    if (scorer) {
      game.score[scorer] += 1;
      game.lastGoal = scorer;
      game.phase = 'goal';
      game.phaseMs = 0;
      game.crowdExcitement = 1;
      game.events.push({ type: 'goal', team: scorer });
      game.events.push({ type: 'whistle', blasts: 1 });
      return;
    }
    if (ballOutOfPlay(game)) restartAfterOut(game);
  }

  if (game.phase === 'goal' && game.phaseMs >= MATCH.goalCelebrationMs) {
    game.crowdExcitement = 0;
    beginKickoff(game);
  }

  if (game.phase === 'halftime' && game.phaseMs >= MATCH.halfTimeMs) {
    game.players = createSquads();
    beginKickoff(game);
  }
}

export function clockText(game) {
  const total = Math.floor(game.clockSeconds);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  const halfLabel = game.phase === 'fulltime' ? 'FT' : `${game.half}H`;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} ${halfLabel}`;
}

export function resultText(game) {
  if (game.score.home > game.score.away) return 'SENJA FC WIN THE DERBY!';
  if (game.score.away > game.score.home) return 'LAWU UTD TAKE IT!';
  return "DEAD LEVEL — HONOURS SHARED";
}
