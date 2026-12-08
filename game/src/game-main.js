// Main application loop, state machine, responsive canvas scaling, and deterministic ?shot= hooks.
import { LOGICAL_W, LOGICAL_H, PITCH_W, PITCH_H, TEAMS, createRng } from './teams-data.js';
import { createAudioSynth } from './audio-synth.js';
import { createInputController } from './input-controls.js';
import { createCommentarySystem } from './commentary-id.js';
import { createMatchState, stepMatch, spawnConfetti, setLowerThird, createPenaltyPracticeState, stepPenaltyPractice } from './match-engine.js';
import { setupKickoff } from './set-pieces.js';
import { createTournament, getCurrentPlayerFixture, completePlayerFixture, buildCompletedDemoTournament } from './tournament-mode.js';
import { createStadiumRenderer, screenToWorld } from './stadium-render.js';
import { renderMatchHUD } from './hud-render.js';
import { renderMainMenu, renderTeamSelect, renderSettingsScreen, renderPauseOverlay, renderFullTimeScreen, renderBracketScreen, renderTrophyScreen } from './screens-render.js';

const SPEEDS = [1, 2, 4];

export function initGame() {
  const canvas = document.getElementById('gameCanvas'), sr = document.getElementById('srStatus');
  if (!canvas) return;
  const ctx = canvas.getContext('2d'), audio = createAudioSynth(), stadium = createStadiumRenderer();
  const input = createInputController(canvas, () => audio.unlock());

  const app = {
    screen: 'menu', pendingMode: 'quick', pickingSlot: 'home', selectedHomeIdx: 0, selectedAwayIdx: 1,
    settings: { difficulty: 'normal', halfLengthMin: 2, timeOfDay: 'night', weather: 'clear' },
    matchSpeed: 1, match: null, backdropMatch: null, commentary: null, tournament: null,
    trophyConfetti: [], audio, shotFrozen: false,
  };
  const announce = (s) => { if (sr) sr.textContent = s; };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth || LOGICAL_W, vh = window.innerHeight || LOGICAL_H, asp = LOGICAL_W / LOGICAL_H;
    const cw = vw / asp > vh ? vh * asp : vw;
    canvas.style.width = `${Math.floor(cw)}px`; canvas.style.height = `${Math.floor(cw / asp)}px`;
    canvas.width = Math.round(LOGICAL_W * dpr); canvas.height = Math.round(LOGICAL_H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize); resize();

  function createMenuBackdrop(seed = 1) {
    const m = createMatchState(TEAMS[0], TEAMS[1], { difficulty: 'normal', halfLengthMin: 2, timeOfDay: 'night', weather: 'clear' }, { mode: 'watch', seed });
    setupKickoff(m, 0, null, null); m.phase = 'live'; m.setPiece = null; m.ball.ownerId = null;
    for (let i = 0; i < 40; i++) stepMatch(m, 1 / 60, null, null, null, null);
    return m;
  }

  function startMatch(h, a, mode, knockout = false, seed = Date.now()) {
    const m = createMatchState(h, a, app.settings, { mode, knockout, seed }), comm = createCommentarySystem(createRng(seed + 17));
    setupKickoff(m, 0, audio, comm);
    if (app.settings.weather === 'rain') comm.say('rainAtmosphere', {}, { priority: 1 });
    app.match = m; app.commentary = comm; app.screen = 'match'; audio.startCrowdAmbience();
    announce(`Pertandingan dimulai: ${h.name} melawan ${a.name}`);
  }

  function startPenaltyPractice(team, seed = Date.now()) {
    const m = createPenaltyPracticeState(team, TEAMS.find((t) => t.id !== team.id) || TEAMS[1], app.settings, seed);
    const comm = createCommentarySystem(createRng(seed + 31));
    comm.setExact('Latihan Penalti 10 tendangan dimulai! Arahkan dengan WASD, tahan L lalu lepas!', 'LATIHAN PENALTI', false);
    app.match = m; app.commentary = comm; app.screen = 'match'; audio.startCrowdAmbience();
  }

  function startTrophyCeremony(t, seed = 1) {
    app.tournament = t; app.screen = 'trophy'; audio.stopCrowdAmbience(); audio.playCrowdRoar(1);
    const rng = createRng(seed + 99), ch = t.champion || TEAMS[0], pal = [ch.kit.shirt, ch.kit.accent, '#facc15', '#fff', '#38bdf8'];
    app.trophyConfetti = Array.from({ length: 140 }, () => ({ x: rng() * LOGICAL_W, y: rng() * LOGICAL_H, vx: (rng() - 0.5) * 75, vy: 45 + rng() * 115, color: pal[Math.floor(rng() * pal.length)], size: 6 + rng() * 6, rot: rng() * 6.28, vrot: (rng() - 0.5) * 7 }));
  }

  function applyScreenshotHook() {
    const q = new URLSearchParams(window.location.search), shot = q.get('shot'), seed = Number(q.get('seed')) || 1;
    app.backdropMatch = createMenuBackdrop(seed);
    if (!shot || shot === 'menu') { app.screen = 'menu'; return; }
    if (shot === 'match' || shot === 'goal') {
      app.settings.timeOfDay = 'night'; app.settings.weather = 'rain';
      const m = createMatchState(TEAMS[0], TEAMS[1], app.settings, { mode: 'quick', seed }), comm = createCommentarySystem(createRng(seed + 7));
      Object.assign(m, { phase: 'live', setPiece: null, half: 2, clockMinutes: shot === 'match' ? 67.35 : 74.2, score: shot === 'match' ? [2, 1] : [3, 1] });
      Object.assign(m.stats, {
        possession: [0.57, 0.43], possessionTicks: [570, 430], shots: [11, 7], shotsOnTarget: [6, 3], passesAttempted: [184, 142], passesCompleted: [156, 114], corners: [5, 3], fouls: [6, 8], offsides: [2, 1], saves: [2, 3],
        goals: [
          { teamIndex: 0, scorerName: TEAMS[0].players[9].name, scorerShort: TEAMS[0].players[9].shortName, scorerNumber: 9, minute: 23 },
          { teamIndex: 1, scorerName: TEAMS[1].players[10].name, scorerShort: TEAMS[1].players[10].shortName, scorerNumber: 9, minute: 41 },
          { teamIndex: 0, scorerName: TEAMS[0].players[7].name, scorerShort: TEAMS[0].players[7].shortName, scorerNumber: 10, minute: 58 },
        ],
      });
      const hPos = [[75,340],[380,140],[430,290],[440,425],[510,540],[640,210],[600,355],[755,295],[845,165],[888,322],[860,490]];
      const aPos = [[1022,332],[865,195],[912,298],[918,405],[852,510],[740,255],[728,395],[635,185],[660,340],[625,480],[495,330]];
      for (let i = 0; i < 11; i++) {
        Object.assign(m.players[i], { x: hPos[i][0], y: hPos[i][1], facing: Math.atan2(340 - hPos[i][1], 1050 - hPos[i][0]), animPhase: i * 1.1 + 0.8, stamina: 74 });
        Object.assign(m.players[11 + i], { x: aPos[i][0], y: aPos[i][1], facing: Math.atan2(315 - aPos[i][1], 880 - aPos[i][0]), animPhase: i * 0.9 + 1.4 });
      }
      const st = m.players[9]; m.activePlayerId = st.id; st.sprint = true;
      if (shot === 'match') {
        Object.assign(m.ball, { x: 918, y: 326, z: 9, vx: 360, vy: 18, vz: 32, ownerId: null, lastTouchPlayerId: st.id, lastTouchTeam: 0, trail: [{ x: 878, y: 320, z: 3 }, { x: 890, y: 322, z: 5 }, { x: 904, y: 324, z: 7 }, { x: 918, y: 326, z: 9 }] });
        m.camera.x = 760; m.camera.y = 335; setLowerThird(m, st, 'SERANGAN BERBAHAYA');
        comm.setExact(`Peluang emas! ${st.name} melepaskan tembakan keras menembus hujan deras di Stadion Gelora Nusantara!`, 'KOMENTAR', false);
      } else {
        m.players[11].diveTimer = 0.45; m.players[11].diveDir = 1;
        Object.assign(m.ball, { x: PITCH_W + 16, y: PITCH_H * 0.5 + 16, z: 6 });
        m.netRipple[1] = 0.95; m.crowdJump = 1; m.camera.x = 795; m.camera.y = 340; m.phase = 'goal_celebration'; m.phaseTimer = 0.8;
        m.goalOverlay = { scorerName: st.name, scorerNumber: st.number, assistName: m.players[7].shortName, minute: 74, teamIndex: 0, scoreText: `${TEAMS[0].shortName} 3 - 1 ${TEAMS[1].shortName}` };
        setLowerThird(m, st, `GOL! 74'`); spawnConfetti(m, TEAMS[0].kit.shirt, TEAMS[0].kit.accent, 140);
        for (const c of m.confetti) c.y = m.rng() * 640;
        comm.setExact(`GOOOOL!! ${st.name} menggetarkan jala Maung Bandung di menit 74’! Stadion bergemuruh!`, 'GOOOOL!!', true);
      }
      app.shotFrozen = true; app.match = m; app.commentary = comm; app.screen = 'match';
    } else if (shot === 'trophy') startTrophyCeremony(buildCompletedDemoTournament('garuda-jakarta', seed), seed);
  }

  function handleUiClick(hit) {
    if (!hit) return;
    const id = hit.id;
    audio.playUiClick(id.startsWith('start_') || id.startsWith('mode_') || id.includes('play'));
    if (id === 'toggle_mute' || id === 'pause_mute') { audio.toggleMute(); return; }
    if (id === 'nav_settings') { app.screen = 'settings'; return; }
    if (['back_menu', 'pause_menu', 'ft_menu', 'trophy_menu'].includes(id)) { audio.stopCrowdAmbience(); app.tournament = null; app.match = null; app.screen = 'menu'; return; }
    if (id.startsWith('mode_')) { app.pendingMode = id.slice(5); app.pickingSlot = 'home'; app.screen = 'team_select'; return; }
    if (id === 'slot_home' || id === 'slot_away') { app.pickingSlot = id.slice(5); return; }
    if (id === 'quick_time') { app.settings.timeOfDay = app.settings.timeOfDay === 'night' ? 'day' : 'night'; return; }
    if (id === 'quick_weather') { app.settings.weather = app.settings.weather === 'rain' ? 'clear' : 'rain'; return; }
    if (id.startsWith('select_team_')) {
      const idx = hit.payload.index, both = app.pendingMode === 'quick' || app.pendingMode === 'watch';
      if (!both || app.pickingSlot === 'home') { app.selectedHomeIdx = idx; if (both && app.selectedAwayIdx === idx) app.selectedAwayIdx = (idx + 1) % TEAMS.length; if (both) app.pickingSlot = 'away'; }
      else { app.selectedAwayIdx = idx; if (app.selectedHomeIdx === idx) app.selectedHomeIdx = (idx + 1) % TEAMS.length; }
      return;
    }
    if (id === 'start_selected_mode') {
      const h = TEAMS[app.selectedHomeIdx], a = TEAMS[app.selectedAwayIdx]; app.tournament = null;
      if (app.pendingMode === 'quick' || app.pendingMode === 'watch') startMatch(h, a, app.pendingMode, false);
      else if (app.pendingMode === 'penalty') startPenaltyPractice(h);
      else { app.tournament = createTournament(h.id, Date.now()); app.screen = 'bracket'; }
      return;
    }
    if (id.startsWith('set_diff_')) { app.settings.difficulty = hit.payload; return; }
    if (id.startsWith('set_half_')) { app.settings.halfLengthMin = hit.payload; return; }
    if (id === 'set_time_day' || id === 'set_time_night') { app.settings.timeOfDay = id.slice(9); return; }
    if (id === 'set_weather_clear' || id === 'set_weather_rain') { app.settings.weather = id.slice(12); return; }
    if (id === 'set_sound_on' || id === 'set_sound_off') { audio.setMuted(id === 'set_sound_off'); return; }
    if (id === 'pause_resume') { app.screen = 'match'; return; }
    if (id === 'pause_speed') { app.matchSpeed = SPEEDS[(SPEEDS.indexOf(app.matchSpeed) + 1) % SPEEDS.length]; return; }
    if ((id === 'pause_restart' || id === 'ft_rematch') && app.match) { app.match.isPenaltyPractice ? startPenaltyPractice(app.match.teams[0]) : startMatch(app.match.teams[0], app.match.teams[1], app.match.mode, app.match.knockout); return; }
    if (id === 'ft_tournament_next' && app.tournament) { completePlayerFixture(app.tournament, app.match); app.tournament.champion && !getCurrentPlayerFixture(app.tournament) ? startTrophyCeremony(app.tournament) : (app.screen = 'bracket'); return; }
    if (id === 'bracket_play_next' && app.tournament) { const f = getCurrentPlayerFixture(app.tournament); if (f) { const isH = f.home.id === app.tournament.playerTeamId; startMatch(isH ? f.home : f.away, isH ? f.away : f.home, 'tournament', true); } return; }
    if (id === 'bracket_view_trophy' && app.tournament) { startTrophyCeremony(app.tournament); return; }
    if (id === 'trophy_new') { app.pendingMode = 'tournament'; app.screen = 'team_select'; }
  }

  applyScreenshotHook();
  let lastTs = null, acc = 0, tSec = 0;
  const DT = 1 / 60;

  function tick(now) {
    if (lastTs === null) lastTs = now;
    const rawDt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000)); lastTs = now; tSec += rawDt;
    const actions = input.getMatchActions(), click = input.consumeClick();
    if (actions.mutePressed) audio.toggleMute();

    if (app.screen !== 'match') {
      if (click) handleUiClick(input.hitTestPoint(click.x, click.y));
      if (app.screen === 'paused' && actions.pausePressed) app.screen = 'match';
      if (app.screen === 'menu' && app.backdropMatch) stepMatch(app.backdropMatch, DT * 0.5, null, null, null, null);
      if (app.screen === 'trophy') for (const c of app.trophyConfetti) { c.x += c.vx * rawDt; c.y += c.vy * rawDt; c.rot += c.vrot * rawDt; if (c.y > LOGICAL_H + 20) { c.y = -15; c.x = (c.x + 317) % LOGICAL_W; } }
    } else if (app.match) {
      if (actions.pausePressed) app.screen = 'paused';
      else {
        if (actions.speedUpPressed) app.matchSpeed = SPEEDS[(SPEEDS.indexOf(app.matchSpeed) + 1) % SPEEDS.length];
        if (actions.speedDownPressed) app.matchSpeed = SPEEDS[Math.max(0, SPEEDS.indexOf(app.matchSpeed) - 1)];
        let wClick = click && !app.match.isPenaltyPractice && app.match.phase === 'live' ? screenToWorld(click.x, click.y, app.match.camera) : null;
        if (!app.shotFrozen) {
          acc += rawDt * app.matchSpeed;
          let steps = 0;
          while (acc >= DT && steps < 6) {
            if (app.match.isPenaltyPractice) { stepPenaltyPractice(app.match, DT, actions, audio, app.commentary); if (app.match.practice.done) { app.screen = 'fulltime'; audio.stopCrowdAmbience(); break; } }
            else { stepMatch(app.match, DT, actions, wClick, audio, app.commentary); wClick = null; if (app.match.phase === 'fulltime') { app.screen = 'fulltime'; audio.stopCrowdAmbience(); break; } }
            acc -= DT; steps++;
          }
          if (steps >= 6) acc = 0;
        }
      }
    }

    input.clearHitBoxes(); ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
    if (app.screen === 'menu') { if (app.backdropMatch) stadium.renderMatchScene(ctx, app.backdropMatch, tSec); renderMainMenu(ctx, input, app, tSec); }
    else if (app.screen === 'team_select') renderTeamSelect(ctx, input, app);
    else if (app.screen === 'settings') renderSettingsScreen(ctx, input, app);
    else if (app.screen === 'bracket' && app.tournament) renderBracketScreen(ctx, input, app.tournament);
    else if (app.screen === 'trophy' && app.tournament) renderTrophyScreen(ctx, input, app.tournament, app.trophyConfetti, tSec);
    else if (app.match) {
      stadium.renderMatchScene(ctx, app.match, tSec);
      renderMatchHUD(ctx, app.match, app.commentary, { matchSpeed: app.matchSpeed, isMuted: audio.isMuted() }, tSec);
      if (app.screen === 'paused') renderPauseOverlay(ctx, input, app.match, app);
      else if (app.screen === 'fulltime') renderFullTimeScreen(ctx, input, app.match, app);
    }

    canvas.style.cursor = app.screen !== 'match' && input.findHoveredHitBox() ? 'pointer' : 'default';
    input.endFrame(); requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') initGame();
