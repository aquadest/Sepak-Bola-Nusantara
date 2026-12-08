// Set-piece placement, offside evaluation, restarts, and penalty shootout/practice physics.
import { PITCH_W, PITCH_H, GOAL_W, GOAL_HEIGHT, PENALTY_SPOT_DIST, SIX_YARD_W, getFormationSlots } from './teams-data.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function getHomeBasePos(match, player) {
  const s = getFormationSlots(match.teams[player.teamIndex].formation)[player.slotIndex] || { nx: 0.5, ny: 0.5 };
  const d = match.attackDir[player.teamIndex];
  return { x: (d === 1 ? s.nx : 1 - s.nx) * PITCH_W, y: (d === 1 ? s.ny : 1 - s.ny) * PITCH_H };
}

function pickTaker(match, teamIndex, x, y, preferGK = false) {
  const list = match.players.filter((p) => p.teamIndex === teamIndex && !p.sentOff);
  if (preferGK) { const gk = list.find((p) => p.role === 'GK'); if (gk) return gk; }
  let best = list[0], bs = -Infinity;
  for (const p of list) {
    if (p.role === 'GK' && !preferGK) continue;
    const sc = (p.passing + p.shooting) * 1.1 - Math.hypot(p.x - x, p.y - y) * 0.35;
    if (sc > bs) { bs = sc; best = p; }
  }
  return best;
}

export function arrangeKickoffPositions(match, kickoffTeam) {
  const cx = PITCH_W * 0.5, cy = PITCH_H * 0.5;
  for (const p of match.players) {
    if (p.sentOff) { p.x = p.y = -200; continue; }
    const b = getHomeBasePos(match, p), d = match.attackDir[p.teamIndex];
    p.x = p.role === 'GK' ? (d === 1 ? 42 : PITCH_W - 42) : d === 1 ? Math.min(cx - 24, b.x * 0.72 + 40) : Math.max(cx + 24, PITCH_W - (PITCH_W - b.x) * 0.72 - 40);
    p.y = b.y; p.vx = p.vy = p.tackleTimer = p.stunTimer = p.diveTimer = 0; p.facing = d === 1 ? 0 : Math.PI;
  }
  const mates = match.players.filter((p) => p.teamIndex === kickoffTeam && !p.sentOff && p.role !== 'GK');
  const taker = mates[mates.length - 1] || match.players[kickoffTeam * 11 + 9], mate = mates[mates.length - 2], d = match.attackDir[kickoffTeam];
  if (taker) { taker.x = cx - d * 10; taker.y = cy; taker.facing = d === 1 ? 0 : Math.PI; }
  if (mate && mate !== taker) { mate.x = cx - d * 26; mate.y = cy + 44; }
  Object.assign(match.ball, { x: cx, y: cy, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, ownerId: taker?.id ?? null, lastTouchTeam: kickoffTeam, stuckTimer: 0, trail: [] });
  if (kickoffTeam === 0 && match.mode !== 'watch' && taker) match.activePlayerId = taker.id;
  return taker;
}

export function setupKickoff(match, teamIndex, audio, commentary) {
  const taker = arrangeKickoffPositions(match, teamIndex);
  match.phase = 'set_piece';
  match.setPiece = { type: 'kickoff', teamIndex, x: PITCH_W * 0.5, y: PITCH_H * 0.5, takerId: taker?.id ?? null, timer: 0, minDelay: 0.5, maxTimer: teamIndex === 0 && match.mode !== 'watch' ? 2.5 : 1.0, executed: false };
  audio?.playWhistle('short');
  if (commentary && match.clockMinutes < 1) commentary.say('kickoff', { home: match.teams[0].name, away: match.teams[1].name }, { priority: 2 });
}

export function setupSetPiece(match, type, teamIndex, rawX, rawY, audio, commentary) {
  const dir = match.attackDir[teamIndex];
  let x = clamp(rawX, 16, PITCH_W - 16), y = clamp(rawY, 16, PITCH_H - 16);
  if (type === 'throw_in') { y = rawY < PITCH_H * 0.5 ? 8 : PITCH_H - 8; x = clamp(rawX, 34, PITCH_W - 34); }
  else if (type === 'corner') { x = dir === 1 ? PITCH_W - 10 : 10; y = rawY < PITCH_H * 0.5 ? 10 : PITCH_H - 10; match.stats.corners[teamIndex]++; }
  else if (type === 'goal_kick') { x = dir === 1 ? SIX_YARD_W - 8 : PITCH_W - SIX_YARD_W + 8; y = PITCH_H * 0.5 + (rawY < PITCH_H * 0.5 ? -36 : 36); }
  else if (type === 'penalty') { x = dir === 1 ? PITCH_W - PENALTY_SPOT_DIST : PENALTY_SPOT_DIST; y = PITCH_H * 0.5; }

  const taker = pickTaker(match, teamIndex, x, y, type === 'goal_kick');
  for (const p of match.players) {
    if (p.sentOff) continue;
    p.vx = p.vy = p.tackleTimer = p.stunTimer = p.diveTimer = 0;
    if (p === taker) { p.x = x - dir * (type === 'penalty' ? 18 : 10); p.y = y; p.facing = Math.atan2(PITCH_H * 0.5 - y, (dir === 1 ? PITCH_W : 0) - x); continue; }
    const base = getHomeBasePos(match, p);
    if (type === 'penalty') {
      if (p.teamIndex !== teamIndex && p.role === 'GK') { p.x = dir === 1 ? PITCH_W - 12 : 12; p.y = PITCH_H * 0.5; p.facing = dir === 1 ? Math.PI : 0; }
      else if (p.role === 'GK') { p.x = base.x; p.y = base.y; }
      else { p.x = (dir === 1 ? PITCH_W - 190 : 190) - dir * (14 + (p.slotIndex % 3) * 14); p.y = clamp(180 + p.slotIndex * 32, 120, PITCH_H - 120); }
      continue;
    }
    let tx = base.x * 0.7 + x * 0.3, ty = base.y * 0.75 + y * 0.25;
    if (type === 'corner') {
      if (p.role === 'GK') { tx = p.teamIndex === teamIndex ? base.x : (dir === 1 ? PITCH_W - 22 : 22); ty = PITCH_H * 0.5; }
      else if (p.role !== 'DF' || p.slotIndex === 2) { tx = (dir === 1 ? PITCH_W - 95 : 95) + (match.rng() - 0.5) * 75; ty = PITCH_H * 0.5 + (match.rng() - 0.5) * 165; }
    } else if (type === 'goal_kick') { tx = base.x; ty = base.y; }
    if (p.teamIndex !== teamIndex && p.role !== 'GK') {
      const d = Math.hypot(tx - x, ty - y), minG = type === 'throw_in' ? 68 : 95;
      if (d < minG) { const a = d > 1 ? Math.atan2(ty - y, tx - x) : (dir === 1 ? 0 : Math.PI); tx = x + Math.cos(a) * minG; ty = y + Math.sin(a) * minG; }
    }
    p.x = clamp(tx, 20, PITCH_W - 20); p.y = clamp(ty, 20, PITCH_H - 20); p.facing = Math.atan2(y - p.y, x - p.x);
  }

  Object.assign(match.ball, { x, y, z: type === 'throw_in' ? 12 : 0, vx: 0, vy: 0, vz: 0, spin: 0, ownerId: taker?.id ?? null, lastTouchTeam: teamIndex, stuckTimer: 0, trail: [] });
  if (teamIndex === 0 && match.mode !== 'watch' && taker) match.activePlayerId = taker.id;
  match.phase = 'set_piece';
  match.setPiece = { type, teamIndex, x, y, takerId: taker?.id ?? null, timer: 0, minDelay: 0.45, maxTimer: teamIndex === 0 && match.mode !== 'watch' ? 3.4 : 1.0, executed: false };
  const lbl = { throw_in: 'LEMPARAN KE DALAM', corner: 'SEPAK POJOK', goal_kick: 'TENDANGAN GAWANG', free_kick: 'TENDANGAN BEBAS', indirect_free_kick: 'TENDANGAN BEBAS TIDAK LANGSUNG', penalty: 'TENDANGAN PENALTI!' };
  match.bannerText = { text: lbl[type] || 'BOLA MATI', subtext: match.teams[teamIndex].name, color: match.teams[teamIndex].kit.shirt, timer: 2.2 };
  if (type === 'free_kick' || type === 'indirect_free_kick' || type === 'penalty') audio?.playWhistle('foul');
  const cmap = { corner: ['corner', 2], throw_in: ['throwIn', 1], goal_kick: ['goalKick', 1], penalty: ['penaltyAwarded', 3] };
  if (commentary && cmap[type]) commentary.say(cmap[type][0], { team: match.teams[teamIndex].name }, { priority: cmap[type][1] });
}

export function checkOffsideOnPass(match, passer, receiver) {
  if (!passer || !receiver || passer.teamIndex !== receiver.teamIndex) return false;
  const dir = match.attackDir[passer.teamIndex], hx = PITCH_W * 0.5;
  if (dir === 1 ? (receiver.x <= hx + 6 || receiver.x <= passer.x + 8) : (receiver.x >= hx - 6 || receiver.x >= passer.x - 8)) return false;
  const defs = match.players.filter((p) => p.teamIndex !== passer.teamIndex && !p.sentOff).map((p) => p.x).sort((a, b) => (dir === 1 ? b - a : a - b));
  return defs.length >= 2 && (dir === 1 ? receiver.x > defs[1] + 12 : receiver.x < defs[1] - 12);
}

export function updateSetPiece(match, dt, actions, audio, commentary, helpers) {
  const sp = match.setPiece;
  if (!sp || sp.executed) return;
  sp.timer += dt;
  const trig = sp.teamIndex === 0 && match.mode !== 'watch' && sp.timer >= sp.minDelay && actions && (actions.passPressed || actions.throughPressed || actions.shootPressed || actions.shootReleased);
  if (!trig && sp.timer < sp.maxTimer) return;

  const taker = match.players.find((p) => p.id === sp.takerId), ti = sp.teamIndex, dir = match.attackDir[ti], gx = dir === 1 ? PITCH_W : 0;
  sp.executed = true; match.phase = 'live'; match.setPiece = null; match.ball.ownerId = null;
  if (!taker) return;
  taker.kickCooldown = 0.28;
  const hasAim = ti === 0 && match.mode !== 'watch' && actions && (Math.abs(actions.dx) > 0.1 || Math.abs(actions.dy) > 0.1);

  if (sp.type === 'penalty') {
    const ay = hasAim ? PITCH_H * 0.5 + clamp(actions.dy, -1, 1) * GOAL_W * 0.42 : PITCH_H * 0.5 + (match.rng() > 0.5 ? 1 : -1) * GOAL_W * (0.24 + match.rng() * 0.18);
    helpers.kickBallToward(match, taker, gx, ay, 0.85 + match.rng() * 0.12, 130, true);
    audio?.playKick(1); commentary?.say('shot', { player: taker.name, team: match.teams[ti].name }, { priority: 2 }); return;
  }
  if (sp.type === 'corner') {
    helpers.kickBallToward(match, taker, dir === 1 ? PITCH_W - 85 - match.rng() * 40 : 85 + match.rng() * 40, PITCH_H * 0.5 + (match.rng() - 0.5) * 115, 0.76, 175, false);
    audio?.playKick(0.85); return;
  }
  if (sp.type === 'free_kick' && Math.hypot(gx - taker.x, PITCH_H * 0.5 - taker.y) < 305) {
    helpers.kickBallToward(match, taker, gx, PITCH_H * 0.5 + (hasAim ? actions.dy * 34 : (match.rng() - 0.5) * 62), 0.85, 165, true);
    audio?.playKick(0.95); commentary?.say('shot', { player: taker.name, team: match.teams[ti].name }, { priority: 2 }); return;
  }
  const mates = match.players.filter((p) => p.teamIndex === ti && p !== taker && !p.sentOff && p.role !== 'GK');
  let target = mates[0], bestS = -Infinity;
  for (const m of mates) {
    const d = Math.hypot(m.x - taker.x, m.y - taker.y);
    if (d < 28) continue;
    let sc = -Math.abs(d - (sp.type === 'goal_kick' ? 240 : 140));
    sc += hasAim ? (((m.x - taker.x) * actions.dx + (m.y - taker.y) * actions.dy) / d) * 180 : (sp.type !== 'kickoff' ? (m.x - taker.x) * dir * 0.35 : 0);
    if (sc > bestS) { bestS = sc; target = m; }
  }
  helpers.kickBallToward(match, taker, target ? target.x : taker.x + dir * 140, target ? target.y : PITCH_H * 0.5, sp.type === 'goal_kick' ? 0.78 : sp.type === 'kickoff' ? 0.42 : 0.56, sp.type === 'goal_kick' ? 160 : sp.type === 'throw_in' ? 85 : 35, false);
  if (target && ti === 0 && match.mode !== 'watch') match.activePlayerId = target.id;
  audio?.playPass();
}

export function launchPenaltyShot(match, shooter, keeper, aimY, aimZ, power, humanKeep, audio) {
  const spread = (1 - (shooter?.shooting ?? 75) / 100) * 24 + (power > 0.94 ? 18 : 0);
  const ty = aimY + (match.rng() - 0.5) * spread;
  const dx = PITCH_W + 12 - match.ball.x, dy = ty - match.ball.y, d = Math.hypot(dx, dy) || 1, spd = 400 + power * 215;
  match.ball.vx = (dx / d) * spd; match.ball.vy = (dy / d) * spd; match.ball.vz = 55 + aimZ * 3.8 + (power > 0.94 ? 38 : 0);
  audio?.playKick(power);
  if (keeper) {
    const diveT = humanKeep ? keeper.y + (keeper.y - PITCH_H * 0.5) * 2
      : (match.rng() < 0.44 * match.diff.gkReflex ? ty : PITCH_H * 0.5 + (match.rng() > 0.5 ? 1 : -1) * GOAL_W * 0.35);
    keeper.diveDir = Math.sign(diveT - keeper.y) || 1;
    keeper.vy = keeper.diveDir * (148 + match.diff.gkReflex * 52);
    keeper.diveTimer = 0.65;
  }
}

export function stepPenaltyFlight(match, shooter, keeper, dt) {
  if (shooter) { shooter.x = Math.min(PITCH_W - PENALTY_SPOT_DIST - 6, shooter.x + 120 * dt); shooter.animPhase += dt * 10; }
  if (keeper) { keeper.y = clamp(keeper.y + keeper.vy * dt, PITCH_H * 0.5 - GOAL_W * 0.46, PITCH_H * 0.5 + GOAL_W * 0.46); keeper.diveTimer = Math.max(0, keeper.diveTimer - dt); }
  const b = match.ball;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z = Math.max(0, b.z + b.vz * dt); b.vz -= 290 * dt;
  b.trail.push({ x: b.x, y: b.y, z: b.z }); if (b.trail.length > 9) b.trail.shift();
  if (keeper && b.x >= PITCH_W - 24 && b.x <= PITCH_W - 4 && Math.abs(b.y - keeper.y) < 20.5 && b.z < 24) { b.vx *= -0.32; return 'saved'; }
  if (b.x >= PITCH_W + 4) return (Math.abs(b.y - PITCH_H * 0.5) < GOAL_W * 0.48 && b.z <= GOAL_HEIGHT) ? 'goal' : 'missed';
  return null;
}

export function setupPenaltyShootout(match, audio, commentary) {
  match.phase = 'shootout'; match.setPiece = null;
  match.shootout = { round: 1, turnTeam: 0, kicks: [[], []], score: [0, 0], phase: 'aim', aimY: PITCH_H * 0.5, aimOsc: 0, power: 0.72, charging: false, timer: 0, lastResult: '', shooterIndex: [0, 0] };
  positionShootoutActors(match);
  audio?.playWhistle('double'); commentary?.say('shootout', {}, { priority: 3 });
}

export function positionShootoutActors(match) {
  const so = match.shootout, team = so.turnTeam, opp = 1 - team;
  const sh = match.players.filter((p) => p.teamIndex === team && !p.sentOff && p.role !== 'GK');
  const shooter = sh[sh.length - 1 - (so.shooterIndex[team] % Math.max(1, sh.length))] || match.players[team * 11 + 9];
  const keeper = match.players.find((p) => p.teamIndex === opp && p.role === 'GK') || match.players[opp * 11];
  so.shooterId = shooter.id; so.keeperId = keeper.id;
  const sx = PITCH_W - PENALTY_SPOT_DIST, sy = PITCH_H * 0.5;
  for (const p of match.players) {
    if (p.sentOff) continue;
    p.vx = p.vy = p.diveTimer = 0;
    if (p === shooter) { p.x = sx - 34; p.y = sy; p.facing = 0; }
    else if (p === keeper) { p.x = PITCH_W - 14; p.y = sy; p.facing = Math.PI; }
    else { p.x = PITCH_W * 0.5 + (p.teamIndex === 0 ? -24 : 24); p.y = sy + (p.slotIndex - 5) * 18; p.facing = 0; }
  }
  Object.assign(match.ball, { x: sx, y: sy, z: 0, vx: 0, vy: 0, vz: 0, ownerId: null, trail: [] });
}

export function stepPenaltyShootout(match, dt, actions, audio, commentary) {
  const so = match.shootout, shooter = match.players[so.shooterId], keeper = match.players[so.keeperId];
  const isHumanKick = so.turnTeam === 0 && match.mode !== 'watch', isHumanKeep = so.turnTeam === 1 && match.mode !== 'watch';
  so.timer += dt;
  if (so.phase === 'aim') {
    so.aimOsc += dt * 2.4;
    if (isHumanKick) {
      so.aimY = actions && Math.abs(actions.dy) > 0.1 ? clamp(so.aimY + actions.dy * 180 * dt, PITCH_H * 0.5 - GOAL_W * 0.48, PITCH_H * 0.5 + GOAL_W * 0.48) : PITCH_H * 0.5 + Math.sin(so.aimOsc) * GOAL_W * 0.42;
      if (actions?.shootHeld) { so.charging = true; so.power = clamp(so.power + dt * 0.75, 0.45, 1); }
      if ((so.charging && actions?.shootReleased) || actions?.passPressed || so.timer > 5) {
        so.phase = 'flight'; so.timer = 0; launchPenaltyShot(match, shooter, keeper, so.aimY, 12, so.power, false, audio);
      }
    } else {
      if (isHumanKeep && actions && Math.abs(actions.dy) > 0.1) keeper.y = clamp(keeper.y + actions.dy * 145 * dt, PITCH_H * 0.5 - GOAL_W * 0.36, PITCH_H * 0.5 + GOAL_W * 0.36);
      if (so.timer > 1.15) {
        so.phase = 'flight'; so.timer = 0;
        launchPenaltyShot(match, shooter, keeper, PITCH_H * 0.5 + (match.rng() * 2 - 1) * GOAL_W * 0.44, 12, 0.72 + match.rng() * 0.24, isHumanKeep, audio);
      }
    }
  } else if (so.phase === 'flight') {
    const res = stepPenaltyFlight(match, shooter, keeper, dt) || (so.timer > 2.2 ? 'missed' : null);
    if (res) {
      const ok = res === 'goal';
      if (ok) { match.netRipple[1] = 1; match.crowdJump = 0.9; audio?.playCrowdRoar(0.85); }
      else if (res === 'saved') audio?.playSave(); else audio?.playPostClang();
      so.phase = 'result'; so.timer = 0; so.lastResult = ok ? 'GOL PENALTI!' : res === 'saved' ? 'DITEPIS KIPER!' : 'MELESET!';
      so.kicks[so.turnTeam].push(ok); so.shooterIndex[so.turnTeam]++; if (ok) so.score[so.turnTeam]++;
      commentary?.setExact(`${so.lastResult} ${shooter?.name || ''} — Adu Penalti ${so.score[0]}-${so.score[1]}`, 'ADU PENALTI', ok);
    }
  } else if (so.phase === 'result' && so.timer > 1.35) {
    const k0 = so.kicks[0].length, k1 = so.kicks[1].length, s0 = so.score[0], s1 = so.score[1];
    const done = (k0 <= 5 && k1 <= 5) ? (s0 > s1 + (5 - k1) || s1 > s0 + (5 - k0) || (k0 === 5 && k1 === 5 && s0 !== s1)) : (k0 === k1 && s0 !== s1);
    if (done) { match.phase = 'fulltime'; audio?.playWhistle('fulltime'); return; }
    so.turnTeam = 1 - so.turnTeam; if (so.turnTeam === 0) so.round++;
    so.phase = 'aim'; so.timer = 0; so.power = 0.65; so.charging = false; so.lastResult = '';
    positionShootoutActors(match);
  }
}
