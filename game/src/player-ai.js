// 11-vs-11 tactical AI: dynamic team shape, pressing, marking, passing, dribbling, shooting, and GK.
import { PITCH_W, PITCH_H, GOAL_W, getFormationSlots } from './teams-data.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function findNearestPlayers(players, x, y, teamIndex, count = 2, excludeGK = true) {
  const list = [];
  for (const p of players) {
    if (p.sentOff || (teamIndex !== null && p.teamIndex !== teamIndex) || (excludeGK && p.role === 'GK')) continue;
    list.push({ p, d: Math.hypot(p.x - x, p.y - y) });
  }
  list.sort((a, b) => a.d - b.d);
  return list.slice(0, count).map((e) => e.p);
}

export function computeDynamicHomePosition(match, player) {
  const slots = getFormationSlots(match.teams[player.teamIndex].formation);
  const slot = slots[player.slotIndex] || slots[0];
  const dir = match.attackDir[player.teamIndex];
  const baseX = (dir === 1 ? slot.nx : 1 - slot.nx) * PITCH_W;
  const baseY = (dir === 1 ? slot.ny : 1 - slot.ny) * PITCH_H;

  if (player.role === 'GK') {
    return { x: dir === 1 ? 30 : PITCH_W - 30, y: clamp(PITCH_H * 0.5 + (match.ball.y - PITCH_H * 0.5) * 0.25, PITCH_H * 0.5 - 38, PITCH_H * 0.5 + 38) };
  }
  const owner = match.ball.ownerId !== null ? match.players[match.ball.ownerId] : null;
  const teamHasBall = owner ? owner.teamIndex === player.teamIndex : match.ball.lastTouchTeam === player.teamIndex;
  const pushX = teamHasBall ? dir * 75 : -dir * 45;
  const xInf = player.role === 'DF' ? 0.38 : player.role === 'MF' ? 0.52 : 0.46;
  let tx = baseX + (match.ball.x - PITCH_W * 0.5) * xInf + pushX;
  let ty = baseY + (match.ball.y - PITCH_H * 0.5) * (player.role === 'DF' ? 0.26 : 0.34);
  if (!teamHasBall && player.role === 'DF') tx = dir === 1 ? Math.min(tx, PITCH_W * 0.56) : Math.max(tx, PITCH_W * 0.44);
  if (teamHasBall && player.role === 'FW') tx = tx * 0.65 + (dir === 1 ? PITCH_W - 95 : 95) * 0.35;
  return { x: clamp(tx, 52, PITCH_W - 52), y: clamp(ty, 36, PITCH_H - 36) };
}

export function chooseBestPassTarget(match, carrier, preferThrough = false) {
  const dir = match.attackDir[carrier.teamIndex], oppGoalX = dir === 1 ? PITCH_W : 0;
  let best = null, bestS = -Infinity;
  for (const mate of match.players) {
    if (mate.sentOff || mate.teamIndex !== carrier.teamIndex || mate === carrier) continue;
    if (mate.role === 'GK' && Math.abs(carrier.x - oppGoalX) < 550) continue;
    const dx = mate.x - carrier.x, dy = mate.y - carrier.y, dist = Math.hypot(dx, dy);
    if (dist < 48 || dist > 420) continue;
    let lanePen = 0, nearOpp = Infinity;
    for (const opp of match.players) {
      if (opp.sentOff || opp.teamIndex === carrier.teamIndex) continue;
      nearOpp = Math.min(nearOpp, Math.hypot(opp.x - mate.x, opp.y - mate.y));
      const t = clamp(((opp.x - carrier.x) * dx + (opp.y - carrier.y) * dy) / (dist * dist), 0, 1);
      const dSeg = Math.hypot(opp.x - (carrier.x + dx * t), opp.y - (carrier.y + dy * t));
      if (dSeg < 26 && t > 0.12 && t < 0.92) lanePen += (26 - dSeg) * 4.5;
    }
    const sc = (mate.x - carrier.x) * dir * (preferThrough ? 0.9 : 0.45) + Math.min(90, nearOpp) * 1.1 - Math.abs(dist - (preferThrough ? 210 : 155)) * 0.25 + (1 - Math.abs(mate.x - oppGoalX) / PITCH_W) * 80 + (preferThrough && mate.role === 'FW' ? 45 : 0) - lanePen;
    if (sc > bestS) { bestS = sc; best = mate; }
  }
  return bestS > -45 ? best : null;
}

export function movePlayerToward(p, tx, ty, dt, maxSpeed, sprint) {
  const dx = tx - p.x, dy = ty - p.y, dist = Math.hypot(dx, dy);
  const spd = maxSpeed * (0.72 + (p.stamina / 100) * 0.28) * (sprint && p.stamina > 8 ? 1.24 : 1.0);
  if (dist > 4) {
    const step = Math.min(dist, spd * dt);
    p.vx = (dx / dist) * (step / Math.max(dt, 0.001));
    p.vy = (dy / dist) * (step / Math.max(dt, 0.001));
    p.x = clamp(p.x + (dx / dist) * step, 10, PITCH_W - 10);
    p.y = clamp(p.y + (dy / dist) * step, 10, PITCH_H - 10);
    p.facing = Math.atan2(dy, dx);
    p.sprint = sprint && p.stamina > 8;
    p.animPhase += step / 14;
  } else {
    p.vx *= 0.7; p.vy *= 0.7; p.sprint = false;
  }
  p.stamina = p.sprint && dist > 6 ? Math.max(0, p.stamina - 14.5 * dt) : Math.min(100, p.stamina + (dist > 6 ? 4.2 : 9.5) * dt);
}

export function updateGoalkeeperAI(match, gk, dt, helpers) {
  const dir = match.attackDir[gk.teamIndex], ownGoalX = dir === 1 ? 0 : PITCH_W, lineX = dir === 1 ? 22 : PITCH_W - 22;
  if (gk.diveTimer > 0) {
    gk.diveTimer = Math.max(0, gk.diveTimer - dt);
    gk.x = clamp(gk.x + gk.vx * dt, 10, PITCH_W - 10);
    gk.y = clamp(gk.y + gk.vy * dt, PITCH_H * 0.5 - GOAL_W * 0.65, PITCH_H * 0.5 + GOAL_W * 0.65);
    gk.vx *= 0.92; gk.vy *= 0.92; return;
  }
  if (match.ball.ownerId === gk.id) {
    gk.aiThinkTimer -= dt; gk.vx = gk.vy = 0; gk.facing = dir === 1 ? 0 : Math.PI;
    if (gk.aiThinkTimer <= 0) {
      const target = chooseBestPassTarget(match, gk, false);
      if (target) helpers.applyPass(match, gk, target, false);
      else helpers.kickBallToward(match, gk, PITCH_W * 0.5 + dir * 120, PITCH_H * 0.5 + (match.rng() - 0.5) * 200, 0.75, 160, false);
    }
    return;
  }
  const ball = match.ball, distGoal = Math.abs(ball.x - ownGoalX);
  if ((dir === 1 ? ball.vx < -140 : ball.vx > 140) && distGoal < 240 && ball.ownerId === null) {
    const tLine = Math.abs((lineX - ball.x) / (Math.abs(ball.vx) > 20 ? ball.vx : 20));
    if (tLine > 0 && tLine < 0.72) {
      const predY = ball.y + ball.vy * tLine;
      const clampedY = clamp(predY, PITCH_H * 0.5 - GOAL_W * 0.52, PITCH_H * 0.5 + GOAL_W * 0.52);
      if (Math.abs(clampedY - gk.y) > 16 && tLine < 0.38 && Math.abs(predY - PITCH_H * 0.5) < GOAL_W * 0.65) {
        gk.diveDir = Math.sign(clampedY - gk.y);
        gk.vy = gk.diveDir * (165 + gk.defending * 1.1) * match.diff.gkReflex;
        gk.vx = dir * 24; gk.diveTimer = 0.48; return;
      }
      movePlayerToward(gk, lineX + dir * 8, clampedY, dt, 155 * match.diff.gkReflex, false);
      gk.facing = Math.atan2(ball.y - gk.y, ball.x - gk.x); return;
    }
  }
  const stepOut = clamp(24 + (1 - clamp(distGoal / 380, 0, 1)) * 34, 18, 56);
  const ty = clamp(PITCH_H * 0.5 + ((ball.y - PITCH_H * 0.5) / (PITCH_H * 0.5)) * GOAL_W * 0.44, PITCH_H * 0.5 - GOAL_W * 0.46, PITCH_H * 0.5 + GOAL_W * 0.46);
  if (ball.ownerId === null && distGoal < 115 && Math.abs(ball.y - PITCH_H * 0.5) < 110 && ball.z < 18) {
    movePlayerToward(gk, ball.x, ball.y, dt, 155 * match.diff.gkReflex, true);
  } else {
    movePlayerToward(gk, dir === 1 ? stepOut : PITCH_W - stepOut, ty, dt, 130 * match.diff.gkReflex, false);
  }
  gk.facing = Math.atan2(ball.y - gk.y, ball.x - gk.x);
}

export function updateAllPlayersAI(match, dt, helpers) {
  const ball = match.ball, owner = ball.ownerId !== null ? match.players[ball.ownerId] : null;
  const press0 = findNearestPlayers(match.players, ball.x, ball.y, 0, 2, true);
  const press1 = findNearestPlayers(match.players, ball.x, ball.y, 1, 2, true);

  for (const p of match.players) {
    if (p.sentOff || (p.id === match.activePlayerId && match.mode !== 'watch')) continue;
    if (p.stunTimer > 0) { p.stunTimer = Math.max(0, p.stunTimer - dt); p.vx *= 0.85; p.vy *= 0.85; continue; }
    if (p.tackleTimer > 0) { p.tackleTimer = Math.max(0, p.tackleTimer - dt); p.x = clamp(p.x + p.vx * dt, 10, PITCH_W - 10); p.y = clamp(p.y + p.vy * dt, 10, PITCH_H - 10); p.vx *= 0.91; p.vy *= 0.91; continue; }
    if (p.role === 'GK') { updateGoalkeeperAI(match, p, dt, helpers); continue; }

    const baseSpd = (118 + p.pace * 0.78) * (p.teamIndex === 1 || match.mode === 'watch' ? match.diff.aiSpeed : 0.96);
    const dir = match.attackDir[p.teamIndex], oppGoalX = dir === 1 ? PITCH_W : 0;

    if (owner === p) {
      p.aiThinkTimer -= dt;
      const dGoal = Math.hypot(oppGoalX - p.x, PITCH_H * 0.5 - p.y);
      let nearOpp = null, nearD = Infinity;
      for (const o of match.players) {
        if (o.sentOff || o.teamIndex === p.teamIndex) continue;
        const d = Math.hypot(o.x - p.x, o.y - p.y);
        if (d < nearD) { nearD = d; nearOpp = o; }
      }
      if (p.aiThinkTimer <= 0) {
        p.aiThinkTimer = (0.28 + match.rng() * 0.24) / Math.max(0.6, match.diff.aiReaction);
        if (dGoal < 265 && Math.abs(p.y - PITCH_H * 0.5) < 185 && match.rng() < (dGoal < 165 ? 0.78 : 0.42)) {
          const cornerY = PITCH_H * 0.5 + (match.rng() > 0.5 ? 1 : -1) * GOAL_W * (0.2 + match.rng() * 0.24);
          helpers.applyShot(match, p, oppGoalX, cornerY + (match.rng() - 0.5) * (1 - match.diff.shotAccuracy) * 46, 0.72 + match.rng() * 0.24);
          continue;
        }
        if ((dir === 1 ? p.x > PITCH_W - 210 : p.x < 210) && (p.y < 140 || p.y > PITCH_H - 140) && match.rng() < 0.62) {
          const boxM = match.players.find((m) => m.teamIndex === p.teamIndex && m !== p && !m.sentOff && Math.abs(m.x - oppGoalX) < 210 && Math.abs(m.y - PITCH_H * 0.5) < 130);
          if (boxM) { helpers.applyPass(match, p, boxM, true); continue; }
        }
        if (match.rng() < (nearD < 58 ? 0.78 : 0.34)) {
          const thru = Math.abs(p.x - oppGoalX) < 420 && match.rng() < 0.35;
          const target = chooseBestPassTarget(match, p, thru);
          if (target) { helpers.applyPass(match, p, target, thru); continue; }
        }
      }
      let gx = oppGoalX - p.x, gy = PITCH_H * 0.5 - p.y, gl = Math.hypot(gx, gy) || 1;
      gx /= gl; gy /= gl;
      if (nearOpp && nearD < 65) gy = clamp(gy + (p.y >= nearOpp.y ? 0.75 : -0.75), -1, 1);
      movePlayerToward(p, clamp(p.x + gx * 95, 30, PITCH_W - 30), clamp(p.y + gy * 95, 30, PITCH_H - 30), dt, baseSpd * 0.92, nearD > 65 && p.stamina > 35);
      continue;
    }

    const press = p.teamIndex === 0 ? press0 : press1;
    const oppHasBall = owner && owner.teamIndex !== p.teamIndex;
    if (press[0] === p && (oppHasBall || owner === null)) {
      const dB = Math.hypot(ball.x - p.x, ball.y - p.y);
      movePlayerToward(p, ball.x + ball.vx * 0.14, ball.y + ball.vy * 0.14, dt, baseSpd, dB > 35 && p.stamina > 24);
      if (oppHasBall && dB < 24 && p.tackleCooldown <= 0 && match.rng() < 0.14 * match.diff.pressRate) {
        helpers.attemptTackle(match, p, dB > 16 && match.rng() < 0.22);
      }
      continue;
    }

    const home = computeDynamicHomePosition(match, p);
    p.homeX = home.x; p.homeY = home.y;
    let tx = home.x, ty = home.y;
    if (press[1] === p && oppHasBall && match.diff.pressRate > 0.65) {
      tx = ball.x * 0.55 + home.x * 0.45; ty = ball.y * 0.55 + home.y * 0.45;
    } else if (oppHasBall && (p.role === 'DF' || p.role === 'MF')) {
      let mark = null, md = 140;
      for (const o of match.players) {
        if (o.sentOff || o.teamIndex === p.teamIndex || o === owner || o.role === 'GK') continue;
        const d = Math.hypot(o.x - home.x, o.y - home.y);
        if (d < md) { md = d; mark = o; }
      }
      if (mark) { tx = mark.x - dir * 18; ty = mark.y * 0.75 + home.y * 0.25; }
    }
    for (const other of match.players) {
      if (other === p || other.sentOff || other.teamIndex !== p.teamIndex) continue;
      const d = Math.hypot(p.x - other.x, p.y - other.y);
      if (d > 0.1 && d < 34) { tx += ((p.x - other.x) / d) * (34 - d) * 0.8; ty += ((p.y - other.y) / d) * (34 - d) * 0.8; }
    }
    const dH = Math.hypot(tx - p.x, ty - p.y);
    movePlayerToward(p, tx, ty, dt, baseSpd * 0.95, dH > 150 && p.stamina > 50);
    if (dH < 12) p.facing = Math.atan2(ball.y - p.y, ball.x - p.x);
  }
}
