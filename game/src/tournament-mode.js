// 8-team Piala Nusantara knockout tournament bracket & AI match simulator.
import { TEAMS, createRng, getTeamById } from './teams-data.js';

const makeFixture = (id, home, away) => ({ id, home, away, homeScore: null, awayScore: null, penalties: null, winner: null, played: false, goals: [] });

export function createTournament(playerTeamId, seed = 1) {
  const rng = createRng(seed);
  const playerTeam = getTeamById(playerTeamId);
  const others = TEAMS.filter((t) => t.id !== playerTeam.id);
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  const s = [playerTeam, ...others];
  return {
    playerTeamId: playerTeam.id, roundIndex: 0,
    rounds: [
      [makeFixture('QF1', s[0], s[1]), makeFixture('QF2', s[2], s[3]), makeFixture('QF3', s[4], s[5]), makeFixture('QF4', s[6], s[7])],
      [makeFixture('SF1', null, null), makeFixture('SF2', null, null)],
      [makeFixture('FINAL', null, null)],
    ],
    champion: null, runnerUp: null, playerEliminated: false,
    topScorer: { name: playerTeam.players[9].name, teamShort: playerTeam.shortName, goals: 0 },
    scorerTable: {}, rng,
  };
}

export function getRoundName(idx) {
  return ['PEREMPAT FINAL', 'SEMIFINAL', 'FINAL PIALA NUSANTARA', 'JUARA PIALA NUSANTARA'][idx] || 'TURNAMEN';
}

export function getCurrentPlayerFixture(t) {
  if (!t || t.roundIndex > 2 || t.playerEliminated) return null;
  return t.rounds[t.roundIndex].find((f) => !f.played && f.home && f.away && (f.home.id === t.playerTeamId || f.away.id === t.playerTeamId)) || null;
}

export function simulateAIMatch(f, rng) {
  const diff = (f.home.ratings.overall - f.away.ratings.overall) * 0.04;
  let hs = Math.min(4, Math.max(0, Math.round(rng() * 2.6 + Math.max(0, diff))));
  let as = Math.min(4, Math.max(0, Math.round(rng() * 2.4 + Math.max(0, -diff))));
  let pen = null, win = hs > as ? f.home : as > hs ? f.away : null;
  if (!win) {
    let pH = 3 + Math.floor(rng() * 3), pA = 3 + Math.floor(rng() * 3);
    if (pH === pA) (rng() + diff * 0.5 >= 0.5 ? pH++ : pA++);
    pen = [pH, pA]; win = pH > pA ? f.home : f.away;
  }
  const goals = [];
  const addGoals = (team, count) => {
    const pool = team.players.filter((p) => p.role === 'FW' || p.role === 'MF');
    for (let i = 0; i < count; i++) goals.push({ scorerName: pool[Math.floor(rng() * pool.length)].name, teamShort: team.shortName, minute: 8 + Math.floor(rng() * 80) });
  };
  addGoals(f.home, hs); addGoals(f.away, as);
  Object.assign(f, { homeScore: hs, awayScore: as, penalties: pen, winner: win, played: true, goals });
  return f;
}

function recordScorers(t, goals) {
  for (const g of goals) {
    const k = `${g.scorerName}|${g.teamShort || ''}`;
    t.scorerTable[k] = (t.scorerTable[k] || 0) + 1;
    if (t.scorerTable[k] > t.topScorer.goals) t.topScorer = { name: g.scorerName, teamShort: g.teamShort || '', goals: t.scorerTable[k] };
  }
}

export function completePlayerFixture(t, match) {
  const f = getCurrentPlayerFixture(t);
  if (!f) return;
  const isHome = f.home.id === t.playerTeamId;
  const hs = isHome ? match.score[0] : match.score[1], as = isHome ? match.score[1] : match.score[0];
  const pen = match.shootout ? (isHome ? [match.shootout.score[0], match.shootout.score[1]] : [match.shootout.score[1], match.shootout.score[0]]) : null;
  const win = hs !== as ? (hs > as ? f.home : f.away) : (pen && pen[1] > pen[0] ? f.away : f.home);
  Object.assign(f, { homeScore: hs, awayScore: as, penalties: pen, winner: win, played: true, goals: match.stats.goals.map((g) => ({ scorerName: g.scorerName, teamShort: match.teams[g.teamIndex].shortName, minute: g.minute })) });
  recordScorers(t, f.goals);
  for (const o of t.rounds[t.roundIndex]) if (!o.played && o.home && o.away) { simulateAIMatch(o, t.rng); recordScorers(t, o.goals); }
  if (win.id !== t.playerTeamId) t.playerEliminated = true;
  advanceBracketRound(t);
}

export function advanceBracketRound(t) {
  const cur = t.rounds[t.roundIndex];
  if (!cur.every((f) => f.played)) return;
  if (t.roundIndex === 0) {
    t.rounds[1][0].home = cur[0].winner; t.rounds[1][0].away = cur[1].winner;
    t.rounds[1][1].home = cur[2].winner; t.rounds[1][1].away = cur[3].winner;
    t.roundIndex = 1;
  } else if (t.roundIndex === 1) {
    t.rounds[2][0].home = cur[0].winner; t.rounds[2][0].away = cur[1].winner;
    t.roundIndex = 2;
  } else if (t.roundIndex === 2) {
    t.champion = cur[0].winner; t.runnerUp = cur[0].winner === cur[0].home ? cur[0].away : cur[0].home;
    t.roundIndex = 3;
  }
  if (t.playerEliminated && t.roundIndex <= 2) {
    for (const f of t.rounds[t.roundIndex]) if (!f.played && f.home && f.away) { simulateAIMatch(f, t.rng); recordScorers(t, f.goals); }
    advanceBracketRound(t);
  }
}

export function buildCompletedDemoTournament(championTeamId = 'garuda-jakarta', seed = 1) {
  const t = createTournament(championTeamId, seed);
  [[2, 0], [1, 2], [3, 1], [1, 1]].forEach(([h, a], i) => {
    const f = t.rounds[0][i];
    Object.assign(f, { homeScore: h, awayScore: a, penalties: h === a ? [5, 4] : null, winner: h >= a ? f.home : f.away, played: true });
  });
  advanceBracketRound(t);
  Object.assign(t.rounds[1][0], { homeScore: 2, awayScore: 1, winner: t.rounds[1][0].home, played: true });
  Object.assign(t.rounds[1][1], { homeScore: 2, awayScore: 0, winner: t.rounds[1][1].home, played: true });
  advanceBracketRound(t);
  Object.assign(t.rounds[2][0], { homeScore: 3, awayScore: 1, winner: t.rounds[2][0].home, played: true });
  advanceBracketRound(t);
  t.topScorer = { name: t.champion.players[9].name, teamShort: t.champion.shortName, goals: 5 };
  return t;
}
