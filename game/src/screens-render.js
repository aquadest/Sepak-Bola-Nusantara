// Bahasa Indonesia UI screens: Main Menu, Team Select, Settings, Pause, Full-Time, Bracket, Trophy.
import { LOGICAL_W, LOGICAL_H, TEAMS, DIFFICULTIES, DIFFICULTY_LIST, HALF_LENGTH_OPTIONS } from './teams-data.js';
import { drawKitPreview } from './stadium-render.js';
import { getRoundName, getCurrentPlayerFixture } from './tournament-mode.js';

const F = (sz, w = 800) => `${w} ${sz}px "Segoe UI", system-ui, sans-serif`;
function rbox(ctx, x, y, w, h, r, fill, stroke = null, lw = 1.2) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function txt(ctx, s, x, y, sz = 14, col = '#fff', w = 800, align = 'left') {
  ctx.fillStyle = col; ctx.font = F(sz, w); ctx.textAlign = align; ctx.fillText(String(s), x, y);
}

function drawButton(ctx, input, id, x, y, w, h, label, o = {}) {
  input.registerHitBox(id, x, y, w, h, o.payload);
  const hov = input.findHoveredHitBox()?.id === id;
  rbox(ctx, x, y, w, h, o.radius ?? 8, o.primary ? (hov ? '#facc15' : '#eab308') : o.active ? '#0284c7' : hov ? 'rgba(51,65,85,0.96)' : 'rgba(15,23,42,0.9)', o.primary ? '#fef08a' : (o.active || hov) ? '#38bdf8' : 'rgba(148,163,184,0.32)', o.primary || o.active || hov ? 2 : 1.2);
  ctx.save(); ctx.textBaseline = 'middle';
  txt(ctx, label, x + w * 0.5, y + h * 0.5, o.fontSize || 14, o.primary ? '#0f172a' : '#f8fafc', o.fontWeight || 800, 'center');
  ctx.restore();
}

export function renderMainMenu(ctx, input, app, timeSec) {
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
  bg.addColorStop(0, 'rgba(6,12,26,0.84)'); bg.addColorStop(0.55, 'rgba(8,16,32,0.72)'); bg.addColorStop(1, 'rgba(5,10,22,0.92)');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  drawLeagueEmblem(ctx, 118, 86);
  txt(ctx, 'KEJUARAAN SEPAK BOLA INDONESIA · 11 VS 11', 176, 56, 13, '#facc15');
  txt(ctx, 'LIGA NUSANTARA', 174, 100, 44, '#fff', 900);
  txt(ctx, 'ROAD TO GLORY', 176, 128, 20, '#38bdf8');
  drawButton(ctx, input, 'nav_settings', LOGICAL_W - 296, 46, 134, 42, 'PENGATURAN');
  drawButton(ctx, input, 'toggle_mute', LOGICAL_W - 150, 46, 114, 42, app.audio.isMuted() ? 'AUDIO: OFF' : 'AUDIO: ON');

  [
    ['mode_quick', 'PERTANDINGAN CEPAT', 'Pilih 2 klub Liga Nusantara, atur cuaca & stadion', '11 vs 11 · KUSTOM', '#ef4444'],
    ['mode_tournament', 'TURNAMEN PIALA NUSANTARA', '8 Klub sistem gugur: Perempat Final hingga Final', 'PIALA UTAMA', '#facc15'],
    ['mode_penalty', 'LATIHAN PENALTI', 'Uji ketajaman 10 tendangan penalti lawan kiper AI', '10 TENDANGAN', '#22c55e'],
    ['mode_watch', 'TONTON AI VS AI', 'Saksikan duel taktik penuh otomatis (1x / 2x / 4x)', 'MODE SIARAN', '#38bdf8'],
  ].forEach(([id, title, sub, tag, acc], i) => {
    const cx = 64 + (i % 2) * 372, cy = 178 + Math.floor(i / 2) * 172;
    input.registerHitBox(id, cx, cy, 352, 152);
    const hov = input.findHoveredHitBox()?.id === id;
    rbox(ctx, cx, cy, 352, 152, 12, hov ? 'rgba(30,41,59,0.96)' : 'rgba(15,23,42,0.88)', hov ? acc : 'rgba(148,163,184,0.25)', hov ? 2.5 : 1.2);
    rbox(ctx, cx, cy, 8, 152, [12, 0, 0, 12], acc);
    rbox(ctx, cx + 22, cy + 18, 134, 22, 5, 'rgba(255,255,255,0.1)');
    txt(ctx, tag, cx + 32, cy + 33, 10.5, acc);
    txt(ctx, title, cx + 22, cy + 72, 19, '#fff');
    ctx.fillStyle = '#cbd5e1'; ctx.font = F(13, 500); wrapText(ctx, sub, cx + 22, cy + 98, 308, 18);
    txt(ctx, 'KLIK UNTUK MULAI →', cx + 22, cy + 136, 12, hov ? '#facc15' : '#64748b', 700);
  });

  // Featured Clubs Kit Showcase
  rbox(ctx, 816, 178, 406, 324, 12, 'rgba(15,23,42,0.88)', 'rgba(250,204,21,0.35)', 1.5);
  txt(ctx, '8 KLUB ELITE LIGA NUSANTARA', 838, 208, 13, '#facc15');
  txt(ctx, 'Seragam resmi, formasi taktis & 88 pemain Nusantara', 838, 226, 11.5, '#94a3b8', 600);
  [TEAMS[0], TEAMS[1], TEAMS[2], TEAMS[7]].forEach((t, i) => {
    const kx = 920 + (i % 2) * 198, ky = 292 + Math.floor(i / 2) * 128;
    drawKitPreview(ctx, t, kx, ky + Math.sin(timeSec * 2 + i) * 1.5, 0.92, t.players[9].number);
    txt(ctx, t.name, kx, ky + 64, 12, '#fff', 800, 'center');
    txt(ctx, `${t.formation} · OVR ${t.ratings.overall}`, kx, ky + 79, 10.5, '#94a3b8', 700, 'center');
  });

  const cy = LOGICAL_H - 122;
  rbox(ctx, 64, cy, LOGICAL_W - 128, 78, 10, 'rgba(15,23,42,0.92)', 'rgba(148,163,184,0.25)', 1);
  txt(ctx, 'KONTROL PERMAINAN', 84, cy + 24, 12, '#38bdf8');
  txt(ctx, 'WASD / Panah: Gerak & Arah   |   Shift: Sprint   |   J / Z / Klik: Umpan / Tekel   |   K / X: Umpan Terobosan', 84, cy + 46, 12, '#e2e8f0', 600);
  txt(ctx, 'L / C: Tahan Tembak / Sliding   |   Spasi / Q: Ganti Pemain   |   P / Esc: Jeda · F: Kecepatan · M: Audio', 84, cy + 65, 12, '#e2e8f0', 600);
  txt(ctx, 'Liga Nusantara — Road to Glory · Oleh Aquadest · 100% Offline Canvas 2D', LOGICAL_W - 64, LOGICAL_H - 18, 11, '#64748b', 600, 'right');
  ctx.restore();
}

export function renderTeamSelect(ctx, input, app) {
  const { pendingMode, selectedHomeIdx, selectedAwayIdx, settings } = app, both = pendingMode === 'quick' || pendingMode === 'watch';
  ctx.save();
  ctx.fillStyle = 'rgba(7,13,27,0.94)'; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  drawButton(ctx, input, 'back_menu', 32, 24, 120, 40, '← KEMBALI');
  const ttl = { quick: 'PILIH KLUB — PERTANDINGAN CEPAT', tournament: 'PILIH KLUB — TURNAMEN PIALA NUSANTARA', penalty: 'PILIH KLUB — LATIHAN PENALTI', watch: 'PILIH KLUB — TONTON AI VS AI' };
  txt(ctx, ttl[pendingMode] || 'PILIH KLUB', 172, 52, 26, '#fff', 900);
  drawButton(ctx, input, 'quick_time', LOGICAL_W - 356, 24, 154, 40, settings.timeOfDay === 'night' ? 'WAKTU: MALAM' : 'WAKTU: SIANG');
  drawButton(ctx, input, 'quick_weather', LOGICAL_W - 190, 24, 158, 40, settings.weather === 'rain' ? 'CUACA: HUJAN' : 'CUACA: CERAH');

  TEAMS.forEach((t, i) => {
    const x = 32 + (i % 4) * 308, y = 84 + Math.floor(i / 4) * 118, isH = i === selectedHomeIdx, isA = both && i === selectedAwayIdx;
    input.registerHitBox(`select_team_${i}`, x, y, 290, 104, { index: i });
    const hov = input.findHoveredHitBox()?.id === `select_team_${i}`;
    rbox(ctx, x, y, 290, 104, 10, isH ? 'rgba(30,58,138,0.65)' : isA ? 'rgba(127,29,29,0.65)' : hov ? 'rgba(30,41,59,0.95)' : 'rgba(15,23,42,0.9)', isH ? '#facc15' : isA ? '#38bdf8' : hov ? '#94a3b8' : 'rgba(148,163,184,0.22)', isH || isA ? 2.5 : 1.2);
    drawKitPreview(ctx, t, x + 44, y + 52, 0.78, t.players[9].number);
    txt(ctx, t.name, x + 84, y + 32, 15); txt(ctx, `${t.city} · ${t.formation}`, x + 84, y + 52, 11.5, '#94a3b8', 600);
    txt(ctx, `OVR ${t.ratings.overall}`, x + 84, y + 76, 13, '#facc15');
    if (isH || isA) {
      rbox(ctx, x + 198, y + 66, 82, 22, 4, isH ? '#facc15' : '#38bdf8');
      txt(ctx, isH ? (both ? 'TUAN RUMAH' : 'TIM ANDA') : 'TAMU', x + 239, y + 81, 10, '#0f172a', 800, 'center');
    }
  });
  if (both) {
    drawButton(ctx, input, 'slot_home', 32, 318, 210, 36, 'PILIH: TUAN RUMAH (KIRI)', { active: app.pickingSlot === 'home', fontSize: 12 });
    drawButton(ctx, input, 'slot_away', 254, 318, 210, 36, 'PILIH: TIM TAMU (KANAN)', { active: app.pickingSlot === 'away', fontSize: 12 });
  }
  drawTeamDetailBox(ctx, TEAMS[selectedHomeIdx], 32, 366, both ? 592 : 1216, 260, both ? 'TUAN RUMAH' : 'TIM PILIHAN ANDA');
  if (both) drawTeamDetailBox(ctx, TEAMS[selectedAwayIdx], 656, 366, 592, 260, 'TIM TAMU');
  drawButton(ctx, input, 'start_selected_mode', LOGICAL_W * 0.5 - 200, LOGICAL_H - 72, 400, 50, pendingMode === 'tournament' ? 'MULAI TURNAMEN PIALA NUSANTARA →' : pendingMode === 'penalty' ? 'MULAI LATIHAN PENALTI →' : 'KICK-OFF PERTANDINGAN →', { primary: true, fontSize: 16 });
  ctx.restore();
}

function drawTeamDetailBox(ctx, team, x, y, w, h, tag) {
  rbox(ctx, x, y, w, h, 12, 'rgba(15,23,42,0.92)', 'rgba(148,163,184,0.25)');
  rbox(ctx, x, y, w, 6, [12, 12, 0, 0], team.kit.shirt);
  drawKitPreview(ctx, team, x + 78, y + 118, 1.45, team.players[9].number);
  const tx = x + 158;
  txt(ctx, `${tag} · FORMASI ${team.formation}`, tx, y + 32, 11, '#38bdf8');
  txt(ctx, team.name, tx, y + 60, 22, '#fff', 900);
  txt(ctx, `${team.stadium} (${team.city})`, tx, y + 80, 12, '#94a3b8', 600);
  [['SERANG', team.ratings.attack, '#ef4444'], ['TENGAH', team.ratings.midfield, '#facc15'], ['BERTAHAN', team.ratings.defense, '#22c55e']].forEach(([l, v, c], i) => {
    const by = y + 104 + i * 26;
    txt(ctx, l, tx, by + 10, 11, '#cbd5e1', 700);
    rbox(ctx, tx + 78, by, 146, 12, 4, '#1e293b'); rbox(ctx, tx + 78, by, (v / 100) * 146, 12, 4, c);
    txt(ctx, v, tx + 234, by + 10, 12);
  });
  const sx = w > 700 ? tx + 320 : tx, sy = w > 700 ? y + 104 : y + 190;
  txt(ctx, 'PEMAIN BINTANG:', sx, sy, 11, '#facc15');
  const stars = [...team.players].sort((a, b) => (b.pace + b.shooting + b.passing + b.defending) - (a.pace + a.shooting + a.passing + a.defending)).slice(0, 3);
  if (w > 700) stars.forEach((s, i) => txt(ctx, `#${s.number} ${s.name} (${s.role}) — PAC ${s.pace} SHO ${s.shooting} PAS ${s.passing}`, sx, sy + 22 + i * 22, 12, '#e2e8f0', 600));
  else txt(ctx, stars.map((s) => `#${s.number} ${s.shortName} (${s.role})`).join('  ·  '), sx, sy + 20, 12, '#e2e8f0', 600);
}

export function renderSettingsScreen(ctx, input, app) {
  const s = app.settings, x = 80;
  ctx.save(); ctx.fillStyle = 'rgba(7,13,27,0.95)'; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  drawButton(ctx, input, 'back_menu', 36, 28, 124, 40, '← KEMBALI');
  txt(ctx, 'PENGATURAN PERTANDINGAN', 180, 56, 28, '#fff', 900);
  txt(ctx, 'TINGKAT KESULITAN AI', x, 122, 14, '#facc15');
  DIFFICULTY_LIST.forEach((id, i) => drawButton(ctx, input, `set_diff_${id}`, x + i * 165, 138, 150, 44, DIFFICULTIES[id].label.toUpperCase(), { active: s.difficulty === id, payload: id }));
  txt(ctx, 'DURASI PER BABAK (MEWAKILI 45 MENIT)', x, 224, 14, '#facc15');
  HALF_LENGTH_OPTIONS.forEach((m, i) => drawButton(ctx, input, `set_half_${m}`, x + i * 165, 240, 150, 44, `${m} MENIT`, { active: s.halfLengthMin === m, payload: m }));
  txt(ctx, 'WAKTU & CUACA STADION', x, 326, 14, '#facc15');
  drawButton(ctx, input, 'set_time_day', x, 342, 150, 44, 'SIANG HARI', { active: s.timeOfDay === 'day' });
  drawButton(ctx, input, 'set_time_night', x + 165, 342, 150, 44, 'MALAM (LAMPU)', { active: s.timeOfDay === 'night' });
  drawButton(ctx, input, 'set_weather_clear', x + 360, 342, 150, 44, 'CERAH', { active: s.weather === 'clear' });
  drawButton(ctx, input, 'set_weather_rain', x + 525, 342, 150, 44, 'HUJAN DERAS', { active: s.weather === 'rain' });
  txt(ctx, 'AUDIO & SUARA STADION', x, 428, 14, '#facc15');
  drawButton(ctx, input, 'set_sound_on', x, 444, 150, 44, 'SUARA AKTIF', { active: !app.audio.isMuted() });
  drawButton(ctx, input, 'set_sound_off', x + 165, 444, 150, 44, 'BISUKAN (M)', { active: app.audio.isMuted() });

  rbox(ctx, 810, 122, 410, 430, 12, 'rgba(15,23,42,0.92)', 'rgba(56,189,248,0.35)', 1.4);
  txt(ctx, 'PANDUAN KONTROL LENGKAP', 834, 158, 15, '#38bdf8');
  [['WASD / Panah', 'Gerakkan pemain & arahkan tembakan'], ['Shift', 'Sprint cepat (menguras stamina)'], ['J / Z / Klik', 'Umpan pendek · Tekel berdiri'], ['K / X', 'Umpan terobosan tajam'], ['L / C (Tahan)', 'Isi bar tembakan · Sliding tackle'], ['Spasi / Q', 'Ganti pemain aktif · Lewati replay'], ['P / Esc', 'Jeda & lihat statistik laga'], ['+ / - / F', 'Ubah kecepatan laga (1x / 2x / 4x)'], ['M', 'Bisukan / aktifkan efek suara']].forEach(([k, d], i) => {
    txt(ctx, k, 834, 198 + i * 38, 12.5, '#facc15'); txt(ctx, d, 958, 198 + i * 38, 12.5, '#cbd5e1', 500);
  });
  ctx.restore();
}

export function renderPauseOverlay(ctx, input, match, app) {
  ctx.save(); ctx.fillStyle = 'rgba(4,9,20,0.82)'; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  const px = 140, py = 74, ax = 680;
  rbox(ctx, px, py, LOGICAL_W - 280, LOGICAL_H - 148, 14, 'rgba(15,23,42,0.96)', 'rgba(250,204,21,0.45)', 2);
  txt(ctx, 'PERTANDINGAN DIJEDA', LOGICAL_W * 0.5, py + 46, 28, '#facc15', 900, 'center');
  txt(ctx, `${match.teams[0].name}  ${match.score[0]} - ${match.score[1]}  ${match.teams[1].name}  (${Math.floor(match.clockMinutes)}')`, LOGICAL_W * 0.5, py + 76, 15, '#cbd5e1', 700, 'center');
  drawMatchStatsBlock(ctx, match, px + 36, py + 102, 470, 355);
  drawButton(ctx, input, 'pause_resume', ax, py + 106, 420, 48, 'LANJUTKAN PERTANDINGAN (P)', { primary: true, fontSize: 15 });
  drawButton(ctx, input, 'pause_speed', ax, py + 168, 202, 42, `KECEPATAN: ${app.matchSpeed}x`);
  drawButton(ctx, input, 'pause_mute', ax + 218, py + 168, 202, 42, app.audio.isMuted() ? 'AUDIO: BISU' : 'AUDIO: AKTIF');
  drawButton(ctx, input, 'pause_restart', ax, py + 224, 202, 42, 'ULANG LAGA');
  drawButton(ctx, input, 'pause_menu', ax + 218, py + 224, 202, 42, 'MENU UTAMA');
  rbox(ctx, ax, py + 286, 420, 170, 10, 'rgba(30,41,59,0.72)');
  txt(ctx, 'KONTROL CEPAT', ax + 18, py + 312, 12, '#38bdf8');
  ['WASD / Panah: Gerak · Shift: Sprint', 'J / Z / Klik: Umpan / Tekel Berdiri', 'K / X: Umpan Terobosan', 'L / C: Tahan Tembak / Sliding Tackle', 'Spasi / Q: Ganti Pemain · F: Kecepatan'].forEach((t, i) => txt(ctx, t, ax + 18, py + 338 + i * 24, 12, '#e2e8f0', 600));
  ctx.restore();
}

export function renderFullTimeScreen(ctx, input, match, app) {
  ctx.save(); ctx.fillStyle = 'rgba(5,10,22,0.9)'; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  const px = 150, py = 54, pw = LOGICAL_W - 300, ph = LOGICAL_H - 108;
  rbox(ctx, px, py, pw, ph, 14, 'rgba(15,23,42,0.96)', 'rgba(250,204,21,0.5)', 2);
  txt(ctx, match.isPenaltyPractice ? 'HASIL LATIHAN PENALTI' : 'PELUIT PANJANG · SKOR AKHIR', LOGICAL_W * 0.5, py + 36, 16, '#facc15', 900, 'center');
  if (match.isPenaltyPractice && match.practice) {
    const pr = match.practice;
    txt(ctx, `${pr.scored} / ${pr.totalKicks} GOL`, LOGICAL_W * 0.5, py + 112, 54, '#fff', 900, 'center');
    txt(ctx, `Ditepis Kiper: ${pr.saved}   ·   Meleset: ${pr.missed}`, LOGICAL_W * 0.5, py + 152, 18, '#cbd5e1', 700, 'center');
    drawKitPreview(ctx, match.teams[0], LOGICAL_W * 0.5, py + 278, 1.8, 9);
    drawButton(ctx, input, 'ft_rematch', LOGICAL_W * 0.5 - 220, py + ph - 82, 208, 48, 'ULANG LATIHAN', { primary: true });
    drawButton(ctx, input, 'ft_menu', LOGICAL_W * 0.5 + 12, py + ph - 82, 208, 48, 'MENU UTAMA');
    ctx.restore(); return;
  }
  drawKitPreview(ctx, match.teams[0], px + 145, py + 114, 1.05, 9);
  drawKitPreview(ctx, match.teams[1], px + pw - 145, py + 114, 1.05, 9);
  txt(ctx, `${match.score[0]}  -  ${match.score[1]}`, LOGICAL_W * 0.5, py + 114, 52, '#fff', 900, 'center');
  if (match.shootout) txt(ctx, `(Adu Penalti ${match.shootout.score[0]} - ${match.shootout.score[1]})`, LOGICAL_W * 0.5, py + 142, 15, '#38bdf8', 800, 'center');
  txt(ctx, match.teams[0].name, px + 145, py + 178, 16, '#f8fafc', 800, 'center');
  txt(ctx, match.teams[1].name, px + pw - 145, py + 178, 16, '#f8fafc', 800, 'center');
  txt(ctx, match.stats.goals.filter((g) => g.teamIndex === 0).map((g) => `${g.scorerShort} ${g.minute}'`).slice(0, 4).join(', ') || '—', px + 145, py + 198, 12, '#94a3b8', 600, 'center');
  txt(ctx, match.stats.goals.filter((g) => g.teamIndex === 1).map((g) => `${g.scorerShort} ${g.minute}'`).slice(0, 4).join(', ') || '—', px + pw - 145, py + 198, 12, '#94a3b8', 600, 'center');
  drawMatchStatsBlock(ctx, match, px + 150, py + 216, pw - 300, 296);
  if (app.tournament) drawButton(ctx, input, 'ft_tournament_next', LOGICAL_W * 0.5 - 160, py + ph - 72, 320, 48, 'LANJUT KE BAGAN TURNAMEN →', { primary: true, fontSize: 15 });
  else { drawButton(ctx, input, 'ft_rematch', LOGICAL_W * 0.5 - 220, py + ph - 72, 208, 48, 'MAIN LAGI', { primary: true }); drawButton(ctx, input, 'ft_menu', LOGICAL_W * 0.5 + 12, py + ph - 72, 208, 48, 'MENU UTAMA'); }
  ctx.restore();
}

export function drawMatchStatsBlock(ctx, match, x, y, w, h) {
  ctx.save(); rbox(ctx, x, y, w, h, 10, 'rgba(30,41,59,0.65)');
  const s = match.stats, p0 = Math.round(s.possession[0] * 100);
  const pa0 = s.passesAttempted[0] ? Math.min(100, Math.round((s.passesCompleted[0] / s.passesAttempted[0]) * 100)) : 82;
  const pa1 = s.passesAttempted[1] ? Math.min(100, Math.round((s.passesCompleted[1] / s.passesAttempted[1]) * 100)) : 80;
  const rows = [
    ['Penguasaan Bola', `${p0}%`, `${100 - p0}%`, p0, 100 - p0], ['Tembakan', s.shots[0], s.shots[1], s.shots[0], s.shots[1]],
    ['Tepat Sasaran', s.shotsOnTarget[0], s.shotsOnTarget[1], s.shotsOnTarget[0], s.shotsOnTarget[1]], ['Akurasi Umpan', `${pa0}%`, `${pa1}%`, pa0, pa1],
    ['Pelanggaran', s.fouls[0], s.fouls[1], s.fouls[0], s.fouls[1]], ['Sepak Pojok', s.corners[0], s.corners[1], s.corners[0], s.corners[1]], ['Offside', s.offsides[0], s.offsides[1], s.offsides[0], s.offsides[1]],
  ];
  const step = (h - 24) / rows.length;
  rows.forEach(([lbl, v0, v1, n0, n1], i) => {
    const ry = y + 24 + i * step, ratio = n0 / Math.max(1, n0 + n1);
    txt(ctx, v0, x + 22, ry, 13); txt(ctx, v1, x + w - 22, ry, 13, '#fff', 800, 'right');
    txt(ctx, lbl, x + w * 0.5, ry, 12, '#cbd5e1', 600, 'center');
    ctx.fillStyle = match.teams[0].kit.shirt; ctx.fillRect(x + 22, ry + 6, (w - 44) * ratio, 4);
    ctx.fillStyle = match.teams[1].kit.shirt; ctx.fillRect(x + 22 + (w - 44) * ratio, ry + 6, (w - 44) * (1 - ratio), 4);
  });
  ctx.restore();
}

export function renderBracketScreen(ctx, input, t) {
  ctx.save(); ctx.fillStyle = 'rgba(6,12,26,0.96)'; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  drawButton(ctx, input, 'back_menu', 32, 24, 126, 40, '← MENU');
  txt(ctx, 'TURNAMEN 8 KLUB SISTEM GUGUR', 180, 38, 13, '#facc15');
  txt(ctx, `PIALA NUSANTARA — ${getRoundName(t.roundIndex)}`, 180, 68, 28, '#fff', 900);
  const colX = [60, 470, 880];
  ['PEREMPAT FINAL', 'SEMIFINAL', 'FINAL'].forEach((l, i) => txt(ctx, l, colX[i], 116, 13, '#38bdf8'));
  [138, 258, 398, 518].forEach((y, i) => drawFixtureCard(ctx, t.rounds[0][i], colX[0], y, 330, 92, t.playerTeamId));
  [198, 458].forEach((y, i) => drawFixtureCard(ctx, t.rounds[1][i], colX[1], y, 330, 92, t.playerTeamId));
  drawFixtureCard(ctx, t.rounds[2][0], colX[2], 328, 340, 102, t.playerTeamId, true);

  ctx.strokeStyle = 'rgba(148,163,184,0.38)'; ctx.lineWidth = 2;
  const conn = (x1, y1a, y1b, x2, y2) => { const mx = (x1 + x2) * 0.5; ctx.beginPath(); ctx.moveTo(x1, y1a); ctx.lineTo(mx, y1a); ctx.lineTo(mx, y1b); ctx.lineTo(x1, y1b); ctx.moveTo(mx, y2); ctx.lineTo(x2, y2); ctx.stroke(); };
  conn(390, 184, 304, 470, 244); conn(390, 444, 564, 470, 504); conn(800, 244, 504, 880, 379);
  if (getCurrentPlayerFixture(t)) drawButton(ctx, input, 'bracket_play_next', LOGICAL_W - 390, LOGICAL_H - 76, 340, 50, `MAINKAN ${getRoundName(t.roundIndex)} →`, { primary: true, fontSize: 15 });
  else if (t.champion) drawButton(ctx, input, 'bracket_view_trophy', LOGICAL_W - 390, LOGICAL_H - 76, 340, 50, 'LIHAT SEREMONI TROFI →', { primary: true, fontSize: 15 });
  ctx.restore();
}

function drawFixtureCard(ctx, f, x, y, w, h, pid, isFinal = false) {
  const mine = f.home?.id === pid || f.away?.id === pid;
  rbox(ctx, x, y, w, h, 10, isFinal ? 'rgba(30,41,59,0.96)' : 'rgba(15,23,42,0.92)', isFinal ? '#facc15' : mine ? '#38bdf8' : 'rgba(148,163,184,0.28)', isFinal || mine ? 2 : 1.2);
  [[f.home, f.homeScore, f.penalties?.[0]], [f.away, f.awayScore, f.penalties?.[1]]].forEach(([team, sc, pen], i) => {
    const ry = y + 14 + i * h * 0.44;
    if (!team) { txt(ctx, 'Menunggu pemenang...', x + 24, ry + 20, 13, '#475569', 600); return; }
    const won = f.winner === team;
    ctx.fillStyle = team.kit.shirt; ctx.fillRect(x + 12, ry + 4, 8, 22);
    txt(ctx, team.name, x + 28, ry + 20, 14, won || !f.played ? '#fff' : '#64748b', team.id === pid ? 800 : 700);
    if (f.played) txt(ctx, pen != null ? `${sc} (${pen})` : sc, x + w - 16, ry + 20, 16, won ? '#facc15' : '#94a3b8', 900, 'right');
  });
}

export function renderTrophyScreen(ctx, input, t, confetti, timeSec) {
  const champ = t.champion || TEAMS[0];
  ctx.save();
  const bg = ctx.createRadialGradient(LOGICAL_W * 0.5, 220, 40, LOGICAL_W * 0.5, 340, 740);
  bg.addColorStop(0, '#3a2c0c'); bg.addColorStop(0.45, '#111a33'); bg.addColorStop(1, '#050814');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  ctx.save(); ctx.translate(LOGICAL_W * 0.5, 240); ctx.rotate(timeSec * 0.18);
  for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.fillStyle = 'rgba(250,204,21,0.05)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-28, -360); ctx.lineTo(28, -360); ctx.closePath(); ctx.fill(); }
  ctx.restore();

  txt(ctx, 'JUARA RESMI PIALA NUSANTARA 2026', LOGICAL_W * 0.5, 48, 15, '#facc15', 800, 'center');
  txt(ctx, champ.name.toUpperCase(), LOGICAL_W * 0.5, 96, 42, '#fff', 900, 'center');
  txt(ctx, `${champ.city} · Formasi ${champ.formation} · OVR ${champ.ratings.overall}`, LOGICAL_W * 0.5, 122, 15, '#38bdf8', 700, 'center');
  drawKitPreview(ctx, champ, LOGICAL_W * 0.5 - 190, 252, 1.55, champ.players[9].number);
  drawGoldenTrophy(ctx, LOGICAL_W * 0.5, 248, 1.15);
  drawKitPreview(ctx, champ, LOGICAL_W * 0.5 + 190, 252, 1.55, champ.players[7].number);

  const bx = 92, by = 382, bw = LOGICAL_W - 184;
  rbox(ctx, bx, by, bw, 232, 14, 'rgba(15,23,42,0.9)', 'rgba(250,204,21,0.48)', 1.8);
  txt(ctx, 'RINGKASAN HASIL BAGAN TURNAMEN', bx + 26, by + 30, 13, '#facc15');
  if (t.topScorer) txt(ctx, `TOP SKOR: ${t.topScorer.name} (${t.topScorer.teamShort}) — ${t.topScorer.goals} GOL`, bx + bw - 26, by + 30, 13, '#38bdf8', 800, 'right');

  [['PEREMPAT FINAL', t.rounds[0], bx + 26, 330], ['SEMIFINAL', t.rounds[1], bx + 392, 320], ['FINAL PIALA NUSANTARA', t.rounds[2], bx + 748, 322]].forEach(([ttl, list, cx, cw]) => {
    txt(ctx, ttl, cx, by + 58, 11, '#94a3b8');
    list.forEach((f, i) => {
      const ry = by + 76 + i * 36;
      rbox(ctx, cx, ry, cw, 28, 6, 'rgba(30,41,59,0.85)');
      if (f.home && f.away) {
        txt(ctx, `${f.home.shortName}  ${f.homeScore ?? '-'} - ${f.awayScore ?? '-'}  ${f.away.shortName}${f.penalties ? ` (P ${f.penalties[0]}-${f.penalties[1]})` : ''}`, cx + 12, ry + 18, 12.5, '#f8fafc', 700);
        if (f.winner) txt(ctx, f.winner.shortName, cx + cw - 12, ry + 18, 11, '#facc15', 800, 'right');
      }
    });
  });
  if (t.runnerUp) { txt(ctx, `Runner-up: ${t.runnerUp.name}`, bx + 748, by + 136, 12, '#cbd5e1', 600); txt(ctx, `★ Juara: ${champ.name}`, bx + 748, by + 162, 13, '#22c55e'); }
  drawButton(ctx, input, 'trophy_new', LOGICAL_W * 0.5 - 230, LOGICAL_H - 76, 218, 48, 'TURNAMEN BARU', { primary: true });
  drawButton(ctx, input, 'trophy_menu', LOGICAL_W * 0.5 + 12, LOGICAL_H - 76, 218, 48, 'MENU UTAMA');
  for (const p of confetti || []) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.55); ctx.restore(); }
  ctx.restore();
}

function drawGoldenTrophy(ctx, cx, cy, sc = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
  const halo = ctx.createRadialGradient(0, -10, 8, 0, -10, 95);
  halo.addColorStop(0, 'rgba(250,204,21,0.45)'); halo.addColorStop(1, 'rgba(250,204,21,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, -10, 95, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(-44, -60, 44, 60);
  g.addColorStop(0, '#fef08a'); g.addColorStop(0.35, '#facc15'); g.addColorStop(0.7, '#ca8a04'); g.addColorStop(1, '#fde047');
  ctx.strokeStyle = g; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(-38, -28, 19, Math.PI * 0.45, Math.PI * 1.55); ctx.stroke();
  ctx.beginPath(); ctx.arc(38, -28, 19, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-40, -64); ctx.lineTo(40, -64); ctx.quadraticCurveTo(36, 4, 0, 14); ctx.quadraticCurveTo(-36, 4, -40, -64); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-15, -34, 6, 20, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = g; ctx.fillRect(-10, 10, 20, 28); rbox(ctx, -30, 36, 60, 12, 4, g);
  rbox(ctx, -42, 48, 84, 28, 4, '#3f2314'); ctx.fillStyle = '#facc15'; ctx.fillRect(-26, 56, 52, 12);
  txt(ctx, 'NUSANTARA', 0, 65, 8.5, '#1c1917', 800, 'center');
  ctx.restore();
}

function drawLeagueEmblem(ctx, cx, cy) {
  ctx.save(); ctx.translate(cx, cy);
  const sh = ctx.createLinearGradient(0, -40, 0, 42);
  sh.addColorStop(0, '#dc2626'); sh.addColorStop(0.55, '#991b1b'); sh.addColorStop(1, '#1e293b');
  ctx.fillStyle = sh; ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(36, -26); ctx.lineTo(30, 14); ctx.lineTo(0, 42); ctx.lineTo(-30, 14); ctx.lineTo(-36, -26); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, -2, 14, 0, Math.PI * 2); ctx.fill();
  txt(ctx, 'LN', 0, 2, 12, '#0f172a', 900, 'center');
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxW, lh) {
  let line = '', cy = y;
  for (const w of text.split(' ')) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, cy); line = w; cy += lh; } else line = t;
  }
  if (line) ctx.fillText(line, x, cy);
}
