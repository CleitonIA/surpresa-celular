'use strict';
/* ============================================================
 * Áudio sintetizado com Web Audio API (sem arquivos externos):
 * efeitos sonoros, motor com marchas e música chiptune própria.
 * Para usar arquivos reais no futuro, coloque-os em assets/audio/.
 * ============================================================ */
const AudioFX = (() => {
  let ac = null, master = null, sfx = null, musicBus = null;
  let eng = null, eng2 = null, engGain = null, noiseBuf = null;
  let enabled = true, musicOn = true, musicLevel = 0.5;

  /** Precisa ser chamado após um clique/tecla (regra dos navegadores) */
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = enabled ? 0.6 : 0;
      master.connect(ac.destination);
      sfx = ac.createGain(); sfx.gain.value = 1; sfx.connect(master);
      musicBus = ac.createGain(); musicBus.gain.value = musicOn ? musicLevel : 0; musicBus.connect(master);

      // Motor: dente-de-serra + quadrada uma oitava abaixo, com filtro
      const filt = ac.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = 650;
      engGain = ac.createGain(); engGain.gain.value = 0;
      filt.connect(engGain); engGain.connect(sfx);
      eng = ac.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 50;
      eng.connect(filt); eng.start();
      eng2 = ac.createOscillator(); eng2.type = 'square'; eng2.frequency.value = 25;
      const g2 = ac.createGain(); g2.gain.value = 0.35;
      eng2.connect(g2); g2.connect(filt); eng2.start();

      noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

      if (music.song) { music.next = ac.currentTime + 0.1; ensureScheduler(); }
    } catch (e) { ac = null; }
  }

  function setEnabled(v) {
    enabled = v;
    if (master) master.gain.setTargetAtTime(v ? 0.6 : 0, ac.currentTime, 0.02);
  }
  function setMusic(v) {
    musicOn = v;
    if (musicBus) musicBus.gain.setTargetAtTime(v ? musicLevel : 0, ac.currentTime, 0.05);
  }

  /** Som do motor com "marchas" (o tom cai ao trocar de marcha) */
  function engine(pct, on) {
    if (!ac) return;
    const t = ac.currentTime, gears = 5;
    const gp = Math.min(0.999, Math.max(0, pct)) * gears;
    const gear = Math.floor(gp), local = gp - gear;
    const f = 42 + gear * 9 + local * 115;
    eng.frequency.setTargetAtTime(f, t, 0.04);
    eng2.frequency.setTargetAtTime(f / 2, t, 0.04);
    engGain.gain.setTargetAtTime(on ? 0.11 : 0, t, 0.08);
  }

  function tone(freq, dur, type = 'square', vol = 0.18, slide = 0, when = 0, dest = null) {
    if (!ac || !enabled) return;
    const t = when || ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest || sfx);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(dur, vol = 0.3, freq = 1200, when = 0, dest = null, type = 'lowpass') {
    if (!ac || !enabled) return;
    const t = when || ac.currentTime;
    const src = ac.createBufferSource(); src.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || sfx);
    src.start(t); src.stop(t + dur + 0.05);
  }

  /* ---------------- MÚSICA (sequenciador simples) ----------------
   * Cada música: bpm, baixo (nota MIDI da fundamental por compasso)
   * e arpejo (8 notas por compasso). Composições originais. */
  const SONGS = {
    menu: {
      bpm: 118,
      bass: [36, 45, 41, 43],
      arp: [
        [60, 64, 67, 72, 67, 64, 67, 64],
        [57, 60, 64, 69, 64, 60, 64, 60],
        [53, 57, 60, 65, 60, 57, 60, 57],
        [55, 59, 62, 67, 62, 59, 62, 59],
      ],
      lead: [72, null, 71, 72, 74, null, 76, null, 72, null, 69, null, 71, 72, null, null,
             69, null, 67, 69, 72, null, 69, null, 67, null, 71, null, 74, null, null, null],
    },
    race: {
      bpm: 150,
      bass: [45, 41, 36, 43, 45, 41, 43, 43],
      arp: [
        [69, 72, 76, 72, 69, 72, 76, 81],
        [65, 69, 72, 69, 65, 69, 72, 77],
        [60, 64, 67, 64, 60, 64, 67, 72],
        [67, 71, 74, 71, 67, 71, 74, 79],
        [69, 72, 76, 72, 69, 72, 76, 81],
        [65, 69, 72, 69, 65, 69, 72, 77],
        [67, 71, 74, 71, 67, 71, 74, 79],
        [68, 71, 76, 71, 68, 71, 76, 80],
      ],
      lead: null,
    },
    // Tema da conquista do Chevette (triunfal, I-V-vi-IV)
    finale: {
      bpm: 104,
      bass: [36, 43, 45, 41],
      arp: [
        [60, 64, 67, 72, 76, 72, 67, 64],
        [55, 59, 62, 67, 71, 67, 62, 59],
        [57, 60, 64, 69, 72, 69, 64, 60],
        [53, 57, 60, 65, 69, 65, 60, 57],
      ],
      lead: [76, null, 76, 77, 79, null, 76, null, 74, null, 74, 76, 79, null, null, null,
             72, null, 72, 74, 76, null, 72, null, 77, null, 76, 74, 72, null, null, null],
    },
    // Suspense do chefe secreto: menor, lento, baixo descendo e batida de coração
    suspense: {
      bpm: 66, heart: true,
      bass: [33, 33, 32, 31],
      arp: [
        [57, 60, 64, 60, 57, 60, 64, 60],
        [57, 60, 65, 60, 57, 60, 65, 60],
        [56, 59, 64, 59, 56, 59, 64, 59],
        [55, 58, 63, 58, 55, 58, 63, 58],
      ],
      lead: [76, null, null, null, 75, null, null, null, 76, null, null, null, 71, null, null, null,
             72, null, null, null, 71, null, null, null, 68, null, null, null, null, null, null, null],
    },
  };

  /* ---------- Temas de cada fase (composições originais) ----------
   * Campos extras: arpWave/arpVol, bassWave/bassPat, leadWave/leadVol/leadLen e drums (estilo da bateria).
   *  urban   - pop de cidade ao pôr do sol (Dó maior, animado)
   *  pride   - house da Parada: bumbo 4x4, palmas e chimbal aberto
   *  sp      - rock sujo da Marginal (Mi menor, baixo serrilhado)
   *  highway - tema heroico da serra (Ré maior, rápido)
   *  savanna - kuduro da savana: percussão quebrada, marimba e pentatônica
   *  touge   - eurobeat noturno da serra japonesa (Lá menor, 160 bpm)
   *  obra    - industrial do canteiro do Alek: batidas metálicas e baixo pesado */
  Object.assign(SONGS, {
    urban: {
      bpm: 140, drums: 'rock', leadWave: 'square', leadVol: 0.06,
      bass: [36, 45, 41, 43, 36, 45, 41, 43],
      arp: [
        [60, 64, 67, 72, 67, 64, 67, 72], [57, 60, 64, 69, 64, 60, 64, 69],
        [53, 57, 60, 65, 60, 57, 60, 65], [55, 59, 62, 67, 62, 59, 62, 67],
        [60, 64, 67, 72, 67, 64, 67, 72], [57, 60, 64, 69, 64, 60, 64, 69],
        [53, 57, 60, 65, 60, 57, 60, 65], [55, 59, 62, 67, 71, 67, 62, 59],
      ],
      lead: [67, null, 72, null, 71, 72, 74, null, 72, null, 69, null, 67, null, 64, null,
             65, null, 69, null, 72, null, 74, 72, 71, null, 67, null, 69, 71, 74, null,
             76, null, 76, 74, 72, null, 69, null, 72, null, 69, 67, 64, null, null, null,
             65, null, 69, 72, 77, null, 76, 74, 74, null, 71, 72, 74, null, null, null],
    },
    pride: {
      bpm: 124, drums: 'house', arpWave: 'sawtooth', arpVol: 0.04, bassWave: 'square', bassPat: 'offbeat', leadWave: 'triangle', leadVol: 0.12, leadLen: 2.2,
      bass: [41, 36, 43, 45],
      arp: [
        [65, 69, 72, 76, 65, 69, 72, 76], [64, 67, 72, 76, 64, 67, 72, 76],
        [62, 67, 71, 74, 62, 67, 71, 74], [64, 69, 72, 76, 64, 69, 72, 76],
      ],
      lead: [77, null, 76, null, 72, null, null, 74, 76, null, 72, null, 67, null, null, null,
             74, null, 72, null, 71, null, 72, 74, 76, null, null, 77, 76, null, 72, null],
    },
    sp: {
      bpm: 150, drums: 'rock', arpWave: 'sawtooth', arpVol: 0.035, bassWave: 'sawtooth', bassPat: 'pump', leadWave: 'square', leadVol: 0.065,
      bass: [40, 40, 36, 38, 40, 40, 36, 35],
      arp: [
        [64, 71, 76, 71, 64, 71, 76, 79], [64, 71, 76, 71, 64, 71, 76, 79],
        [60, 67, 72, 67, 60, 67, 72, 76], [62, 69, 74, 69, 62, 69, 74, 78],
        [64, 71, 76, 71, 64, 71, 76, 79], [64, 71, 76, 71, 64, 71, 76, 79],
        [60, 67, 72, 67, 60, 67, 72, 76], [59, 66, 71, 66, 59, 66, 71, 75],
      ],
      lead: [76, null, 76, 74, 76, null, 79, null, 76, 74, 71, null, 69, null, 71, null,
             72, null, 72, 71, 72, null, 76, null, 74, null, 71, null, 74, 76, 78, null,
             79, null, 78, 76, 74, null, 76, null, 71, null, 67, null, 69, 71, 72, null,
             72, null, 71, 69, 71, null, 74, null, 75, null, 71, null, 66, null, 71, null],
    },
    highway: {
      bpm: 156, drums: 'euro', arpWave: 'square', bassPat: 'octave', leadWave: 'square', leadVol: 0.07,
      bass: [38, 33, 35, 31, 38, 33, 31, 33],
      arp: [
        [62, 66, 69, 74, 69, 66, 69, 74], [57, 61, 64, 69, 64, 61, 64, 69],
        [59, 62, 66, 71, 66, 62, 66, 71], [55, 59, 62, 67, 62, 59, 62, 67],
        [62, 66, 69, 74, 69, 66, 69, 74], [57, 61, 64, 69, 64, 61, 64, 69],
        [55, 59, 62, 67, 62, 59, 62, 67], [57, 61, 64, 69, 73, 69, 64, 61],
      ],
      lead: [74, null, null, 76, 78, null, 81, null, 81, null, 79, 78, 76, null, null, null,
             74, null, null, 76, 78, null, 74, null, 71, null, 73, 74, 76, null, null, null,
             74, null, null, 76, 78, null, 81, null, 83, null, 81, 79, 78, null, 79, null,
             81, null, 79, 78, 76, null, 78, null, 76, null, null, null, 73, null, 76, null],
    },
    savanna: {
      bpm: 128, drums: 'afro', arpWave: 'triangle', arpVol: 0.09, arpEcho: false, bassWave: 'triangle', bassPat: 'afro', leadWave: 'square', leadVol: 0.055, leadLen: 1.2,
      bass: [43, 36, 38, 40],
      arp: [
        [67, 71, 74, 79, 74, 71, 74, 71], [64, 67, 72, 76, 72, 67, 72, 67],
        [62, 66, 69, 74, 69, 66, 69, 66], [64, 67, 71, 76, 71, 67, 71, 67],
      ],
      lead: [79, null, 76, 79, null, 76, 74, null, 71, null, 74, null, 76, null, null, null,
             79, 81, 79, 76, null, 74, 76, null, 74, null, 71, null, 67, null, null, null,
             71, null, 74, 76, null, 79, 76, null, 74, null, 76, 74, 71, null, 69, null,
             67, null, 71, null, 74, 76, 74, 71, 69, null, 71, null, 67, null, null, null],
    },
    touge: {
      bpm: 160, drums: 'euro', arpWave: 'sawtooth', arpVol: 0.04, bassPat: 'octave', bassWave: 'sawtooth', leadWave: 'square', leadVol: 0.075,
      bass: [45, 41, 43, 40, 41, 43, 45, 45],
      arp: [
        [69, 72, 76, 81, 76, 72, 76, 81], [65, 69, 72, 77, 72, 69, 72, 77],
        [67, 71, 74, 79, 74, 71, 74, 79], [64, 67, 71, 76, 71, 67, 71, 76],
        [65, 69, 72, 77, 72, 69, 72, 77], [67, 71, 74, 79, 74, 71, 74, 79],
        [69, 72, 76, 81, 76, 72, 76, 81], [68, 71, 76, 80, 76, 71, 76, 80],
      ],
      lead: [81, null, 79, 81, null, 84, 83, 81, 79, null, 76, null, 77, 79, null, null,
             77, null, 76, 77, null, 81, 79, 77, 76, null, 72, null, 74, 76, null, null,
             72, 74, 76, null, 79, null, 81, null, 83, null, 84, 83, 81, null, 79, null,
             77, null, 79, null, 81, null, 76, null, 81, null, 80, null, 76, null, null, null],
    },
    obra: {
      bpm: 146, drums: 'metal', arpWave: 'sawtooth', arpVol: 0.04, bassWave: 'sawtooth', bassPat: 'pump', leadWave: 'square', leadVol: 0.06, leadLen: 1.2,
      bass: [38, 38, 39, 36, 38, 38, 39, 41],
      arp: [
        [62, 62, 65, 62, 63, 62, 60, 62], [62, 62, 65, 62, 63, 62, 60, 62],
        [63, 63, 67, 63, 65, 63, 62, 63], [60, 60, 64, 60, 62, 60, 58, 60],
        [62, 62, 65, 62, 63, 62, 60, 62], [62, 62, 65, 62, 63, 62, 60, 62],
        [63, 63, 67, 63, 65, 63, 62, 63], [65, 65, 69, 65, 67, 65, 63, 65],
      ],
      lead: [74, null, null, 75, 74, null, 72, null, 70, null, null, null, 69, null, 70, null,
             74, null, null, 75, 77, null, 75, null, 74, null, null, null, null, null, null, null,
             81, null, 80, null, 77, null, 75, null, 74, null, 75, null, 77, null, 74, null,
             75, null, 74, null, 72, null, 70, null, 69, null, null, null, 74, null, null, null],
    },
  });
  /** Música da corrida atual (tema da fase). 'race' vira este tema. */
  let raceSong = 'race';
  function setRaceSong(key) { raceSong = SONGS[key] ? key : 'race'; }

  const music = { song: null, step: 0, next: 0, timer: null };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function ensureScheduler() {
    if (!music.timer) music.timer = setInterval(schedule, 50);
  }
  function schedule() {
    if (!ac || !music.song) return;
    const s = SONGS[music.song];
    const stepDur = 60 / s.bpm / 2; // colcheias
    if (music.next < ac.currentTime) music.next = ac.currentTime + 0.05;
    while (music.next < ac.currentTime + 0.25) {
      const bars = s.bass.length;
      const bar = Math.floor(music.step / 8) % bars;
      const i = music.step % 8;
      const t = music.next;
      if (enabled && musicOn) {
        // baixo: padrões diferentes por estilo
        const root = s.bass[bar], bw = s.bassWave || 'triangle', bv = bw === 'triangle' ? 0.32 : 0.09;
        const pat = s.bassPat || 'octave';
        if (pat === 'octave') tone(mtof(root + (i % 2 ? 12 : 0)), stepDur * 0.85, bw, bv, 0, t, musicBus);
        else if (pat === 'pump') tone(mtof(root + (i === 7 ? 12 : 0)), stepDur * 0.7, bw, bv, 0, t, musicBus);
        else if (pat === 'offbeat') { if (i % 2) tone(mtof(root + 12), stepDur * 0.8, bw, bv * 0.8, 0, t, musicBus); }
        else if (pat === 'afro') { if (i === 0 || i === 3 || i === 6) tone(mtof(root + (i === 6 ? 7 : 0)), stepDur * 1.3, bw, bv, 0, t, musicBus); }
        // arpejo em semicolcheias
        const aw = s.heart ? 'triangle' : (s.arpWave || 'square'), av = s.arpVol || 0.05;
        tone(mtof(s.arp[bar][i]), stepDur * (s.heart ? 0.9 : aw === 'triangle' ? 0.35 : 0.45), aw, av, 0, t, musicBus);
        if (s.arpEcho !== false) tone(mtof(s.arp[bar][(i + 3) % 8]), stepDur * 0.4, aw, av * 0.7, 0, t + stepDur / 2, musicBus);
        // melodia
        if (s.lead) {
          const n = s.lead[music.step % s.lead.length];
          if (n) tone(mtof(n), stepDur * (s.leadLen || 1.6), s.leadWave || 'square', s.leadVol || 0.07, 0, t, musicBus);
        }
        drums(s, i, t, stepDur);
      }
      music.next += stepDur;
      music.step++;
    }
  }
  /** Bateria por estilo (i = colcheia do compasso, 0..7) */
  function drums(s, i, t, stepDur) {
    const kick = (v = 0.5) => tone(120, 0.12, 'sine', v, 0.3, t, musicBus);
    const hat = (v = 0.08, d = 0.04) => noise(d, v, 7000, t, musicBus, 'highpass');
    const snare = (v = 0.18) => noise(0.1, v, 1800, t, musicBus);
    switch (s.drums) {
      case undefined:
        if (s.heart) { if (i === 0 || i === 1) tone(i ? 70 : 85, 0.18, 'sine', 0.6, 0.4, t + (i ? 0.02 : 0), musicBus); return; }
        // falls through (padrão = rock)
      case 'rock':
        if (i % 4 === 0) kick(); if (i % 2 === 1) hat(); if (i === 4) snare(); return;
      case 'house':                                                // bumbo em toda batida, palma no 2 e 4, chimbal aberto no contratempo
        if (i % 2 === 0) kick(0.55);
        if (i === 2 || i === 6) noise(0.12, 0.2, 1500, t, musicBus, 'bandpass');
        if (i % 2 === 1) hat(0.07, 0.12);
        return;
      case 'euro':                                                 // eurobeat: bumbo reto, caixa no 2 e 4, chimbal em toda colcheia
        if (i % 2 === 0) kick(0.55); if (i === 2 || i === 6) snare(0.2); hat(i % 2 ? 0.08 : 0.04); return;
      case 'afro':                                                 // kuduro: bumbo quebrado, chocalho e congas
        if (i === 0 || i === 3 || i === 6) kick(0.5);
        if (i === 4) snare(0.16);
        noise(0.03, i % 2 ? 0.07 : 0.035, 5000, t, musicBus, 'highpass');                   // chocalho
        if (i === 2 || i === 5) tone(i === 2 ? 260 : 196, 0.12, 'sine', 0.22, 0.7, t, musicBus);   // conga
        if (i === 7) tone(330, 0.08, 'sine', 0.15, 0.7, t, musicBus);
        return;
      case 'metal':                                                // industrial: bumbo duplo e "marteladas" metálicas
        if (i === 0 || i === 3 || i === 4) kick(0.55);
        if (i === 2 || i === 6) { noise(0.12, 0.2, 2400, t, musicBus, 'bandpass'); tone(1180, 0.06, 'square', 0.05, 0.9, t, musicBus); }
        if (i % 2 === 1) hat(0.06);
        return;
    }
  }
  /** Troca a música ('menu' | 'race' | null para silêncio). 'race' toca o tema da fase atual. */
  function playMusic(name) {
    if (name === 'race') name = raceSong;
    if (music.song === name) return;
    music.song = name;
    music.step = 0;
    if (!ac) return;
    music.next = ac.currentTime + 0.08;
    musicLevel = name === 'finale' ? 0.55 : name === 'suspense' ? 0.7 : name === 'menu' ? 0.5 : 0.3;   // corridas mais baixas (motor por cima)
    if (musicBus) musicBus.gain.setTargetAtTime(musicOn ? musicLevel : 0, ac.currentTime, 0.1);
    ensureScheduler();
  }

  const later = (ms, fn) => setTimeout(fn, ms);
  let lastSkid = 0;
  let siren = null;

  return {
    init, setEnabled, setMusic, engine, tone, noise, playMusic, setRaceSong,
    isEnabled: () => enabled,
    click: () => tone(1200, 0.04, 'square', 0.07),
    beep: () => tone(440, 0.18, 'square', 0.15),
    go: () => tone(880, 0.5, 'square', 0.18),
    crash: () => { noise(0.4, 0.55, 900); tone(110, 0.3, 'sawtooth', 0.2, 0.4); },
    bump: () => noise(0.12, 0.15, 500),
    lap: () => { tone(660, 0.1); later(110, () => tone(990, 0.2)); },
    finish: () => [523, 659, 784, 1047].forEach((f, i) => later(i * 140, () => tone(f, 0.28, 'square', 0.15))),
    nitro: () => { noise(0.9, 0.35, 2600); tone(180, 0.8, 'sawtooth', 0.12, 3); },
    pass: () => { tone(760, 0.07, 'square', 0.1); later(70, () => tone(1140, 0.1, 'square', 0.1)); },
    passed: () => tone(320, 0.18, 'square', 0.09, 0.6),
    carHit: () => { noise(0.18, 0.35, 700); tone(160, 0.12, 'square', 0.12, 0.5); },
    victory: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => later(i * 150, () => tone(f, 0.3, 'square', 0.15))),
    defeat: () => [392, 349, 311, 262].forEach((f, i) => later(i * 220, () => tone(f, 0.35, 'triangle', 0.2))),
    /** Derrapagem ao frear forte (limitado para não repetir demais) */
    skid: () => {
      if (!ac) return;
      if (ac.currentTime - lastSkid < 0.22) return;
      lastSkid = ac.currentTime;
      noise(0.25, 0.12, 3200, 0, null, 'bandpass');
    },
    buy: () => { tone(988, 0.08, 'square', 0.12); later(80, () => tone(1319, 0.25, 'square', 0.12)); },
    error: () => tone(140, 0.25, 'square', 0.12, 0.7),
    firework: () => { tone(900, 0.35, 'sine', 0.05, 0.3); later(350, () => { noise(0.7, 0.35, 700); tone(70, 0.4, 'sine', 0.3, 0.5); }); },
    keys: () => [1568, 2093, 1760, 2349].forEach((f, i) => later(i * 60, () => tone(f, 0.08, 'square', 0.07))),
    honk: () => { tone(440, 0.12, 'square', 0.12); tone(554, 0.12, 'square', 0.1); later(200, () => { tone(440, 0.18, 'square', 0.12); tone(554, 0.18, 'square', 0.1); }); },
    cheer: () => noise(1.6, 0.18, 1400, 0, null, 'bandpass'),
    // ---- blitz do Matt ----
    sirenStart: () => {
      if (!ac || siren) return;
      const o = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain();
      o.type = 'square'; o.frequency.value = 780;
      lfo.type = 'sine'; lfo.frequency.value = 1.6; lg.gain.value = 170;   // sobe e desce: "uóóó-uóóó"
      lfo.connect(lg); lg.connect(o.frequency);
      g.gain.value = 0.035;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200;
      o.connect(f); f.connect(g); g.connect(sfx);
      o.start(); lfo.start();
      siren = { o, lfo, g };
    },
    sirenStop: () => {
      if (!siren) return;
      const s = siren; siren = null;
      try { s.g.gain.setTargetAtTime(0, ac.currentTime, 0.1); s.o.stop(ac.currentTime + 0.5); s.lfo.stop(ac.currentTime + 0.5); } catch (e) { /* já parado */ }
    },
    cuffs: () => { tone(2200, 0.04, 'square', 0.1); later(70, () => tone(1800, 0.05, 'square', 0.1)); later(140, () => noise(0.08, 0.2, 4000, 0, null, 'highpass')); },
    stamp: () => { noise(0.25, 0.5, 400); tone(90, 0.3, 'sine', 0.4, 0.5); },
    nom: () => [0, 180, 360].forEach((d) => later(d, () => noise(0.08, 0.25, 900, 0, null, 'bandpass'))),
    // ---- itens e desafios da pista ----
    pickup: () => [660, 880, 1100, 1320].forEach((f, i) => later(i * 45, () => tone(f, 0.06, 'square', 0.08))),
    spin: () => { tone(700, 0.6, 'square', 0.12, 0.25); noise(0.5, 0.25, 1500); },
    oil: () => noise(0.3, 0.3, 500),
    throwItem: () => { noise(0.25, 0.2, 2500, 0, null, 'highpass'); tone(300, 0.2, 'triangle', 0.12, 2); },
    shield: () => [523, 784, 1047].forEach((f, i) => later(i * 70, () => tone(f, 0.18, 'triangle', 0.14))),
    shieldBlock: () => tone(1500, 0.15, 'triangle', 0.12, 0.6),
    pad: () => { tone(400, 0.25, 'sawtooth', 0.1, 2.5); noise(0.3, 0.15, 3000); },
    splash: () => noise(0.35, 0.25, 900, 0, null, 'bandpass'),
  };
})();
