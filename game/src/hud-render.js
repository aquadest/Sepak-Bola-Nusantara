// Broadcast TV HUD: scoreboard bug, lower-thirds, commentary ticker, minimap, power bar, goal celebration, replay.
import { LOGICAL_W, LOGICAL_H, PITCH_W, PITCH_H } from './teams-data.js';

const F = (sz, w = 800) => `${w} ${sz}px "Segoe UI", system-ui, sans-serif`;
function rbox(ctx, x, y, w, h, r, fill, stroke = null, lw = 1) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function txt(ctx, s, x, y, sz = 12, col = '#fff', w = 800, align = 'left') {
  ctx.fillStyle = col; ctx.font = F(sz, w); ctx.textAlign = align; ctx.fillText(String(s), x, y);
}

export function renderMatchHUD(ctx, match, commentary, uiMeta, timeSec) {
  const { matchSpeed, isMuted } = uiMeta;
  drawScoreboardBug(ctx, match, matchSpeed, isMuted);
  drawTopRightBadge(ctx, match, matchSpeed, isMuted);
  if (match.bannerText && match.phase !== 'goal_celebration' && match.phase !== 'replay') drawEventBanner(ctx, match.bannerText);
  if (match.isPenaltyPractice && match.practice) drawPenaltyPracticeHUD(ctx, match);
  else if (match.phase === 'shootout' && match.shootout) drawShootoutHUD(ctx, match);
  if (match.lowerThird && !match.isPenaltyPractice) drawLowerThird(ctx, match, match.lowerThird);
  if (match.mode !== 'watch' && match.phase !== 'goal_celebration' && match.phase !== 'replay') drawPlayerPanel(ctx, match);
  if (!match.isPenaltyPractice && match.phase !== 'goal_celebration') drawTacticalMinimap(ctx, match);
  if (commentary) drawCommentaryTicker(ctx, commentary.getState(), timeSec);
  if (match.phase === 'goal_celebration' && match.goalOverlay) drawGoalOverlay(ctx, match, timeSec);
  if (match.phase === 'replay' && match.replay.active) drawReplayOverlay(ctx, timeSec);
}

function drawScoreboardBug(ctx, match, speed, isMuted) {
  const t0 = match.teams[0], t1 = match.teams[1], x = 22, y = 18, ry = 38;
  ctx.save();
  rbox(ctx, x, y, 316, 20, [6, 6, 0, 0], 'rgba(15,23,42,0.92)');
  txt(ctx, 'LIGA NUSANTARA', x + 10, y + 14, 10, '#facc15');
  const hl = match.isPenaltyPractice ? 'LATIHAN PENALTI' : match.phase === 'shootout' ? 'ADU PENALTI' : ['', 'BABAK 1', 'BABAK 2', 'ET 1', 'ET 2'][match.half] || 'LAGA';
  txt(ctx, hl, x + 306, y + 14, 10, '#cbd5e1', 800, 'right');

  rbox(ctx, x, ry, 316, 36, [0, 0, 7, 7], 'rgba(15,23,42,0.94)', 'rgba(255,255,255,0.14)');
  ctx.fillStyle = t0.kit.shirt; ctx.fillRect(x + 4, ry + 4, 8, 28);
  txt(ctx, t0.shortName, x + 18, ry + 23, 15);
  rbox(ctx, x + 76, ry + 5, 68, 26, 4, '#facc15');
  txt(ctx, `${match.score[0]} - ${match.score[1]}`, x + 110, ry + 24, 18, '#0f172a', 900, 'center');
  txt(ctx, t1.shortName, x + 154, ry + 23, 15);
  ctx.fillStyle = t1.kit.shirt; ctx.fillRect(x + 206, ry + 4, 8, 28);

  rbox(ctx, x + 222, ry + 5, 86, 26, 4, '#1e293b');
  const min = Math.floor(match.clockMinutes), sec = Math.floor((match.clockMinutes - min) * 60);
  const clk = match.isPenaltyPractice ? `${Math.min(match.practice.kickIndex + 1, 10)}/10` : `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  txt(ctx, clk, x + 265, ry + 23, 15, '#38bdf8', 800, 'center');
  if (match.stats.redCards[0] > 0) { ctx.fillStyle = '#ef4444'; ctx.fillRect(x + 62, ry + 8, 6, 9); }
  if (match.stats.redCards[1] > 0) { ctx.fillStyle = '#ef4444'; ctx.fillRect(x + 195, ry + 8, 6, 9); }

  rbox(ctx, x, ry + 41, 212, 20, 5, 'rgba(15,23,42,0.78)');
  txt(ctx, `${match.settings.timeOfDay === 'night' ? 'MALAM' : 'SIANG'} · ${match.settings.weather === 'rain' ? 'HUJAN' : 'CERAH'} · ${speed}x · ${isMuted ? 'BISU' : 'AUDIO'}`, x + 10, ry + 54, 10, '#cbd5e1', 600);
  ctx.restore();
}

function drawTopRightBadge(ctx, match, speed, isMuted) {
  const x = LOGICAL_W - 228;
  ctx.save();
  rbox(ctx, x, 18, 206, 30, 6, 'rgba(15,23,42,0.84)', 'rgba(255,255,255,0.12)');
  ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(x + 14, 33, 4.5, 0, Math.PI * 2); ctx.fill();
  txt(ctx, match.mode === 'watch' ? 'AI vs AI · LANGSUNG' : match.isPenaltyPractice ? 'LATIHAN PENALTI' : 'SIARAN HD · P Jeda', x + 26, 37, 11, '#f8fafc', 700);
  rbox(ctx, x, 53, 206, 20, 5, 'rgba(15,23,42,0.72)');
  txt(ctx, `F: ${speed}x  ·  M: ${isMuted ? 'Hidupkan' : 'Bisukan'}  ·  P: Jeda`, x + 10, 66, 10, '#94a3b8', 600);
  ctx.restore();
}

function drawEventBanner(ctx, b) {
  const x = LOGICAL_W * 0.5 - 170;
  ctx.save(); rbox(ctx, x, 20, 340, 48, 8, 'rgba(15,23,42,0.92)');
  ctx.fillStyle = b.color || '#facc15'; ctx.fillRect(x, 20, 7, 48); ctx.fillRect(x + 333, 20, 7, 48);
  txt(ctx, b.text, LOGICAL_W * 0.5, 43, 16, '#fff', 800, 'center');
  txt(ctx, b.subtext || '', LOGICAL_W * 0.5, 60, 11, '#cbd5e1', 600, 'center');
  ctx.restore();
}

function drawLowerThird(ctx, match, lt) {
  const team = match.teams[lt.teamIndex], x = 22, y = LOGICAL_H - 116, isG = lt.badge.startsWith('GOL');
  ctx.save();
  rbox(ctx, x, y, 310, 54, 7, 'rgba(15,23,42,0.92)', 'rgba(255,255,255,0.14)');
  rbox(ctx, x, y, 9, 54, [7, 0, 0, 7], team.kit.shirt);
  rbox(ctx, x + 18, y + 7, 114, 16, 4, isG ? '#facc15' : team.kit.shirt);
  txt(ctx, lt.badge, x + 24, y + 18, 9.5, isG ? '#0f172a' : '#fff');
  txt(ctx, lt.title, x + 18, y + 36, 15); txt(ctx, lt.subtitle, x + 18, y + 49, 11, '#94a3b8', 600);
  ctx.restore();
}

function drawPlayerPanel(ctx, match) {
  const a = match.players[match.activePlayerId]; if (!a) return;
  const x = LOGICAL_W - 260, y = LOGICAL_H - 122, st = Math.max(0, Math.min(1, a.stamina / 100));
  ctx.save();
  rbox(ctx, x, y, 238, 62, 7, 'rgba(15,23,42,0.88)', 'rgba(255,255,255,0.14)');
  txt(ctx, `#${a.number} ${a.name}`, x + 12, y + 18, 13, '#f8fafc');
  if (a.sprint) txt(ctx, 'SPRINT', x + 228, y + 18, 10, '#facc15', 800, 'right');
  txt(ctx, 'STAMINA', x + 12, y + 34, 9.5, '#94a3b8', 700);
  rbox(ctx, x + 68, y + 26, 156, 9, 4, '#1e293b');
  rbox(ctx, x + 68, y + 26, 156 * st, 9, 4, st > 0.45 ? '#22c55e' : st > 0.2 ? '#f59e0b' : '#ef4444');
  txt(ctx, 'TEMBAK', x + 12, y + 51, 9.5, '#94a3b8', 700);
  rbox(ctx, x + 68, y + 43, 156, 10, 4, '#1e293b');
  const pwr = match.isPenaltyPractice ? (match.practice?.charging ? match.practice.power : 0) : (match.shotCharge.active ? match.shotCharge.value : 0);
  if (pwr > 0.01) {
    const pg = ctx.createLinearGradient(x + 68, 0, x + 224, 0);
    pg.addColorStop(0, '#22c55e'); pg.addColorStop(0.65, '#facc15'); pg.addColorStop(1, '#ef4444');
    rbox(ctx, x + 68, y + 43, 156 * pwr, 10, 4, pg);
  } else txt(ctx, 'J:Umpan · K:Terobosan · L:Tembak', x + 72, y + 51, 9.5, '#64748b', 600);
  ctx.restore();
}

function drawTacticalMinimap(ctx, match) {
  const mw = 186, mh = 114, mx = (LOGICAL_W - mw) * 0.5, my = LOGICAL_H - mh - 52;
  ctx.save(); rbox(ctx, mx - 4, my - 4, mw + 8, mh + 8, 6, 'rgba(10,35,22,0.84)');
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(mx, my, mw, mh);
  ctx.beginPath(); ctx.moveTo(mx + mw * 0.5, my); ctx.lineTo(mx + mw * 0.5, my + mh); ctx.stroke();
  ctx.beginPath(); ctx.arc(mx + mw * 0.5, my + mh * 0.5, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(mx, my + mh * 0.22, mw * 0.15, mh * 0.56); ctx.strokeRect(mx + mw * 0.85, my + mh * 0.22, mw * 0.15, mh * 0.56);
  for (const p of match.players) {
    if (p.sentOff) continue;
    ctx.fillStyle = match.teams[p.teamIndex].kit.shirt;
    ctx.beginPath(); ctx.arc(mx + (p.x / PITCH_W) * mw, my + (p.y / PITCH_H) * mh, p.id === match.activePlayerId ? 4 : 3, 0, Math.PI * 2); ctx.fill();
    if (p.id === match.activePlayerId && match.mode !== 'watch') { ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx + (match.ball.x / PITCH_W) * mw, my + (match.ball.y / PITCH_H) * mh, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawCommentaryTicker(ctx, cs, timeSec) {
  const y = LOGICAL_H - 38;
  ctx.save();
  ctx.fillStyle = cs.highlight ? 'rgba(127,29,29,0.95)' : 'rgba(9,14,26,0.93)'; ctx.fillRect(0, y, LOGICAL_W, 38);
  ctx.fillStyle = cs.highlight ? '#facc15' : '#0284c7'; ctx.fillRect(0, y, LOGICAL_W, 2);
  ctx.fillStyle = cs.highlight ? '#facc15' : '#0ea5e9'; ctx.fillRect(0, y + 2, 148, 36);
  txt(ctx, cs.tag || 'KOMENTAR', 74, y + 24, 11.5, '#0f172a', 900, 'center');
  txt(ctx, cs.text, 166, y + 24, 14, '#f8fafc', 600);
  ctx.fillStyle = '#38bdf8';
  for (let i = 0; i < 4; i++) { const bh = 4 + Math.abs(Math.sin(timeSec * 6 + i * 1.1)) * 12; ctx.fillRect(LOGICAL_W - 36 + i * 6, y + 26 - bh, 3.5, bh); }
  ctx.restore();
}

function drawGoalOverlay(ctx, match, timeSec) {
  const g = match.goalOverlay, team = match.teams[g.teamIndex], by = 178, bh = 142;
  ctx.save();
  const gr = ctx.createLinearGradient(0, by, LOGICAL_W, by);
  gr.addColorStop(0, 'rgba(15,23,42,0.08)'); gr.addColorStop(0.18, 'rgba(15,23,42,0.92)'); gr.addColorStop(0.82, 'rgba(15,23,42,0.92)'); gr.addColorStop(1, 'rgba(15,23,42,0.08)');
  ctx.fillStyle = gr; ctx.fillRect(0, by, LOGICAL_W, bh);
  ctx.fillStyle = team.kit.shirt; ctx.fillRect(140, by, LOGICAL_W - 280, 5);
  ctx.fillStyle = '#facc15'; ctx.fillRect(140, by + bh - 5, LOGICAL_W - 280, 5);
  ctx.save(); ctx.translate(LOGICAL_W * 0.5, by + 68); const sc = 1 + Math.sin(timeSec * 9) * 0.03; ctx.scale(sc, sc);
  txt(ctx, 'GOOOOL!!', 4, 4, 72, '#0f172a', 900, 'center'); txt(ctx, 'GOOOOL!!', 0, 0, 72, '#facc15', 900, 'center');
  ctx.restore();
  txt(ctx, `#${g.scorerNumber} ${g.scorerName.toUpperCase()}  (${g.minute}')`, LOGICAL_W * 0.5, by + 106, 22, '#fff', 800, 'center');
  txt(ctx, `${team.name}${g.assistName ? ` · Umpan: ${g.assistName}` : ''} · ${g.scoreText}`, LOGICAL_W * 0.5, by + 128, 13, '#cbd5e1', 700, 'center');

  const sx = LOGICAL_W - 322, sy = 342, sw = 296, p0 = Math.round(match.stats.possession[0] * 100);
  rbox(ctx, sx, sy, sw, 194, 10, 'rgba(15,23,42,0.93)', 'rgba(250,204,21,0.45)', 1.5);
  txt(ctx, 'STATISTIK PERTANDINGAN', sx + sw * 0.5, sy + 24, 12, '#facc15', 800, 'center');
  txt(ctx, match.teams[0].shortName, sx + 18, sy + 46, 12, match.teams[0].kit.shirt);
  txt(ctx, match.teams[1].shortName, sx + sw - 18, sy + 46, 12, match.teams[1].kit.shirt, 800, 'right');
  [['Penguasaan', `${p0}%`, `${100 - p0}%`], ['Tembakan', match.stats.shots[0], match.stats.shots[1]], ['Tepat Sasaran', match.stats.shotsOnTarget[0], match.stats.shotsOnTarget[1]], ['Sepak Pojok', match.stats.corners[0], match.stats.corners[1]], ['Penyelamatan', match.stats.saves[0], match.stats.saves[1]]].forEach((r, i) => {
    const ry = sy + 72 + i * 24;
    txt(ctx, r[1], sx + 18, ry, 13); txt(ctx, r[2], sx + sw - 18, ry, 13, '#fff', 800, 'right');
    txt(ctx, r[0], sx + sw * 0.5, ry, 11.5, '#94a3b8', 600, 'center');
  });
  ctx.restore();
}

function drawReplayOverlay(ctx, timeSec) {
  ctx.save();
  ctx.strokeStyle = 'rgba(250,204,21,0.5)'; ctx.lineWidth = 4; ctx.strokeRect(8, 8, LOGICAL_W - 16, LOGICAL_H - 16);
  const rx = LOGICAL_W * 0.5 - 125;
  rbox(ctx, rx, 22, 250, 38, 8, 'rgba(15,23,42,0.9)');
  if (Math.sin(timeSec * 8) > -0.2) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(rx + 22, 41, 6, 0, Math.PI * 2); ctx.fill(); }
  txt(ctx, 'TAYANGAN ULANG · REPLAY', rx + 36, 46, 16, '#facc15', 900);
  rbox(ctx, LOGICAL_W * 0.5 - 110, 68, 220, 24, 6, 'rgba(15,23,42,0.8)');
  txt(ctx, 'Tekan SPACE untuk lewati', LOGICAL_W * 0.5, 84, 11.5, '#e2e8f0', 600, 'center');
  ctx.restore();
}

function drawShootoutHUD(ctx, match) {
  const so = match.shootout, x = LOGICAL_W * 0.5 - 220;
  ctx.save(); rbox(ctx, x, 20, 440, 76, 8, 'rgba(15,23,42,0.93)', 'rgba(250,204,21,0.4)', 1.5);
  txt(ctx, `ADU PENALTI · SKOR ${so.score[0]} - ${so.score[1]}`, LOGICAL_W * 0.5, 38, 12, '#facc15', 800, 'center');
  for (let t = 0; t < 2; t++) {
    const ry = 56 + t * 22; txt(ctx, match.teams[t].shortName, x + 22, ry + 4, 12);
    for (let k = 0; k < Math.max(5, so.kicks[t].length); k++) {
      ctx.beginPath(); ctx.arc(x + 90 + k * 28, ry, 7, 0, Math.PI * 2);
      if (k < so.kicks[t].length) { ctx.fillStyle = so.kicks[t][k] ? '#22c55e' : '#ef4444'; ctx.fill(); } else { ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
  }
  txt(ctx, so.lastResult || (so.turnTeam === 0 ? 'W/S: Arah · L/J: Tembak' : 'W/S: Gerak Kiper!'), x + 424, 74, 11, '#38bdf8', 700, 'right');
  ctx.restore();
}

function drawPenaltyPracticeHUD(ctx, match) {
  const pr = match.practice, x = LOGICAL_W * 0.5 - 240;
  ctx.save(); rbox(ctx, x, 20, 480, 76, 8, 'rgba(15,23,42,0.93)', 'rgba(250,204,21,0.45)', 1.5);
  txt(ctx, `LATIHAN PENALTI · GOL: ${pr.scored}  |  DITEPIS: ${pr.saved}  |  MELESET: ${pr.missed}`, LOGICAL_W * 0.5, 42, 13, '#facc15', 800, 'center');
  for (let i = 0; i < pr.totalKicks; i++) {
    const r = pr.results[i]; ctx.beginPath(); ctx.arc(x + 60 + i * 40, 66, 8, 0, Math.PI * 2);
    if (r) { ctx.fillStyle = r === 'goal' ? '#22c55e' : r === 'saved' ? '#f59e0b' : '#ef4444'; ctx.fill(); }
    else { ctx.strokeStyle = i === pr.kickIndex ? '#facc15' : '#475569'; ctx.lineWidth = i === pr.kickIndex ? 2.4 : 1.5; ctx.stroke(); }
  }
  txt(ctx, pr.lastBanner || 'W/A/S/D: Arahkan Target · Tahan L lalu Lepas (atau J) untuk Menembak', LOGICAL_W * 0.5, 88, 11, '#cbd5e1', 600, 'center');
  ctx.restore();
}
