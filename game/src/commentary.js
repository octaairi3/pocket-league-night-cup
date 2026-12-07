// Live commentary: a broadcast ticker that narrates the match as it happens,
// plus a momentum meter fed by shots, saves and territory.
import { HOME, AWAY } from './config.js';
import { clamp, displayClock } from './world.js';

const LINES = {
  kickoff: ['Under the floodlights, the Night Cup is under way.', 'A packed ground, two proud kits, one cup.'],
  goalHome: ['GOAL! The Comets strike and the red end erupts!', 'Clinical! Comets finish the move they shaped.'],
  goalAway: ['Goal for the Waves — the blue end is bouncing.', 'The Waves punish the space in behind.'],
  save: ['What a save! Fingertips round the post!', 'The keeper reads it all the way.'],
  post: ['Off the woodwork! Inches from glory.', 'The post is still shaking.'],
  foul: ['A late one — the referee reaches for the whistle.', 'Too eager in the tackle there.'],
  penalty: ['PENALTY! The referee points to the spot!', 'Drama under the lights — a penalty kick.'],
  tackle: ['Won back cleanly — the press pays off.', 'A crunching challenge turns the ball over.'],
  halftime: ['Half time in the Night Cup. Time to regroup.', 'The coaches earn their money now.'],
  goldenGoal: ['Golden goal — the next strike lifts the cup!', 'One goal from glory, both benches on their feet.'],
  fulltime: ['Full time! The Night Cup has its winner.', 'The whistle goes — scenes at the final whistle.'],
  press: ['The press is hunting in pairs now.', 'No time on the ball — the squeeze is on.'],
  counter: ['The break is on! Numbers pouring forward!', 'One pass and the whole ground holds its breath.'],
};

function teamName(team) {
  return team === 'home' ? HOME.name : AWAY.name;
}

export function commentaryForEvent(match, ev) {
  const pick = (list) => list[Math.floor(match.rng.next() * list.length)];
  switch (ev.type) {
    case 'goal': return pick(ev.team === 'home' ? LINES.goalHome : LINES.goalAway);
    case 'save': return pick(LINES.save);
    case 'post': return pick(LINES.post);
    case 'foul': return pick(LINES.foul);
    case 'penalty': return pick(LINES.penalty);
    case 'tackle': return pick(LINES.tackle);
    case 'fulltime': return pick(LINES.fulltime);
    case 'whistle': return ev.long ? pick(LINES.halftime) : null;
    case 'kick': return ev.power > 0.72 ? 'Struck with real venom!' : null;
    default: return null;
  }
}

export function updateCommentary(match, dt) {
  if (!match.ticker) match.ticker = { text: LINES.kickoff[0], t: 4 };
  match.ticker.t -= dt;
  for (const ev of match.events) {
    const line = commentaryForEvent(match, ev);
    if (line) match.ticker = { text: `${displayClock(match)}  ${line}`, t: 4.2 };
  }
  if (match.ticker.t <= 0) {
    const owner = match.ball.owner ? match.players.find((p) => p.id === match.ball.owner) : null;
    const text = owner
      ? `${teamName(owner.team)} shaping the move — patience, then the killer pass.`
      : 'The ball breaks loose in midfield — who wants it more?';
    match.ticker = { text: `${displayClock(match)}  ${text}`, t: 5 };
  }
}

export function momentum(match) {
  // Recent shots and territory tilt the meter; it drifts back to level over time.
  const h = match.stats.home, a = match.stats.away;
  const shotEdge = (h.shots + h.onTarget * 1.6) - (a.shots + a.onTarget * 1.6);
  const terr = (h.possession - a.possession) / Math.max(20, h.possession + a.possession);
  return clamp(0.5 + shotEdge * 0.03 + terr * 0.22 + (match.score.home - match.score.away) * 0.05, 0.04, 0.96);
}
