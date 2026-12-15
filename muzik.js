// Competition music for the host (projected) screen, synthesised with the Web Audio API:
// no audio files, no network. Original tunes; never needed to play the game.
//
//   KKMuzik.unlock()        call inside a click or key handler; browsers keep audio off until then
//   KKMuzik.start(mode)     loop "lobby" | "question" | "ranking" (the lobby tune, quieter)
//   KKMuzik.cue(name)       end the loop with a one-shot: "reveal" chime or "fanfare"
//   KKMuzik.stop()          silence
//   KKMuzik.setMuted(bool)  remembered in localStorage; KKMuzik.muted() reads it
//
// Notes are scheduled ahead on the AudioContext clock (a lookahead scheduler), so timer jitter
// never reaches the beat. Every note starts and ends at zero gain, so nothing clicks.
(() => {
  const STORE = "kk-canli-muzik";
  const AHEAD = 0.3; // seconds of music scheduled in advance
  const TICK_MS = 50;
  const LEVEL = 0.22; // master volume: background music for a classroom
  const FADE = 0.15;

  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = (name) => {
    const m = /^([A-G])(#|b)?(\d)$/.exec(name);
    const midi = 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
    return 440 * 2 ** ((midi - 69) / 12);
  };
  const chord = (s) => s.split(" ").map(hz);
  // "A4:0:2 C5:2:2" = note : start step : length in steps (16 steps to a bar)
  const melody = (bars) => {
    const map = new Map();
    bars.forEach((bar, b) => bar.split(" ").filter(Boolean).forEach((n) => {
      const [note, at, len] = n.split(":");
      map.set(b * 16 + +at, [hz(note), +len]);
    }));
    return map;
  };

  // Lobby: F major, 112 BPM, 8 bars. A bouncy, friendly waiting tune.
  const LOBBY = {
    bpm: 112, bars: 8, cutoff: 2300,
    chords: ["F3 A3 C4", "D3 F3 A3", "Bb2 D3 F3", "C3 E3 G3", "F3 A3 C4", "A2 C3 E3", ["Bb2 D3 F3", "C3 E3 G3"], "F3 A3 C4"].map((c) => (Array.isArray(c) ? c.map(chord) : chord(c))),
    roots: ["F2", "D2", "Bb1", "C2", "F2", "A1", ["Bb1", "C2"], "F2"].map((r) => (Array.isArray(r) ? r.map(hz) : hz(r))),
    bass: [[0, 3, 0], [6, 2, 12], [8, 3, 0], [12, 2, 7], [14, 2, 12]], // step, length, semitones above the root
    stabs: [2, 6, 10, 14],
    arp: false,
    kick: [0, 8], kickVol: 0.35,
    hat: [4, 12], hatVol: 0.035,
    lead: melody([
      "A4:0:2 C5:2:2 F5:4:4 E5:8:2 F5:10:2 G5:12:4",
      "A5:0:2 G5:2:2 F5:4:4 D5:8:6",
      "D5:0:2 F5:2:2 Bb5:4:4 A5:8:2 G5:10:2 F5:12:4",
      "G5:0:4 E5:4:2 C5:6:2 E5:8:2 G5:10:6",
      "A4:0:2 C5:2:2 F5:4:4 E5:8:2 F5:10:2 A5:12:4",
      "C6:0:4 A5:4:2 E5:6:2 A5:8:8",
      "Bb5:0:2 A5:2:2 G5:4:2 F5:6:2 G5:8:2 A5:10:2 Bb5:12:2 G5:14:2",
      "F5:0:6 C5:8:2 A4:10:2 F4:12:4",
    ]),
  };

  // Question: A minor, 140 BPM, 8 bars. Driving eighths, a ticking arpeggio, the same few notes rising.
  const QUESTION = {
    bpm: 140, bars: 8, cutoff: 2600,
    chords: ["A3 C4 E4", "F3 A3 C4", "C4 E4 G4", "G3 B3 D4", "A3 C4 E4", "F3 A3 C4", "G3 B3 D4", "E3 G#3 B3"].map(chord),
    roots: ["A1", "F1", "C2", "G1", "A1", "F1", "G1", "E1"].map(hz),
    bass: [[0, 1.5, 0], [2, 1.5, 0], [4, 1.5, 12], [6, 1.5, 0], [8, 1.5, 0], [10, 1.5, 0], [12, 1.5, 12], [14, 1.5, 7]],
    stabs: [],
    arp: true,
    kick: [0, 4, 8, 12], kickVol: 0.4,
    hat: [2, 6, 10, 14], hatVol: 0.045,
    lead: melody([
      "E5:0:2 A5:4:2 C6:6:2 B5:8:4 A5:12:4",
      "F5:0:2 A5:4:2 C6:6:2 A5:8:8",
      "G5:0:2 C6:4:2 E6:6:2 D6:8:4 C6:12:4",
      "B5:0:4 G5:4:4 D5:8:8",
      "E5:0:2 A5:4:2 C6:6:2 B5:8:4 A5:12:4",
      "A5:0:2 C6:4:2 F6:6:2 E6:8:8",
      "D6:0:2 B5:2:2 G5:4:4 B5:8:2 D6:10:6",
      "E6:0:4 D6:4:2 B5:6:2 G#5:8:8",
    ]),
  };

  const MODES = { lobby: [LOBBY, 1], question: [QUESTION, 1], ranking: [LOBBY, 0.45] };

  let ctx = null;
  let master = null;
  let noise = null;
  let loop = null; // { mode, song, bus, step, next, timer }
  let want = null; // mode asked for before the first gesture
  let muted = false;
  let busyUntil = 0; // context time when the last one-shot has finished ringing
  const stats = { steps: 0, resyncs: 0, cues: 0 };
  try { muted = localStorage.getItem(STORE) === "0"; } catch { /* private mode */ }

  // ----- instruments -----
  function tone(t, f, dur, type, vol, out, attack = 0.008) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(vol * 0.4, t + Math.max(attack + 0.01, dur * 0.7));
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function kick(t, vol, out) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    g.gain.linearRampToValueAtTime(0, t + 0.2);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.22);
  }
  function hat(t, vol, out) {
    const s = ctx.createBufferSource();
    const hp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    s.buffer = noise;
    hp.type = "highpass";
    hp.frequency.value = 7000;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    g.gain.linearRampToValueAtTime(0, t + 0.05);
    s.connect(hp).connect(g).connect(out);
    s.start(t);
    s.stop(t + 0.06);
  }
  const lead = (t, f, dur, out) => { tone(t, f, dur, "triangle", 0.3, out); tone(t, f, dur, "square", 0.05, out); };
  const bell = (t, f, dur, out) => { tone(t, f, dur, "sine", 0.28, out, 0.004); tone(t, f * 2, dur * 0.6, "triangle", 0.06, out, 0.004); };

  // A loop or one-shot plays into its own bus, so it can fade out without touching the next one.
  function bus(level, cutoff) {
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = cutoff;
    g.gain.value = level;
    g.connect(lp).connect(master);
    return g;
  }
  function fadeOut(g) {
    const t = ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0, t + FADE);
    setTimeout(() => g.disconnect(), (FADE + AHEAD + 0.2) * 1000);
  }

  // ----- the loop -----
  function play(song, step, t, out) {
    const sd = 60 / song.bpm / 4;
    const bar = Math.floor(step / 16) % song.bars;
    const s = step % 16;
    const half = s < 8 ? 0 : 1;
    const r = song.roots[bar];
    const c = song.chords[bar];
    const root = Array.isArray(r) ? r[half] : r; // a bar may hold two chords, one per half
    const notes = Array.isArray(c[0]) ? c[half] : c;
    for (const [at, len, up] of song.bass) {
      if (at === s) { tone(t, root * 2 ** (up / 12), len * sd, "triangle", 0.42, out); tone(t, root * 2 ** (up / 12), len * sd, "square", 0.04, out); }
    }
    if (song.stabs.includes(s)) notes.forEach((f) => tone(t, f * 2, sd * 1.5, "triangle", 0.07, out));
    if (song.arp) tone(t, notes[[0, 1, 2, 1][s % 4]] * 2, sd * 0.9, "square", 0.035, out, 0.004);
    if (song.kick.includes(s)) kick(t, song.kickVol, out);
    if (song.hat.includes(s)) hat(t, song.hatVol, out);
    const n = song.lead.get(bar * 16 + s);
    if (n) lead(t, n[0], n[1] * sd, out);
  }

  function tick() {
    if (!loop || ctx.state !== "running") return;
    const now = ctx.currentTime;
    // Timers were held back (a busy or background tab): rejoin the beat instead of bursting notes.
    if (loop.next < now - 0.05) { loop.next = now + 0.05; stats.resyncs += 1; }
    const sd = 60 / loop.song.bpm / 4;
    while (loop.next < now + AHEAD) {
      play(loop.song, loop.step, loop.next, loop.bus);
      loop.step = (loop.step + 1) % (loop.song.bars * 16);
      loop.next += sd;
      stats.steps += 1;
    }
  }

  function end() {
    if (!loop) return;
    clearInterval(loop.timer);
    fadeOut(loop.bus);
    loop = null;
  }

  function begin(mode) {
    const [song, level] = MODES[mode];
    end();
    loop = { mode, song, bus: bus(level, song.cutoff), step: 0, next: ctx.currentTime + 0.06, timer: setInterval(tick, TICK_MS) };
    wake();
    tick();
  }

  // ----- one-shots -----
  const CUES = {
    // time's up: a rising four-note bell
    reveal: { cutoff: 5000, notes: [[0, "C6", 0.9, bell], [0.08, "E6", 0.9, bell], [0.16, "G6", 0.9, bell], [0.24, "C7", 1.2, bell]] },
    // winners: ta-ta-ta taaa, a step up, and a full C major chord
    fanfare: {
      cutoff: 2800,
      notes: [
        [0, "G4", 0.14, lead], [0.16, "G4", 0.14, lead], [0.32, "G4", 0.14, lead],
        [0.48, "C5", 0.55, lead], [0.48, "E4", 0.55, lead], [0.48, "C3", 0.55, (t, f, d, o) => tone(t, f, d, "triangle", 0.4, o)],
        [1.06, "A4", 0.14, lead], [1.22, "B4", 0.14, lead],
        [1.38, "C5", 1.3, lead], [1.38, "E5", 1.3, lead], [1.38, "G5", 1.3, lead],
        [1.38, "C3", 1.3, (t, f, d, o) => tone(t, f, d, "triangle", 0.45, o)],
      ],
      kicks: [0.48, 1.38],
    },
  };

  function cue(name) {
    want = null;
    if (!ctx) return;
    end();
    if (muted || document.hidden) return wakeOrSleep();
    const c = CUES[name];
    const out = bus(1, c.cutoff);
    const t = ctx.currentTime + 0.05;
    c.notes.forEach(([at, note, dur, inst]) => inst(t + at, hz(note), dur, out));
    (c.kicks || []).forEach((at) => kick(t + at, 0.4, out));
    stats.cues += 1;
    busyUntil = t + 3;
    wake();
    setTimeout(() => { out.disconnect(); wakeOrSleep(); }, 3500);
  }

  // ----- context state: running only while something should sound -----
  function wake() {
    if (ctx && !muted && !document.hidden && ctx.state === "suspended") ctx.resume();
  }
  function wakeOrSleep() {
    if (!ctx) return;
    if (muted || document.hidden || (!loop && ctx.currentTime > busyUntil)) {
      // Let the fade finish, then stop the audio thread.
      setTimeout(() => {
        const quiet = muted || document.hidden || (!loop && ctx.currentTime > busyUntil);
        if (quiet && ctx.state === "running") ctx.suspend();
      }, (FADE + 0.1) * 1000);
    } else wake();
  }
  document.addEventListener("visibilitychange", wakeOrSleep);

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : LEVEL;
      master.connect(comp).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (want && !loop) begin(want);
    wakeOrSleep();
  }

  function setMuted(m) {
    muted = !!m;
    try { localStorage.setItem(STORE, muted ? "0" : "1"); } catch { /* private mode */ }
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(muted ? 0 : LEVEL, t + 0.1);
    wakeOrSleep();
  }

  window.KKMuzik = {
    unlock,
    start(mode) {
      if (!MODES[mode]) return;
      want = mode;
      if (!ctx || (loop && loop.mode === mode)) return;
      begin(mode);
    },
    cue,
    stop() { want = null; if (ctx) { end(); wakeOrSleep(); } },
    setMuted,
    muted: () => muted,
    // For checking by hand in the console: is it running, and has the beat ever slipped?
    state: () => ({ context: ctx ? ctx.state : "none", mode: loop ? loop.mode : null, muted, time: ctx ? +ctx.currentTime.toFixed(2) : 0, ...stats }),
  };
})();
