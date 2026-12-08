// Broadcast-angle Canvas 2D stadium, pre-rendered crowd stands, pitch, goals, footballers, and weather.
import {
  LOGICAL_W, LOGICAL_H, PITCH_W, PITCH_H, GOAL_W, GOAL_DEPTH, GOAL_HEIGHT,
  PENALTY_AREA_W, PENALTY_AREA_H, SIX_YARD_W, SIX_YARD_H, PENALTY_SPOT_DIST,
  CENTER_CIRCLE_R, SPONSORS, createRng,
} from './teams-data.js';

const FONT = (sz, w = 700) => `${w} ${sz}px "Segoe UI", system-ui, sans-serif`;
const PI2 = Math.PI * 2;
const poly = (ctx, pts, fill, stroke, lw = 1) => {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
};

export function worldToScreen(wx, wy, wz, cam) {
  const cx = cam ? cam.x : PITCH_W * 0.5, cy = cam ? cam.y : PITCH_H * 0.5, z = cam?.zoom || 1;
  const ps = (0.85 + (wy / PITCH_H) * 0.25) * z;
  return { x: LOGICAL_W * 0.5 + (wx - cx) * 1.24 * ps, y: LOGICAL_H * 0.54 + (wy - cy) * 0.8 * z - (wz || 0) * 1.15 * ps, scale: ps };
}

export function screenToWorld(sx, sy, cam) {
  const cx = cam ? cam.x : PITCH_W * 0.5, cy = cam ? cam.y : PITCH_H * 0.5, z = cam?.zoom || 1;
  const wy = cy + (sy - LOGICAL_H * 0.54) / (0.8 * z);
  const ps = (0.85 + Math.max(-0.2, Math.min(1.2, wy / PITCH_H)) * 0.25) * z;
  return { x: cx + (sx - LOGICAL_W * 0.5) / (1.24 * ps), y: wy };
}

export function createStadiumRenderer() {
  let northCrowd = null, southCrowd = null, crowdKey = '';

  function buildCrowdStrip(w, h, t0, t1, night, seed) {
    const off = document.createElement('canvas'); off.width = w; off.height = h;
    const c = off.getContext('2d'), rng = createRng(seed);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, night ? '#0b1020' : '#1e293b'); g.addColorStop(1, night ? '#172038' : '#334155');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = night ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)';
    for (let y = 10; y < h; y += 11) c.fillRect(0, y, w, 2);
    c.fillStyle = night ? '#0f172a' : '#475569';
    for (let x = 95; x < w; x += 190) c.fillRect(x, 0, 16, h);

    const neut = ['#e2e8f0', '#94a3b8', '#facc15', '#38bdf8', '#f8fafc', '#475569'];
    const skin = ['#e2b38c', '#c68a5c', '#9d6840', '#d49e73'];
    for (let row = 0; row < Math.floor((h - 14) / 7); row++) {
      const y = 10 + row * 7;
      for (let col = 0; col < Math.floor(w / 6.5); col++) {
        const x = col * 6.5 + (row % 2) * 3;
        if ((x % 190 > 93 && x % 190 < 113) || rng() < 0.08) continue;
        const aw = x > w * 0.64, pk = rng();
        c.fillStyle = pk < 0.56 ? (aw ? t1.kit.shirt : t0.kit.shirt) : pk < 0.72 ? (aw ? t1.kit.accent : t0.kit.accent) : neut[Math.floor(rng() * neut.length)];
        const jx = x + (rng() - 0.5) * 2.2, jy = y + (rng() - 0.5) * 1.8;
        c.fillRect(jx - 2.3, jy, 4.6, 4.2);
        c.fillStyle = skin[Math.floor(rng() * skin.length)]; c.fillRect(jx - 1.4, jy - 2.3, 2.8, 2.5);
      }
    }
    c.fillStyle = '#090d16'; c.fillRect(0, h - 8, w, 8);
    c.fillStyle = t0.kit.shirt; c.fillRect(0, h - 8, w * 0.62, 3);
    c.fillStyle = t1.kit.shirt; c.fillRect(w * 0.62, h - 8, w * 0.38, 3);
    return off;
  }

  function renderMatchScene(ctx, match, tSec) {
    const night = match.settings.timeOfDay === 'night', rain = match.settings.weather === 'rain', cam = match.camera;
    const key = `${match.teams[0].id}|${match.teams[1].id}|${night}`;
    if (key !== crowdKey && typeof document !== 'undefined') {
      crowdKey = key;
      northCrowd = buildCrowdStrip(1600, 150, match.teams[0], match.teams[1], night, 101);
      southCrowd = buildCrowdStrip(1600, 74, match.teams[0], match.teams[1], night, 202);
    }

    const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    sky.addColorStop(0, night ? '#050915' : '#1e3a5f'); sky.addColorStop(0.28, night ? '#0c162d' : '#385f8c'); sky.addColorStop(1, night ? '#09121e' : '#1b3626');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    const farTop = worldToScreen(PITCH_W * 0.5, 0, 0, cam).y, standOffX = -(cam.x - PITCH_W * 0.5) * 0.45 - 160, standY = Math.max(-18, farTop - 168);
    if (northCrowd) {
      const sw = northCrowd.width / 16;
      for (let i = 0; i < 16; i++) {
        const wv = Math.sin(tSec * 3.8 + i * 0.55) * (1.2 + match.crowdJump * 6.5);
        const jp = match.crowdJump > 0.05 ? Math.abs(Math.sin(tSec * 14 + i * 1.1)) * match.crowdJump * 7 : 0;
        ctx.drawImage(northCrowd, i * sw, 0, sw, northCrowd.height, standOffX + i * sw, standY - jp + wv * 0.4, sw + 1, 146);
      }
    }
    if (night || match.crowdJump > 0.2) {
      ctx.fillStyle = 'rgba(255,255,240,0.85)';
      for (let i = 0; i < (match.crowdJump > 0.2 ? 22 : 8); i++) {
        const ph = (tSec * 2.3 + i * 1.73) % 3.1;
        if (ph < 0.16) { ctx.beginPath(); ctx.arc(((i * 197 + 83) % 1240) + 20, standY + 18 + ((i * 53) % 105), 2.2 + (0.16 - ph) * 14, 0, PI2); ctx.fill(); }
      }
    }

    drawTurfAndBoards(ctx, cam, tSec, night, rain);
    drawPitchMarkings(ctx, cam, tSec);

    const rf = match.phase === 'replay' && match.replay.active && match.replay.frames.length
      ? match.replay.frames[Math.min(match.replay.frames.length - 1, Math.floor(match.replay.index))] : null;
    const bPos = rf ? rf.ball : match.ball;

    drawGoal(ctx, 0, cam, match.netRipple[0], tSec, false);
    drawGoal(ctx, 1, cam, match.netRipple[1], tSec, false);

    if (match.isPenaltyPractice && match.practice?.phase === 'aim') drawAimReticle(ctx, PITCH_W, match.practice.aimY, match.practice.aimZ, cam, tSec);
    else if (match.phase === 'shootout' && match.shootout?.phase === 'aim' && match.shootout.turnTeam === 0 && match.mode !== 'watch') drawAimReticle(ctx, PITCH_W, match.shootout.aimY, 12, cam, tSec);

    const items = [{ t: 'b', y: bPos.y + 1 }];
    for (let i = 0; i < match.players.length; i++) {
      const snap = rf ? rf.players[i] : match.players[i];
      if (!snap.sentOff) items.push({ t: 'p', y: snap.y, p: match.players[i], snap });
    }
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.t === 'p' ? drawFootballer(ctx, match, it.p, it.snap, cam, rf !== null) : drawBall(ctx, bPos, match.ball.trail, cam, tSec);

    drawGoal(ctx, 0, cam, match.netRipple[0], tSec, true);
    drawGoal(ctx, 1, cam, match.netRipple[1], tSec, true);

    const nearBot = worldToScreen(PITCH_W * 0.5, PITCH_H, 0, cam).y;
    if (southCrowd && nearBot < LOGICAL_H - 8) {
      const jp = match.crowdJump > 0.05 ? Math.abs(Math.sin(tSec * 13)) * match.crowdJump * 5 : 0;
      ctx.drawImage(southCrowd, standOffX, Math.max(LOGICAL_H - 64, nearBot + 26) - jp, southCrowd.width, 72);
    }
    drawLighting(ctx, night, rain);
    if (rain) drawRain(ctx, match.rainDrops);
    if (match.confetti?.length) drawConfetti(ctx, match.confetti);
  }

  function quad(ctx, cam, x0, y0, x1, y1, fill) {
    poly(ctx, [worldToScreen(x0, y0, 0, cam), worldToScreen(x1, y0, 0, cam), worldToScreen(x1, y1, 0, cam), worldToScreen(x0, y1, 0, cam)], fill);
  }

  function drawTurfAndBoards(ctx, cam, tSec, night, rain) {
    quad(ctx, cam, -72, -38, PITCH_W + 72, PITCH_H + 55, night ? '#103422' : '#1b5333');
    const sw = PITCH_W / 14;
    const c1 = night ? (rain ? '#1b643b' : '#1f6f42') : (rain ? '#2a7b47' : '#2f8a4e');
    const c2 = night ? (rain ? '#155231' : '#185b36') : (rain ? '#236a3c' : '#277843');
    for (let i = 0; i < 14; i++) quad(ctx, cam, i * sw, 0, (i + 1) * sw, PITCH_H, i % 2 ? c2 : c1);
    if (rain) {
      const a = worldToScreen(0, 0, 0, cam), b = worldToScreen(PITCH_W, PITCH_H, 0, cam);
      const wg = ctx.createLinearGradient(0, a.y, 0, b.y);
      wg.addColorStop(0, 'rgba(148,210,255,0.08)'); wg.addColorStop(0.5, 'rgba(255,255,255,0.05)'); wg.addColorStop(1, 'rgba(15,23,42,0.1)');
      ctx.fillStyle = wg; ctx.fillRect(0, a.y, LOGICAL_W, b.y - a.y);
    }
    // Rotating LED sponsor boards along far touchline
    const segW = PITCH_W / 8, sh = ((Math.floor(Math.max(0, tSec) * 0.25) % SPONSORS.length) + SPONSORS.length) % SPONSORS.length;
    for (let i = 0; i < 8; i++) {
      const sp = SPONSORS[(i + sh) % SPONSORS.length];
      const bl = worldToScreen(i * segW + 2, -18, 0, cam), br = worldToScreen((i + 1) * segW - 2, -18, 0, cam);
      const tl = worldToScreen(i * segW + 2, -18, 17, cam), tr = worldToScreen((i + 1) * segW - 2, -18, 17, cam);
      poly(ctx, [tl, tr, br, bl], sp.bg);
      ctx.strokeStyle = night ? sp.accent : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y); ctx.stroke();
      if (br.x - bl.x > 55) { ctx.fillStyle = sp.fg; ctx.font = FONT(Math.max(8, Math.min(11, (br.x - bl.x) * 0.082))); ctx.textAlign = 'center'; ctx.fillText(sp.name, (tl.x + br.x) * 0.5, (tl.y + br.y) * 0.5 + 3.5); }
    }
    ctx.textAlign = 'left';
  }

  function drawPitchMarkings(ctx, cam, tSec) {
    const ln = (x0, y0, x1, y1) => { const a = worldToScreen(x0, y0, 0, cam), b = worldToScreen(x1, y1, 0, cam); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
    const bx = (x, y, w, h) => poly(ctx, [worldToScreen(x, y, 0, cam), worldToScreen(x + w, y, 0, cam), worldToScreen(x + w, y + h, 0, cam), worldToScreen(x, y + h, 0, cam)], null, 'rgba(248,250,252,0.88)', 2.1);
    const arc = (cx, cy, r, a0, a1, n = 24) => { ctx.beginPath(); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n), p = worldToScreen(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0, cam); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); };
    ctx.save(); ctx.strokeStyle = 'rgba(248,250,252,0.88)'; ctx.lineWidth = 2.1; ctx.fillStyle = '#f8fafc';
    bx(0, 0, PITCH_W, PITCH_H); ln(PITCH_W * 0.5, 0, PITCH_W * 0.5, PITCH_H); arc(PITCH_W * 0.5, PITCH_H * 0.5, CENTER_CIRCLE_R, 0, PI2, 36);
    const py = (PITCH_H - PENALTY_AREA_H) * 0.5, sy = (PITCH_H - SIX_YARD_H) * 0.5;
    bx(0, py, PENALTY_AREA_W, PENALTY_AREA_H); bx(0, sy, SIX_YARD_W, SIX_YARD_H);
    bx(PITCH_W - PENALTY_AREA_W, py, PENALTY_AREA_W, PENALTY_AREA_H); bx(PITCH_W - SIX_YARD_W, sy, SIX_YARD_W, SIX_YARD_H);
    arc(PENALTY_SPOT_DIST, PITCH_H * 0.5, 91.5, -0.65, 0.65, 16); arc(PITCH_W - PENALTY_SPOT_DIST, PITCH_H * 0.5, 91.5, Math.PI - 0.65, Math.PI + 0.65, 16);
    [[PITCH_W * 0.5, 3.5], [PENALTY_SPOT_DIST, 3], [PITCH_W - PENALTY_SPOT_DIST, 3]].forEach(([sx, r]) => { const p = worldToScreen(sx, PITCH_H * 0.5, 0, cam); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, PI2); ctx.fill(); });
    [[0, 0, 0], [PITCH_W, 0, Math.PI * 0.5], [PITCH_W, PITCH_H, Math.PI], [0, PITCH_H, Math.PI * 1.5]].forEach(([cx, cy, a0], i) => {
      arc(cx, cy, 14, a0, a0 + Math.PI * 0.5, 6);
      const b = worldToScreen(cx, cy, 0, cam), t = worldToScreen(cx, cy, 18, cam);
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(t.x, t.y); ctx.stroke();
      ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(t.x + 11, t.y + 3 + Math.sin(tSec * 7 + i) * 3); ctx.lineTo(t.x, t.y + 7); ctx.closePath(); ctx.fill();
    });
    ctx.restore();
  }

  function drawGoal(ctx, side, cam, ripple, tSec, front) {
    const xf = side ? PITCH_W : 0, xb = side ? PITCH_W + GOAL_DEPTH : -GOAL_DEPTH;
    const yt = PITCH_H * 0.5 - GOAL_W * 0.5, yb = PITCH_H * 0.5 + GOAL_W * 0.5;
    const fTB = worldToScreen(xf, yt, 0, cam), fBB = worldToScreen(xf, yb, 0, cam), fTT = worldToScreen(xf, yt, GOAL_HEIGHT, cam), fBT = worldToScreen(xf, yb, GOAL_HEIGHT, cam);
    if (front) {
      ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(fTB.x, fTB.y); ctx.lineTo(fTT.x, fTT.y); ctx.lineTo(fBT.x, fBT.y); ctx.lineTo(fBB.x, fBB.y); ctx.stroke(); ctx.restore(); return;
    }
    const rip = ripple > 0.01 ? Math.sin(tSec * 28) * ripple * 6 * (side ? 1 : -1) : 0;
    const bTB = worldToScreen(xb + rip, yt + 4, 0, cam), bBB = worldToScreen(xb + rip, yb - 4, 0, cam);
    const bTT = worldToScreen(xb + rip, yt + 4, GOAL_HEIGHT - 3, cam), bBT = worldToScreen(xb + rip, yb - 4, GOAL_HEIGHT - 3, cam);
    poly(ctx, [fTT, bTT, bBT, bBB, fBB, fTB], 'rgba(241,245,249,0.14)');
    ctx.strokeStyle = 'rgba(226,232,240,0.36)'; ctx.lineWidth = 1;
    for (let i = 1; i <= 6; i++) {
      const y = yt + (yb - yt) * (i / 7), wv = ripple > 0.01 ? Math.sin(tSec * 30 + i) * ripple * 7 : 0;
      const p1 = worldToScreen(xf, y, GOAL_HEIGHT, cam), p2 = worldToScreen(xb + wv, y, GOAL_HEIGHT - 3, cam), p3 = worldToScreen(xb + wv, y, 0, cam);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.stroke();
    }
    for (let j = 1; j <= 4; j++) {
      const z = (GOAL_HEIGHT * j) / 5, wv = ripple > 0.01 ? Math.cos(tSec * 25 + j) * ripple * 5 : 0;
      const a = worldToScreen(xb + wv, yt + 4, z, cam), b = worldToScreen(xb + wv, yb - 4, z, cam);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(203,213,225,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(fTT.x, fTT.y); ctx.lineTo(bTT.x, bTT.y); ctx.lineTo(bTB.x, bTB.y); ctx.moveTo(fBT.x, fBT.y); ctx.lineTo(bBT.x, bBT.y); ctx.lineTo(bBB.x, bBB.y); ctx.moveTo(bTT.x, bTT.y); ctx.lineTo(bBT.x, bBT.y); ctx.stroke();
  }

  function drawFootballer(ctx, match, p, snap, cam, isReplay) {
    const pt = worldToScreen(snap.x, snap.y, 0, cam), s = pt.scale, team = match.teams[p.teamIndex];
    const isGK = p.role === 'GK', isAct = !isReplay && match.mode !== 'watch' && p.id === match.activePlayerId, hasB = !isReplay && match.ball.ownerId === p.id;
    ctx.save(); ctx.translate(pt.x, pt.y);
    if (isAct || hasB) {
      ctx.strokeStyle = isAct ? '#facc15' : 'rgba(255,255,255,0.72)'; ctx.lineWidth = isAct ? 2.4 : 1.6;
      ctx.beginPath(); ctx.ellipse(0, 1, (isAct ? 13 : 11.5) * s, (isAct ? 6.2 : 5.4) * s, 0, 0, PI2); ctx.stroke();
      if (isAct) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(0, -33 * s); ctx.lineTo(-4.5 * s, -40 * s); ctx.lineTo(4.5 * s, -40 * s); ctx.closePath(); ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.beginPath(); ctx.ellipse(2 * s, 2 * s, 9.5 * s, 4.5 * s, 0, 0, PI2); ctx.fill();
    if (snap.diveTimer > 0) ctx.rotate((snap.diveDir || 1) * 1.05);
    else if (!isReplay && p.tackleTimer > 0.14) ctx.rotate(Math.cos(snap.facing) >= 0 ? 0.65 : -0.65);

    const str = Math.sin(snap.animPhase * 1.4) * 4.5 * s;
    const shirt = isGK ? team.kit.gkShirt : team.kit.shirt, acc = isGK ? '#fff' : team.kit.accent;
    ctx.strokeStyle = isGK ? shirt : team.kit.socks; ctx.lineWidth = 3.2 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-2.6 * s, -8 * s); ctx.lineTo(-2.6 * s + str * 0.55, 0); ctx.moveTo(2.6 * s, -8 * s); ctx.lineTo(2.6 * s - str * 0.55, 0); ctx.stroke();
    ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(-2.6 * s + str * 0.55, 0.5 * s, 2.2 * s, 0, PI2); ctx.arc(2.6 * s - str * 0.55, 0.5 * s, 2.2 * s, 0, PI2); ctx.fill();
    ctx.fillStyle = isGK ? team.kit.gkShorts : team.kit.shorts; ctx.fillRect(-5.4 * s, -12.5 * s, 10.8 * s, 5.5 * s);

    const jx = -6 * s, jy = -21.5 * s, jw = 12 * s, jh = 9.8 * s;
    ctx.save(); ctx.beginPath(); ctx.roundRect(jx, jy, jw, jh, 2.4 * s); ctx.clip();
    ctx.fillStyle = shirt; ctx.fillRect(jx, jy, jw, jh);
    if (!isGK) {
      ctx.fillStyle = acc;
      if (team.kit.pattern === 'stripes') { ctx.fillRect(jx + jw * 0.16, jy, jw * 0.18, jh); ctx.fillRect(jx + jw * 0.66, jy, jw * 0.18, jh); }
      else if (team.kit.pattern === 'hoops') { ctx.fillRect(jx, jy + jh * 0.25, jw, jh * 0.22); ctx.fillRect(jx, jy + jh * 0.68, jw, jh * 0.2); }
      else if (team.kit.pattern === 'sash') { ctx.beginPath(); ctx.moveTo(jx, jy); ctx.lineTo(jx + jw * 0.36, jy); ctx.lineTo(jx + jw, jy + jh); ctx.lineTo(jx + jw * 0.64, jy + jh); ctx.closePath(); ctx.fill(); }
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.roundRect(jx, jy, jw, jh, 2.4 * s); ctx.stroke();
    ctx.fillStyle = isLight(shirt) ? '#0f172a' : '#fff'; ctx.font = FONT(Math.max(6.5, 7.5 * s)); ctx.textAlign = 'center'; ctx.fillText(String(p.number), 0, -14.2 * s);
    ctx.strokeStyle = p.skin; ctx.lineWidth = 2.2 * s;
    ctx.beginPath(); ctx.moveTo(-6 * s, -20 * s); ctx.lineTo(-8.2 * s, -14 * s - str * 0.35); ctx.moveTo(6 * s, -20 * s); ctx.lineTo(8.2 * s, -14 * s + str * 0.35); ctx.stroke();
    ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(0, -25.5 * s, 4.4 * s, 0, PI2); ctx.fill();
    ctx.fillStyle = p.hairColor; ctx.beginPath(); ctx.arc(0, -26.4 * s, 4.3 * s, Math.PI, PI2); ctx.fill();
    if (p.hairStyle === 2) ctx.fillRect(-3.6 * s, -30.5 * s, 7.2 * s, 2.2 * s);
    ctx.fillStyle = 'rgba(15,23,42,0.65)'; ctx.beginPath(); ctx.arc(Math.cos(snap.facing) * 3.4 * s, -25.2 * s + Math.sin(snap.facing) * 1.4 * s, 1.1 * s, 0, PI2); ctx.fill();
    ctx.restore();

    if (isAct) {
      ctx.save(); ctx.font = FONT(10); ctx.textAlign = 'center';
      const lbl = p.shortName.toUpperCase(), tw = ctx.measureText(lbl).width + 10, st = Math.max(0, Math.min(1, p.stamina / 100));
      ctx.fillStyle = 'rgba(15,23,42,0.82)'; ctx.beginPath(); ctx.roundRect(pt.x - tw * 0.5, pt.y + 8, tw, 15, 4); ctx.fill();
      ctx.fillStyle = '#fef08a'; ctx.fillText(lbl, pt.x, pt.y + 19);
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(pt.x - 14, pt.y + 25, 28, 3.5);
      ctx.fillStyle = st > 0.35 ? '#22c55e' : '#ef4444'; ctx.fillRect(pt.x - 14, pt.y + 25, 28 * st, 3.5);
      ctx.restore();
    }
    if (!isReplay && p.cardBadgeTimer > 0 && p.cardBadgeColor) { ctx.fillStyle = p.cardBadgeColor === 'red' ? '#ef4444' : '#facc15'; ctx.fillRect(pt.x + 8, pt.y - 42 * s, 8, 11); }
  }

  function drawBall(ctx, b, trail, cam, tSec) {
    const sh = worldToScreen(b.x, b.y, 0, cam), pos = worldToScreen(b.x, b.y, b.z, cam), r = (4.8 + Math.min(2.2, (b.z || 0) * 0.04)) * pos.scale;
    if (trail?.length > 2) trail.forEach((tp, i) => { const p = worldToScreen(tp.x, tp.y, tp.z, cam); ctx.fillStyle = `rgba(255,255,255,${(((i + 1) / trail.length) * 0.28).toFixed(3)})`; ctx.beginPath(); ctx.arc(p.x, p.y, r * (0.4 + 0.5 * (i / trail.length)), 0, PI2); ctx.fill(); });
    const sc = Math.max(0.45, 1 - (b.z || 0) / 110);
    ctx.fillStyle = `rgba(0,0,0,${(0.38 * sc).toFixed(2)})`; ctx.beginPath(); ctx.ellipse(sh.x, sh.y + 1, 5.5 * sh.scale * sc, 2.8 * sh.scale * sc, 0, 0, PI2); ctx.fill();
    ctx.save(); ctx.translate(pos.x, pos.y);
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.15, 0, 0, r);
    g.addColorStop(0, '#fff'); g.addColorStop(0.75, '#e2e8f0'); g.addColorStop(1, '#94a3b8');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, PI2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 3; i++) { const a = tSec * 8 + b.x * 0.08 + i * 2.094; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.24, 0, PI2); ctx.fill(); }
    ctx.restore();
  }

  function drawAimReticle(ctx, gx, ay, az, cam, tSec) {
    const p = worldToScreen(gx, ay, az, cam), r = 13 * (1 + Math.sin(tSec * 8) * 0.12);
    ctx.save(); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, PI2); ctx.moveTo(p.x - 18, p.y); ctx.lineTo(p.x + 18, p.y); ctx.moveTo(p.x, p.y - 18); ctx.lineTo(p.x, p.y + 18); ctx.stroke(); ctx.restore();
  }

  function drawLighting(ctx, night, rain) {
    if (night) {
      [[65, 390], [LOGICAL_W - 65, LOGICAL_W - 390]].forEach(([sx, tx]) => {
        const l = ctx.createRadialGradient(sx, 14, 4, sx, 14, 72);
        l.addColorStop(0, 'rgba(255,253,240,0.95)'); l.addColorStop(0.25, 'rgba(219,234,254,0.45)'); l.addColorStop(1, 'rgba(219,234,254,0)');
        ctx.fillStyle = l; ctx.beginPath(); ctx.arc(sx, 14, 72, 0, PI2); ctx.fill();
        const c = ctx.createLinearGradient(sx, 14, tx, 440);
        c.addColorStop(0, rain ? 'rgba(186,230,253,0.16)' : 'rgba(224,242,254,0.11)'); c.addColorStop(1, 'rgba(224,242,254,0)');
        poly(ctx, [{ x: sx - 22, y: 14 }, { x: sx + 22, y: 14 }, { x: tx + 240, y: 440 }, { x: tx - 240, y: 440 }], c);
      });
      const v = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 260, LOGICAL_W * 0.5, LOGICAL_H * 0.5, 760);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,6,23,0.36)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    } else {
      const s = ctx.createLinearGradient(0, 0, LOGICAL_W * 0.7, LOGICAL_H * 0.6);
      s.addColorStop(0, rain ? 'rgba(148,163,184,0.18)' : 'rgba(254,249,195,0.12)'); s.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = s; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }
  }

  function drawRain(ctx, drops) {
    ctx.save(); ctx.strokeStyle = 'rgba(203,235,255,0.36)'; ctx.lineWidth = 1.25; ctx.beginPath();
    for (const r of drops) { ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - r.len * 0.26, r.y + r.len); }
    ctx.stroke(); ctx.strokeStyle = 'rgba(224,242,254,0.24)'; ctx.lineWidth = 1;
    for (let i = 0; i < drops.length; i += 5) { const r = drops[i]; if (r.y > 190 && r.y < 640 && r.splash < 0.35) { const rad = 2 + r.splash * 18; ctx.beginPath(); ctx.ellipse(r.x, r.y, rad, rad * 0.45, 0, 0, PI2); ctx.stroke(); } }
    ctx.restore();
  }

  function drawConfetti(ctx, ps) {
    for (const p of ps) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.55); ctx.restore(); }
  }

  return { renderMatchScene, drawConfetti };
}

export function drawKitPreview(ctx, team, cx, cy, scale = 1, num = 10) {
  const k = team.kit;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 48, 28, 8, 0, 0, PI2); ctx.fill();
  ctx.fillStyle = k.socks; ctx.fillRect(-13, 30, 9, 17); ctx.fillRect(4, 30, 9, 17);
  ctx.fillStyle = k.accent; ctx.fillRect(-13, 33, 9, 3); ctx.fillRect(4, 33, 9, 3);
  ctx.fillStyle = k.shorts; ctx.beginPath(); ctx.roundRect(-17, 12, 34, 19, 3); ctx.fill();
  const outline = () => {
    ctx.beginPath(); ctx.moveTo(-16, -24); ctx.lineTo(-29, -11); ctx.lineTo(-22, -2); ctx.lineTo(-16, -8); ctx.lineTo(-16, 13);
    ctx.lineTo(16, 13); ctx.lineTo(16, -8); ctx.lineTo(22, -2); ctx.lineTo(29, -11); ctx.lineTo(16, -24); ctx.closePath();
  };
  ctx.save(); outline(); ctx.clip();
  ctx.fillStyle = k.shirt; ctx.fillRect(-30, -26, 60, 42);
  ctx.fillStyle = k.accent;
  if (k.pattern === 'stripes') { ctx.fillRect(-12, -26, 6, 42); ctx.fillRect(-2, -26, 6, 42); ctx.fillRect(8, -26, 6, 42); }
  else if (k.pattern === 'hoops') { ctx.fillRect(-30, -17, 60, 7); ctx.fillRect(-30, -3, 60, 7); }
  else if (k.pattern === 'sash') { ctx.beginPath(); ctx.moveTo(-22, -26); ctx.lineTo(-6, -26); ctx.lineTo(22, 15); ctx.lineTo(6, 15); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.4; outline(); ctx.stroke();
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, -24, 6.5, 0, Math.PI); ctx.fill();
  ctx.fillStyle = isLight(k.shirt) ? '#0f172a' : '#fff'; ctx.font = FONT(13, 800); ctx.textAlign = 'center'; ctx.fillText(String(num), 0, 2);
  ctx.restore();
}

function isLight(hex) {
  return hex && hex[0] === '#' && hex.length >= 7 && parseInt(hex.slice(1, 3), 16) * 0.299 + parseInt(hex.slice(3, 5), 16) * 0.587 + parseInt(hex.slice(5, 7), 16) * 0.114 > 180;
}
