// Core 11-vs-11 match physics, player control, rules, replays, confetti, and penalty practice.
import {
  PITCH_W, PITCH_H, GOAL_W, GOAL_DEPTH, GOAL_HEIGHT, PENALTY_AREA_W, PENALTY_AREA_H,
  PENALTY_SPOT_DIST, DIFFICULTIES, createRng,
} from './teams-data.js';
import {
  setupKickoff, setupSetPiece, checkOffsideOnPass, updateSetPiece,
  setupPenaltyShootout, stepPenaltyShootout, launchPenaltyShot, stepPenaltyFlight, getHomeBasePos,
} from './set-pieces.js';
import { updateAllPlayersAI, movePlayerToward, findNearestPlayers } from './player-ai.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createMatchState(homeTeam, awayTeam, settings, opts = {}) {
  const rng = createRng(opts.seed ?? Date.now());
  const match = {
    teams: [homeTeam, awayTeam], score: [0, 0], clockMinutes: 0, half: 1,
    halfDurationReal: (settings.halfLengthMin || 2) * 60, phase: 'kickoff', phaseTimer: 0,
    mode: opts.mode || 'quick', knockout: Boolean(opts.knockout),
    settings: { ...settings }, diff: DIFFICULTIES[settings.difficulty] || DIFFICULTIES.normal, rng,
    attackDir: [1, -1], players: [], activePlayerId: 9,
    ball: { x: PITCH_W * 0.5, y: PITCH_H * 0.5, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, ownerId: null, lastTouchTeam: 0, lastTouchPlayerId: null, prevTouchPlayerId: null, offsidePending: null, stuckTimer: 0, trail: [] },
    setPiece: null, shootout: null, shotCharge: { active: false, value: 0 },
    lowerThird: null, goalOverlay: null, bannerText: null, netRipple: [0, 0], crowdJump: 0, confetti: [],
    rainDrops: Array.from({ length: 140 }, () => ({ x: rng() * 1280, y: rng() * 720, len: 10 + rng() * 12, speed: 520 + rng() * 240, splash: rng() })),
    replayBuffer: [], replayTick: 0, replay: { active: false, frames: [], index: 0 },
    camera: { x: PITCH_W * 0.5, y: PITCH_H * 0.5, zoom: 1 },
    stats: { possession: [0.5, 0.5], possessionTicks: [1, 1], shots: [0, 0], shotsOnTarget: [0, 0], passesAttempted: [0, 0], passesCompleted: [0, 0], fouls: [0, 0], yellowCards: [0, 0], redCards: [0, 0], corners: [0, 0], offsides: [0, 0], saves: [0, 0], goals: [] },
  };
  let pid = 0;
  for (let t = 0; t < 2; t++) {
    for (let s = 0; s < 11; s++) {
      const e = { ...match.teams[t].players[s], id: pid++, teamIndex: t, slotIndex: s, x: 0, y: 0, vx: 0, vy: 0, facing: t ? Math.PI : 0, homeX: 0, homeY: 0, stamina: 100, sprint: false, animPhase: rng() * 6.28, tackleTimer: 0, tackleCooldown: 0, stunTimer: 0, kickCooldown: 0, diveTimer: 0, diveDir: 1, yellowCards: 0, sentOff: false, cardBadgeTimer: 0, cardBadgeColor: null, aiThinkTimer: 0.25 + rng() * 0.25 };
      const b = getHomeBasePos(match, e); e.x = e.homeX = b.x; e.y = e.homeY = b.y;
      match.players.push(e);
    }
  }
  return match;
}

export function spawnConfetti(m, c1, c2, n = 120) {
  const pal = [c1, c2, '#facc15', '#fff', '#38bdf8'];
  for (let i = 0; i < n; i++) m.confetti.push({ x: m.rng() * 1280, y: -20 - m.rng() * 200, vx: (m.rng() - 0.5) * 140, vy: 90 + m.rng() * 190, color: pal[Math.floor(m.rng() * pal.length)], size: 5 + m.rng() * 6, rot: m.rng() * 6.28, vrot: (m.rng() - 0.5) * 9, life: 4.5 + m.rng() * 2.5 });
}

export function kickBallToward(m, p, tx, ty, pwr = 0.65, vz = 60, isShot = false) {
  const b = m.ball, dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1;
  const spd = (220 + pwr * 395) * (m.settings.weather === 'rain' ? 1.07 : 1);
  Object.assign(b, { ownerId: null, vx: (dx / d) * spd, vy: (dy / d) * spd, vz, spin: (m.rng() - 0.5) * (isShot ? 110 : 45), prevTouchPlayerId: b.lastTouchPlayerId, lastTouchPlayerId: p.id, lastTouchTeam: p.teamIndex, stuckTimer: 0 });
  p.kickCooldown = 0.24; p.facing = Math.atan2(dy, dx);
  if (isShot) {
    m.stats.shots[p.teamIndex]++;
    const tG = ((m.attackDir[p.teamIndex] === 1 ? PITCH_W : 0) - b.x) / (Math.abs(b.vx) > 1 ? b.vx : 1);
    if (tG > 0 && tG < 3 && Math.abs(b.y + b.vy * tG - PITCH_H * 0.5) < GOAL_W * 0.56) m.stats.shotsOnTarget[p.teamIndex]++;
  }
}

export function setLowerThird(m, p, badge = 'PENGUASAAN') {
  if (p) m.lowerThird = { title: `${p.number} · ${p.name}`, subtitle: `${m.teams[p.teamIndex].name} · ${p.role}`, teamIndex: p.teamIndex, badge, timer: 3 };
}

export function createMatchHelpers(audio, comm) {
  function applyPass(m, passer, target, thru = false) {
    const dir = m.attackDir[passer.teamIndex];
    const lx = target.x + target.vx * (thru ? 0.52 : 0.22) + (thru ? dir * 48 : 0), ly = target.y + target.vy * (thru ? 0.42 : 0.18);
    const d = Math.hypot(lx - passer.x, ly - passer.y), sp = (1 - passer.passing / 100) * 28;
    m.ball.offsidePending = checkOffsideOnPass(m, passer, target) ? { teamIndex: passer.teamIndex } : null;
    m.stats.passesAttempted[passer.teamIndex]++;
    kickBallToward(m, passer, clamp(lx + (m.rng() - 0.5) * sp, 16, PITCH_W - 16), clamp(ly + (m.rng() - 0.5) * sp, 16, PITCH_H - 16), clamp(d / 360, 0.34, thru ? 0.84 : 0.72), d > 230 ? 115 : 22, false);
    audio?.playPass();
    if (comm && (thru || m.rng() < 0.28)) comm.say(thru ? 'throughPass' : 'pass', { player: passer.name, team: m.teams[passer.teamIndex].name }, { priority: thru ? 2 : 1 });
  }
  function applyShot(m, sh, tx, ty, pwr = 0.8) {
    kickBallToward(m, sh, tx, ty + (m.rng() - 0.5) * (1 - sh.shooting / 100) * 34, clamp(pwr, 0.45, 1), 55 + pwr * 125, true);
    m.ball.offsidePending = null; audio?.playKick(pwr);
    comm?.say('shot', { player: sh.name, team: m.teams[sh.teamIndex].name }, { priority: 2 });
  }
  function attemptTackle(m, tk, slide = false) {
    if (tk.tackleCooldown > 0 || tk.stunTimer > 0) return;
    tk.tackleCooldown = slide ? 1.15 : 0.65; tk.tackleTimer = slide ? 0.34 : 0.16;
    const b = m.ball, a = Math.atan2(b.y - tk.y, b.x - tk.x), spd = slide ? 265 : 165;
    tk.facing = a; tk.vx = Math.cos(a) * spd; tk.vy = Math.sin(a) * spd;
    const own = b.ownerId !== null ? m.players[b.ownerId] : null;
    if (!own || own.teamIndex === tk.teamIndex || Math.hypot(b.x - tk.x, b.y - tk.y) >= (slide ? 42 : 28)) return;
    const behind = Math.cos(tk.facing - own.facing) > 0.35;
    if (m.rng() < (slide ? 0.26 : 0.08) * (behind ? 1.65 : 0.8) * (1.28 - tk.defending * 0.005)) {
      m.stats.fouls[tk.teamIndex]++; own.stunTimer = 0.55; tk.stunTimer = 0.4;
      const ft = tk.teamIndex, ot = 1 - ft, od = m.attackDir[ot];
      const inBox = (od === 1 ? own.x > PITCH_W - PENALTY_AREA_W : own.x < PENALTY_AREA_W) && Math.abs(own.y - PITCH_H * 0.5) < PENALTY_AREA_H * 0.5;
      if (slide && (behind || inBox || m.rng() < 0.45)) {
        const red = tk.yellowCards >= 1 || (behind && m.rng() < 0.14);
        tk.yellowCards = red ? 2 : 1; tk.sentOff = red; tk.cardBadgeColor = red ? 'red' : 'yellow'; tk.cardBadgeTimer = 3.1;
        m.stats[red ? 'redCards' : 'yellowCards'][ft]++;
        comm?.say(red ? 'redCard' : 'yellowCard', { player: tk.name, team: m.teams[ft].name }, { priority: 3 });
      } else comm?.say('foul', { player: tk.name }, { priority: 2 });
      setupSetPiece(m, inBox ? 'penalty' : 'free_kick', ot, own.x, own.y, audio, comm); return;
    }
    b.ownerId = tk.id; b.lastTouchPlayerId = tk.id; b.lastTouchTeam = tk.teamIndex;
    own.stunTimer = slide ? 0.5 : 0.3; own.kickCooldown = 0.4; setLowerThird(m, tk, 'REBUT BOLA'); audio?.playPass();
    if (comm && m.rng() < 0.45) comm.say('tackle', { player: tk.name }, { priority: 1 });
    if (tk.teamIndex === 0 && m.mode !== 'watch') m.activePlayerId = tk.id;
  }
  return { kickBallToward, applyPass, applyShot, attemptTackle };
}

function updateHumanPlayer(m, dt, act, wClick, h) {
  if (m.mode === 'watch' || !act) return;
  let p = m.players[m.activePlayerId];
  if (!p || p.sentOff || p.teamIndex !== 0) { p = findNearestPlayers(m.players, m.ball.x, m.ball.y, 0, 1, true)[0]; if (!p) return; m.activePlayerId = p.id; }
  if (act.switchPressed && m.ball.ownerId !== p.id) { const n = findNearestPlayers(m.players, m.ball.x, m.ball.y, 0, 3, true); p = n.find((q) => q.id !== p.id) || n[0] || p; m.activePlayerId = p.id; }
  const own = m.ball.ownerId !== null ? m.players[m.ball.ownerId] : null;
  if (own && own.teamIndex === 0 && own.role !== 'GK') { m.activePlayerId = own.id; p = own; }
  if (p.stunTimer > 0) { p.stunTimer = Math.max(0, p.stunTimer - dt); return; }
  if (p.tackleTimer > 0) { p.tackleTimer = Math.max(0, p.tackleTimer - dt); p.x = clamp(p.x + p.vx * dt, 10, PITCH_W - 10); p.y = clamp(p.y + p.vy * dt, 10, PITCH_H - 10); p.vx *= 0.91; p.vy *= 0.91; return; }

  const hasB = m.ball.ownerId === p.id;
  if (Math.abs(act.dx) > 0.05 || Math.abs(act.dy) > 0.05) movePlayerToward(p, p.x + act.dx * 120, p.y + act.dy * 120, dt, (128 + p.pace * 0.82) * (hasB ? 0.94 : 1.02), act.sprint);
  else { p.vx *= 0.72; p.vy *= 0.72; p.sprint = false; p.stamina = Math.min(100, p.stamina + 9.5 * dt); }

  if (!hasB) { m.shotCharge.active = false; m.shotCharge.value = 0; if (act.passPressed) h.attemptTackle(m, p, false); else if (act.shootPressed) h.attemptTackle(m, p, true); return; }
  if (wClick) {
    const t = findNearestPlayers(m.players, wClick.x, wClick.y, 0, 1, false).find((q) => q !== p && Math.hypot(q.x - wClick.x, q.y - wClick.y) < 130);
    if (t) h.applyPass(m, p, t, false); else { m.stats.passesAttempted[0]++; kickBallToward(m, p, wClick.x, wClick.y, 0.58, 30, false); }
    m.shotCharge.active = false; m.shotCharge.value = 0; return;
  }
  if (act.passPressed || act.throughPressed) {
    const l = Math.hypot(act.dx, act.dy), ax = l > 0.15 ? act.dx / l : Math.cos(p.facing), ay = l > 0.15 ? act.dy / l : Math.sin(p.facing);
    let best = null, bs = -Infinity;
    for (const q of m.players) {
      if (q.sentOff || q.teamIndex !== 0 || q === p) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < 30 || d > 480) continue;
      const dot = ((q.x - p.x) * ax + (q.y - p.y) * ay) / d;
      if (dot > -0.1 && dot * 220 - d * 0.25 > bs) { bs = dot * 220 - d * 0.25; best = q; }
    }
    if (best) { h.applyPass(m, p, best, act.throughPressed); m.activePlayerId = best.id; }
    else { m.stats.passesAttempted[0]++; kickBallToward(m, p, p.x + ax * 200, p.y + ay * 200, 0.56, 28, false); }
    m.shotCharge.active = false; m.shotCharge.value = 0; return;
  }
  if (act.shootHeld) { m.shotCharge.active = true; m.shotCharge.value = clamp(m.shotCharge.value + dt * 1.25, 0.18, 1); }
  else if (m.shotCharge.active || act.shootReleased) { h.applyShot(m, p, m.attackDir[0] === 1 ? PITCH_W : 0, PITCH_H * 0.5 + act.dy * GOAL_W * 0.52, Math.max(0.45, m.shotCharge.value)); m.shotCharge.active = false; m.shotCharge.value = 0; }
}

function updateBallPhysics(m, dt, audio, comm) {
  const b = m.ball;
  if (b.ownerId !== null) {
    const o = m.players[b.ownerId];
    if (!o || o.sentOff) b.ownerId = null;
    else {
      Object.assign(b, { x: clamp(o.x + Math.cos(o.facing) * 11.5, 6, PITCH_W - 6), y: clamp(o.y + Math.sin(o.facing) * 11.5, 6, PITCH_H - 6), z: 0, vx: o.vx, vy: o.vy, vz: 0, spin: 0, stuckTimer: 0, trail: [] });
      m.stats.possessionTicks[o.teamIndex]++;
      m.stats.possession[0] = m.stats.possessionTicks[0] / (m.stats.possessionTicks[0] + m.stats.possessionTicks[1]);
      m.stats.possession[1] = 1 - m.stats.possession[0]; return;
    }
  }
  const spd = Math.hypot(b.vx, b.vy);
  if (spd > 40 && Math.abs(b.spin) > 1) { b.vx += (-b.vy / spd) * b.spin * dt; b.vy += (b.vx / spd) * b.spin * dt; b.spin *= Math.pow(0.45, dt); }
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (b.z > 0) { b.vz -= 340 * dt; const d = Math.pow(0.84, dt); b.vx *= d; b.vy *= d; }
  else { b.z = 0; b.vz = b.vz < -45 ? -b.vz * 0.48 : 0; const d = Math.pow(m.settings.weather === 'rain' ? 0.44 : 0.34, dt); b.vx *= d; b.vy *= d; }
  if (spd > 260) { b.trail.push({ x: b.x, y: b.y, z: b.z }); if (b.trail.length > 9) b.trail.shift(); } else if (b.trail.length) b.trail.shift();

  const gT = PITCH_H * 0.5 - GOAL_W * 0.5, gB = PITCH_H * 0.5 + GOAL_W * 0.5;
  for (const [px, py] of [[0, gT], [0, gB], [PITCH_W, gT], [PITCH_W, gB]]) {
    const d = Math.hypot(b.x - px, b.y - py);
    if (d < 8 && b.z <= GOAL_HEIGHT + 3) {
      const nx = d > 0.01 ? (b.x - px) / d : (px === 0 ? 1 : -1), ny = d > 0.01 ? (b.y - py) / d : 0, dot = b.vx * nx + b.vy * ny;
      b.vx = (b.vx - 2 * dot * nx) * 0.72; b.vy = (b.vy - 2 * dot * ny) * 0.72; b.x = px + nx * 9; b.y = py + ny * 9; audio?.playPostClang();
      const sh = b.lastTouchPlayerId !== null ? m.players[b.lastTouchPlayerId] : null;
      if (sh) comm?.say('postHit', { player: sh.name, team: m.teams[sh.teamIndex].name }, { priority: 3 });
    }
  }
  if (b.y > gT + 3 && b.y < gB - 3 && b.z <= GOAL_HEIGHT) {
    if (b.x < -3) { m.netRipple[0] = 1; triggerGoal(m, m.attackDir[0] === -1 ? 0 : 1, audio, comm); return; }
    if (b.x > PITCH_W + 3) { m.netRipple[1] = 1; triggerGoal(m, m.attackDir[0] === 1 ? 0 : 1, audio, comm); return; }
  }
  if (b.y < 0 || b.y > PITCH_H) { setupSetPiece(m, 'throw_in', 1 - b.lastTouchTeam, b.x, b.y < 0 ? 6 : PITCH_H - 6, audio, comm); return; }
  if (b.x < 0 || b.x > PITCH_W) {
    const L = b.x < 0, def = m.attackDir[0] === 1 ? (L ? 0 : 1) : (L ? 1 : 0);
    if (b.lastTouchTeam === def) setupSetPiece(m, 'corner', 1 - def, L ? 10 : PITCH_W - 10, b.y, audio, comm);
    else {
      const sh = b.lastTouchPlayerId !== null ? m.players[b.lastTouchPlayerId] : null;
      if (sh && Math.abs(b.y - PITCH_H * 0.5) < GOAL_W * 1.4 && m.rng() < 0.55) comm?.say('shotWide', { player: sh.name }, { priority: 2 });
      setupSetPiece(m, 'goal_kick', def, L ? 46 : PITCH_W - 46, b.y, audio, comm);
    }
    return;
  }
  if (b.z < 20) {
    for (const p of m.players) {
      if (p.sentOff || p.kickCooldown > 0 || p.stunTimer > 0) continue;
      if (Math.hypot(p.x - b.x, p.y - b.y) <= (p.role === 'GK' ? (p.diveTimer > 0 ? 24 : 18) : 14.5)) {
        if (b.offsidePending && p.teamIndex === b.offsidePending.teamIndex) {
          m.stats.offsides[p.teamIndex]++; b.offsidePending = null; comm?.say('offside', { player: p.name, team: m.teams[p.teamIndex].name }, { priority: 3 });
          setupSetPiece(m, 'indirect_free_kick', 1 - p.teamIndex, p.x, p.y, audio, comm); return;
        }
        b.offsidePending = null;
        if (b.lastTouchTeam === p.teamIndex && b.lastTouchPlayerId !== p.id) m.stats.passesCompleted[p.teamIndex]++;
        if (p.role === 'GK' && b.lastTouchTeam !== p.teamIndex && spd > 240) {
          m.stats.saves[p.teamIndex]++; audio?.playSave(); comm?.say('save', { keeper: p.name, player: m.players[b.lastTouchPlayerId]?.name || 'penyerang' }, { priority: 3 });
          if (spd < 460 || m.rng() < 0.6) { b.ownerId = p.id; p.aiThinkTimer = 0.7; }
          else { b.vx = m.attackDir[p.teamIndex] * 180; b.vy = (m.rng() > 0.5 ? 1 : -1) * 165; b.vz = 65; p.kickCooldown = 0.35; }
          b.lastTouchPlayerId = p.id; b.lastTouchTeam = p.teamIndex; return;
        }
        const ch = b.lastTouchTeam !== p.teamIndex;
        b.ownerId = p.id; b.prevTouchPlayerId = b.lastTouchPlayerId; b.lastTouchPlayerId = p.id; b.lastTouchTeam = p.teamIndex;
        if (p.role === 'GK') p.aiThinkTimer = 0.65;
        if (ch || m.rng() < 0.25) setLowerThird(m, p, 'PENGUASAAN'); return;
      }
    }
  }
  if (spd < 12 && b.ownerId === null && (b.stuckTimer += dt) > 2.4) {
    b.stuckTimer = 0; const near = findNearestPlayers(m.players, b.x, b.y, null, 1, false)[0];
    if (near) { b.x = near.x; b.y = near.y; b.ownerId = near.id; }
  } else if (spd >= 12) b.stuckTimer = 0;
}

export function triggerGoal(m, st, audio, comm) {
  m.score[st]++; const minute = clamp(Math.ceil(m.clockMinutes), 1, 120);
  let sc = m.ball.lastTouchPlayerId !== null ? m.players[m.ball.lastTouchPlayerId] : null;
  if (!sc || sc.teamIndex !== st) sc = m.players.find((p) => p.teamIndex === st && p.role === 'FW' && !p.sentOff) || m.players[st * 11 + 9];
  const pv = m.ball.prevTouchPlayerId !== null ? m.players[m.ball.prevTouchPlayerId] : null;
  const assistName = pv && pv !== sc && pv.teamIndex === st ? pv.shortName : null;
  m.stats.goals.push({ teamIndex: st, scorerName: sc.name, scorerShort: sc.shortName, scorerNumber: sc.number, assistName, minute });
  m.goalOverlay = { scorerName: sc.name, scorerNumber: sc.number, assistName, minute, teamIndex: st, scoreText: `${m.teams[0].shortName} ${m.score[0]} - ${m.score[1]} ${m.teams[1].shortName}` };
  setLowerThird(m, sc, `GOL! ${minute}'`); m.crowdJump = 1; spawnConfetti(m, m.teams[st].kit.shirt, m.teams[st].kit.accent, 130);
  m.phase = 'goal_celebration'; m.phaseTimer = 0; m.ball.ownerId = null; m.ball.vx *= 0.2; m.ball.vy *= 0.2;
  m.ball.x = clamp(m.ball.x, -GOAL_DEPTH + 6, PITCH_W + GOAL_DEPTH - 6); m.setPiece = null; m.shotCharge.active = false; m.shotCharge.value = 0;
  audio?.playWhistle('short'); audio?.playCrowdRoar(1);
  comm?.say('goal', { player: sc.name, team: m.teams[st].name, minute }, { priority: 4, tag: 'GOOOOL!!', duration: 4.5 });
}

export function updateCamera(m, dt) {
  let tx = m.ball.x, ty = m.ball.y;
  if (m.phase === 'replay' && m.replay.active && m.replay.frames.length) {
    const f = m.replay.frames[Math.min(m.replay.frames.length - 1, Math.floor(m.replay.index))];
    if (f) { tx = f.ball.x; ty = f.ball.y; }
  } else if (m.phase === 'shootout') { tx = PITCH_W - 140; ty = PITCH_H * 0.5; }
  else { tx += clamp(m.ball.vx * 0.16, -70, 70); ty += clamp(m.ball.vy * 0.12, -45, 45); }
  const sm = 1 - Math.pow(0.015, dt);
  m.camera.x += (clamp(tx, PITCH_W * 0.24, PITCH_W * 0.76) - m.camera.x) * sm;
  m.camera.y += (clamp(ty, PITCH_H * 0.34, PITCH_H * 0.66) - m.camera.y) * sm;
}

export function updateEnvironmentEffects(m, dt) {
  m.netRipple[0] = Math.max(0, m.netRipple[0] - dt * 0.9); m.netRipple[1] = Math.max(0, m.netRipple[1] - dt * 0.9);
  m.crowdJump = Math.max(0, m.crowdJump - dt * 0.26);
  if (m.lowerThird && (m.lowerThird.timer -= dt) <= 0) m.lowerThird = null;
  if (m.bannerText && (m.bannerText.timer -= dt) <= 0) m.bannerText = null;
  for (const p of m.players) { p.tackleCooldown = Math.max(0, p.tackleCooldown - dt); p.kickCooldown = Math.max(0, p.kickCooldown - dt); if (p.cardBadgeTimer > 0 && (p.cardBadgeTimer = Math.max(0, p.cardBadgeTimer - dt)) === 0) p.cardBadgeColor = null; }
  for (let i = m.confetti.length - 1; i >= 0; i--) { const c = m.confetti[i]; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vrot * dt; if ((c.life -= dt) <= 0 || c.y > 760) m.confetti.splice(i, 1); }
  if (m.settings.weather === 'rain') for (const r of m.rainDrops) { r.x -= r.speed * 0.24 * dt; r.y += r.speed * dt; r.splash = (r.splash + dt * 2.4) % 1; if (r.y > 730) { r.y = -20; r.x = (r.x + 1480) % 1380; } if (r.x < -20) r.x += 1340; }
}

export function stepMatch(m, dt, actions, worldClick, audio, comm) {
  const helpers = createMatchHelpers(audio, comm);
  updateEnvironmentEffects(m, dt); comm?.update(dt);
  if (m.phase === 'fulltime') { updateCamera(m, dt); return; }
  if (m.phase === 'halftime') {
    if ((m.phaseTimer += dt) > 2.5 || (actions?.skipPressed && m.phaseTimer > 0.6)) {
      m.half++; m.attackDir = [-m.attackDir[0], -m.attackDir[1]];
      setupKickoff(m, m.half % 2 === 0 ? 1 : 0, audio, comm);
      if (m.half === 2) comm?.say('secondHalf', {}, { priority: 2 });
      if (m.half === 3) comm?.say('extraTime', {}, { priority: 3 });
    }
    updateCamera(m, dt); return;
  }
  if (m.phase === 'goal_celebration') {
    const st = m.goalOverlay?.teamIndex ?? 0;
    for (const p of m.players) if (!p.sentOff && p.teamIndex === st) p.animPhase += dt * 7;
    if ((m.phaseTimer += dt) > 2.6 || (actions?.skipPressed && m.phaseTimer > 0.7)) {
      if (m.replayBuffer.length >= 20) { m.phase = 'replay'; m.replay = { active: true, frames: m.replayBuffer.slice(), index: 0 }; }
      else { m.goalOverlay = null; setupKickoff(m, 1 - st, audio, comm); }
    }
    updateCamera(m, dt); return;
  }
  if (m.phase === 'replay') {
    if ((m.replay.index += dt * 20) >= m.replay.frames.length - 1 || actions?.skipPressed) {
      const st = m.goalOverlay?.teamIndex ?? 0; m.replay.active = false; m.goalOverlay = null; m.replayBuffer = [];
      setupKickoff(m, 1 - st, audio, comm);
    }
    updateCamera(m, dt); return;
  }
  if (m.phase === 'shootout') { stepPenaltyShootout(m, dt, actions, audio, comm); updateCamera(m, dt); return; }
  if (m.phase === 'set_piece') { updateSetPiece(m, dt, actions, audio, comm, helpers); updateCamera(m, dt); return; }

  const isET = m.half >= 3;
  m.clockMinutes += dt * ((isET ? 15 : 45) / Math.max(15, isET ? m.halfDurationReal * 0.35 : m.halfDurationReal));
  const endHalf = [0, 45, 90, 105, 120][m.half] || 90;
  if (m.clockMinutes >= endHalf) {
    m.clockMinutes = endHalf;
    const sc = `${m.teams[0].shortName} ${m.score[0]} - ${m.score[1]} ${m.teams[1].shortName}`;
    m.ball.ownerId = null; m.setPiece = null; m.shotCharge.active = false; m.shotCharge.value = 0;
    if (m.half === 1 || m.half === 3 || (m.half === 2 && m.knockout && m.score[0] === m.score[1])) {
      m.phase = 'halftime'; m.phaseTimer = 0;
      m.bannerText = { text: m.half === 1 ? 'TURUN MINUM' : m.half === 2 ? 'PERPANJANGAN WAKTU' : 'BABAK ET 2', subtext: sc, color: '#0ea5e9', timer: 2.5 };
      audio?.playWhistle('double'); comm?.say(m.half === 2 ? 'extraTime' : 'halftime', { score: sc }, { priority: 3 });
    } else if (m.half === 4 && m.knockout && m.score[0] === m.score[1]) setupPenaltyShootout(m, audio, comm);
    else { m.phase = 'fulltime'; audio?.playWhistle('fulltime'); comm?.say('fulltime', { score: sc }, { priority: 3 }); }
    updateCamera(m, dt); return;
  }

  updateHumanPlayer(m, dt, actions, worldClick, helpers);
  updateAllPlayersAI(m, dt, helpers);
  updateBallPhysics(m, dt, audio, comm);
  if ((m.replayTick += dt) >= 1 / 30) {
    m.replayTick = 0;
    m.replayBuffer.push({ ball: { x: m.ball.x, y: m.ball.y, z: m.ball.z }, players: m.players.map((p) => ({ x: p.x, y: p.y, facing: p.facing, animPhase: p.animPhase, sentOff: p.sentOff, diveTimer: p.diveTimer, diveDir: p.diveDir })) });
    if (m.replayBuffer.length > 105) m.replayBuffer.shift();
  }
  audio?.setCrowdExcitement(Math.max(0, 1 - Math.min(m.ball.x, PITCH_W - m.ball.x) / 260));
  updateCamera(m, dt);
}

export function createPenaltyPracticeState(team, keeperTeam, settings, seed = 7) {
  const m = createMatchState(team, keeperTeam, settings, { mode: 'quick', seed });
  m.isPenaltyPractice = true;
  m.practice = { totalKicks: 10, kickIndex: 0, scored: 0, saved: 0, missed: 0, results: [], phase: 'aim', aimY: PITCH_H * 0.5, aimZ: 12, power: 0.6, charging: false, timer: 0, lastBanner: '', done: false };
  setupPracticeKick(m); return m;
}

function setupPracticeKick(m) {
  const pr = m.practice, sx = PITCH_W - PENALTY_SPOT_DIST, sy = PITCH_H * 0.5;
  const sh = m.players.filter((p) => p.teamIndex === 0 && p.role !== 'GK'), shooter = sh[sh.length - 1 - (pr.kickIndex % sh.length)], keeper = m.players.find((p) => p.teamIndex === 1 && p.role === 'GK');
  Object.assign(pr, { shooterId: shooter.id, keeperId: keeper.id, phase: 'aim', power: 0.55, charging: false, timer: 0 });
  for (const p of m.players) { p.vx = p.vy = p.diveTimer = 0; if (p === shooter) { p.x = sx - 36; p.y = sy; p.facing = 0; } else if (p === keeper) { p.x = PITCH_W - 14; p.y = sy; p.facing = Math.PI; } else { p.x = PITCH_W * 0.42; p.y = 140 + p.slotIndex * 38; p.facing = 0; } }
  Object.assign(m.ball, { x: sx, y: sy, z: 0, vx: 0, vy: 0, vz: 0, trail: [] }); m.camera.x = PITCH_W - 150; m.camera.y = sy;
}

export function stepPenaltyPractice(m, dt, actions, audio, comm) {
  const pr = m.practice; if (!pr || pr.done) return;
  updateEnvironmentEffects(m, dt); comm?.update(dt);
  const sh = m.players[pr.shooterId], kp = m.players[pr.keeperId]; pr.timer += dt;
  if (pr.phase === 'aim' && actions) {
    if (Math.abs(actions.dy) > 0.05) pr.aimY = clamp(pr.aimY + actions.dy * 185 * dt, PITCH_H * 0.5 - GOAL_W * 0.52, PITCH_H * 0.5 + GOAL_W * 0.52);
    if (Math.abs(actions.dx) > 0.05) pr.aimZ = clamp(pr.aimZ + actions.dx * 28 * dt, 3, 25);
    if (actions.shootHeld) { pr.charging = true; pr.power = clamp(pr.power + dt * 0.85, 0.4, 1); }
    if ((pr.charging && actions.shootReleased) || actions.passPressed) { pr.phase = 'flight'; pr.timer = 0; launchPenaltyShot(m, sh, kp, pr.aimY, pr.aimZ, pr.power, false, audio); }
  } else if (pr.phase === 'flight') {
    const res = stepPenaltyFlight(m, sh, kp, dt) || (pr.timer > 2.2 ? 'missed' : null);
    if (res) {
      pr.results.push(res); pr.phase = 'result'; pr.timer = 0;
      if (res === 'goal') { pr.scored++; pr.lastBanner = 'GOOOOL!!'; m.score[0] = pr.scored; m.netRipple[1] = 1; m.crowdJump = 0.9; spawnConfetti(m, m.teams[0].kit.shirt, m.teams[0].kit.accent, 60); audio?.playCrowdRoar(0.8); comm?.say('goal', { player: sh.name, team: m.teams[0].name, minute: pr.kickIndex + 1 }, { priority: 3 }); }
      else if (res === 'saved') { pr.saved++; pr.lastBanner = 'DITEPIS KIPER!'; audio?.playSave(); comm?.say('save', { keeper: kp.name, player: sh.name }, { priority: 3 }); }
      else { pr.missed++; pr.lastBanner = 'MELESET!'; audio?.playPostClang(); }
    }
  } else if (pr.phase === 'result' && pr.timer > 1.35) { if (++pr.kickIndex >= pr.totalKicks) pr.done = true; else setupPracticeKick(m); }
}
