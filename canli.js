// Live quiz client: the host (teacher) screen and the player (child) screen.
// Every game screen is drawn only from the latest `view` the server sends.
(() => {
  const HOST_STORE = "kk-canli-host";
  const PLAYER_STORE = "kk-canli-oyuncu";
  const REMOVED_STORE = "kk-canli-cikarildi";
  const BACKOFF_MS = [1000, 2000, 4000, 8000];
  const GONE_AFTER_FAILURES = 3;
  const PING_EVERY_MS = 10000;
  const PONG_WITHIN_MS = 5000;
  const HIDDEN_RECONNECT_MS = 5000;

  // One WebSocket to /canli/<code> that reconnects with backoff until the caller closes it
  // or the server closes it with 4001 (player removed).
  // A "ping" every 10 s must be answered (by "pong" or any message) within 5 s, or the socket
  // is treated as dead (half-open after a network change or a sleeping tablet) and replaced.
  // onStatus("open" | "reconnecting" | "closed", failures): failures = closes in a row without an open.
  function connect(code, query, { onMessage, onStatus = () => {} }) {
    const scheme = location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${scheme}//${location.host}/canli/${encodeURIComponent(code)}?${new URLSearchParams(query)}`;
    let ws = null;
    let timer = null;
    let stopped = false;
    let failures = 0;
    let pinger = null;
    let pongWait = null;
    let hiddenAt = null;

    const quiet = () => {
      clearInterval(pinger);
      clearTimeout(pongWait);
      pinger = null;
      pongWait = null;
    };

    // Forget a socket without waiting for its close handshake (a dead one may never finish it).
    function drop(sock) {
      sock.onopen = sock.onmessage = sock.onclose = null;
      try { sock.close(1000); } catch { /* already closed */ }
    }

    function open() {
      timer = null;
      const sock = new WebSocket(url);
      ws = sock;
      sock.onopen = () => {
        failures = 0;
        onStatus("open", 0);
        quiet();
        pinger = setInterval(() => ping(sock), PING_EVERY_MS);
      };
      sock.onmessage = (e) => {
        clearTimeout(pongWait);
        pongWait = null;
        if (e.data === "pong") return;
        let msg;
        try { msg = JSON.parse(e.data); } catch { return; }
        if (msg && typeof msg === "object") onMessage(msg);
      };
      sock.onclose = (e) => lost(sock, e.code);
    }

    // Ask the server for a "pong"; only a missing reply means the socket is dead.
    function ping(sock) {
      if (ws !== sock || sock.readyState !== WebSocket.OPEN || pongWait) return;
      try { sock.send("ping"); } catch { /* lost() follows */ }
      pongWait = setTimeout(() => lost(sock, 0), PONG_WITHIN_MS);
    }

    function lost(sock, closeCode) {
      if (ws !== sock || stopped) return;
      ws = null;
      quiet();
      drop(sock);
      if (closeCode === 4001) {
        halt();
        onStatus("closed", failures);
        return;
      }
      const wait = BACKOFF_MS[Math.min(failures, BACKOFF_MS.length - 1)];
      failures += 1;
      onStatus("reconnecting", failures);
      timer = setTimeout(open, wait);
    }

    // Back from a long sleep or another tab: check the socket now instead of waiting for the next ping.
    // A healthy socket is kept, so the answer buttons stay usable; only a silent one is replaced.
    function onVisibility() {
      if (document.hidden) {
        hiddenAt = Date.now();
        return;
      }
      const away = hiddenAt === null ? 0 : Date.now() - hiddenAt;
      hiddenAt = null;
      if (stopped || away <= HIDDEN_RECONNECT_MS) return;
      if (ws) return ping(ws);
      clearTimeout(timer); // waiting on backoff: try now
      open();
    }
    document.addEventListener("visibilitychange", onVisibility);

    function halt() {
      stopped = true;
      clearTimeout(timer);
      quiet();
      document.removeEventListener("visibilitychange", onVisibility);
    }

    open();
    return {
      send(obj) {
        if (!ws || ws.readyState !== WebSocket.OPEN) return false;
        ws.send(JSON.stringify(obj));
        return true;
      },
      close() {
        halt();
        const sock = ws;
        ws = null;
        if (sock) drop(sock);
      },
    };
  }

  // sessionStorage record that survives a reload of the same tab; `valid` rejects stale shapes.
  function session(key, valid) {
    return {
      read() {
        try {
          const s = JSON.parse(sessionStorage.getItem(key) || "null");
          if (s && typeof s === "object" && valid(s)) return s;
        } catch { /* unreadable: treat as absent */ }
        return null;
      },
      write(s) { try { sessionStorage.setItem(key, JSON.stringify(s)); } catch { /* private mode */ } },
      clear() { try { sessionStorage.removeItem(key); } catch { /* private mode */ } },
    };
  }
  const isCode = (c) => typeof c === "string" && /^\d{6}$/.test(c);
  const store = session(HOST_STORE, (s) => isCode(s.code) && typeof s.hostKey === "string");
  const playerStore = session(PLAYER_STORE, (s) => isCode(s.code) && typeof s.playerId === "string");

  // Codes of games this device was removed from (localStorage, so a new tab cannot rejoin either).
  const removedCodes = {
    read() {
      try {
        const list = JSON.parse(localStorage.getItem(REMOVED_STORE) || "[]");
        return Array.isArray(list) ? list.filter(isCode) : [];
      } catch { return []; }
    },
    has(c) { return this.read().includes(c); },
    add(c) {
      if (!isCode(c)) return;
      const list = [...this.read().filter((x) => x !== c), c].slice(-20);
      try { localStorage.setItem(REMOVED_STORE, JSON.stringify(list)); } catch { /* private mode */ }
    },
  };

  const shell = (root, inner) => {
    root.innerHTML = `<main class="canli" id="ana" tabindex="-1"><div class="canli-ic">${inner}</div></main>`;
    return root.querySelector(".canli-ic");
  };

  // A refused upgrade looks like a network drop, so ask over plain HTTP why it fails:
  // 404 no game, 403 wrong host key, 401 login expired, 426 the game is fine.
  // Resolves to the status, or null when the server cannot be reached.
  const probeStatus = (code, query) =>
    fetch(`/canli/${encodeURIComponent(code)}?${new URLSearchParams(query)}`, { cache: "no-store" })
      .then((r) => r.status, () => null);

  // The password cookie expired: reconnecting cannot help. Reloading shows the password page;
  // the session record is kept so the screen returns to the same game after logging in.
  function expiredNotice(root, ik) {
    const flag = root.querySelector(".baglanti");
    if (flag) flag.hidden = true;
    const box = root.querySelector(".canli-ic");
    if (!box || box.querySelector(".oturum")) return;
    box.insertAdjacentHTML("afterbegin", `<div class="canli-uyari oturum" role="alert"><p>Oturumun süresi doldu. Sayfayı yenileyip şifreyi yeniden gir.</p>
      <button type="button" class="dugme yenile">${ik("redo")} Sayfayı yenile</button></div>`);
    const b = box.querySelector(".yenile");
    b.addEventListener("click", () => location.reload());
    b.focus({ preventScroll: true });
  }

  // Local countdown for the question screen, re-synced to the server's remainingMs on every view.
  function countdown() {
    let tick = null;
    let deadline = 0;
    let limitMs = 1;
    return {
      sync(remainingMs, limit) {
        const rem = Math.max(0, remainingMs || 0);
        deadline = performance.now() + rem;
        limitMs = Math.max(limit, rem, 1);
      },
      remaining: () => Math.max(0, deadline - performance.now()),
      run(box) {
        clearInterval(tick);
        const paint = () => {
          const rem = Math.max(0, deadline - performance.now());
          const sn = box.querySelector(".sn");
          const bar = box.querySelector(".sure");
          if (!sn || !bar) return;
          sn.textContent = Math.ceil(rem / 1000);
          bar.firstElementChild.style.transform = `scaleX(${rem / limitMs})`;
          bar.classList.toggle("az", rem <= 5000);
        };
        paint();
        tick = setInterval(paint, 200);
      },
      stop() {
        clearInterval(tick);
        tick = null;
      },
    };
  }

  // Reading step ("Hazır ol"): until showAt the server sends the question without its options.
  const hasOptions = (v) => !!(v && v.question && Array.isArray(v.question.options));
  const readSeconds = (ms) => Math.max(1, Math.ceil((Number.isFinite(ms) ? ms : 0) / 1000));
  const readyBlock = (v) => `<div class="hazir" role="status"><span class="hazir-ad">Hazır ol</span>
    <span class="hazir-sn" aria-hidden="true">${readSeconds(v.showInMs)}</span><span class="gizli">Seçenekler birazdan geliyor.</span></div>`;

  // Local 5-4-3-2-1 for the reading step, re-synced to the server's showInMs on every view.
  // It holds at 1 until the view with the options arrives.
  function readyCountdown() {
    let tick = null;
    let showAt = 0;
    return {
      run(box, showInMs) {
        clearInterval(tick);
        showAt = performance.now() + Math.max(0, Number.isFinite(showInMs) ? showInMs : 0);
        const paint = () => {
          const el = box.querySelector(".hazir-sn");
          if (!el) return;
          const n = String(readSeconds(showAt - performance.now()));
          if (el.textContent === n) return;
          el.textContent = n;
          el.classList.remove("tik");
          void el.offsetWidth; // restart the pop for the new number
          el.classList.add("tik");
        };
        paint();
        tick = setInterval(paint, 100);
      },
      stop() {
        clearInterval(tick);
        tick = null;
      },
    };
  }

  // Streak marker icon (a small flame), drawn like the sprite icons.
  const FLAME = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.5c-3.9 0-6.6-2.7-6.6-6.3 0-3.6 2.7-5.6 4-8.7.5 2 1.5 3.2 2.7 3.8.2-2.7 1.4-5.2 3.6-6.8-.4 2.9.6 4.8 2 6.6 1.2 1.6 1.9 3.2 1.9 5.1 0 3.6-2.7 6.3-7.6 6.3z"/><path d="M12 21.5c-1.7 0-2.9-1.2-2.9-2.8 0-1.6 1.3-2.6 2.1-4 .5 1.2 1.3 1.7 2 2 .9.8 1.6 1.5 1.6 2.4 0 1.5-1.2 2.4-2.8 2.4z"/></svg>`;
  const DOWNLOAD = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>`;

  // ---------- teacher report (host only, from the ended view's `report`) ----------
  // One mark per child per revealed question: icon + words, never colour alone.
  const MARKS = {
    correct: { cls: "dogru", icon: "check", label: "Doğru", csv: "Doğru" },
    wrong: { cls: "yanlis", icon: "x", label: "Yanlış", csv: "Yanlış" },
    none: { cls: "bos", icon: "clock", label: "Cevap yok", csv: "Boş" },
    late: { cls: "sonra", icon: "door", label: "Sonra katıldı", csv: "Sonra katıldı" },
  };
  const markOf = (m) => MARKS[m] || MARKS.none;
  const reportOf = (v) => {
    const r = v && v.report;
    return r && Array.isArray(r.questions) && Array.isArray(r.players) ? r : null;
  };
  const whole = (n) => (Number.isFinite(n) ? n : 0);

  // Per-question figures. A question no child could answer (all joined later) has no percentage.
  function questionStats(r, HARF) {
    return r.questions.map((q, i) => {
      const options = Array.isArray(q.options) ? q.options : [];
      const eligible = r.players.filter((p) => (Array.isArray(p.marks) ? p.marks[i] : "none") !== "late").length;
      const share = Math.min(1, Math.max(0, whole(q.correctShare)));
      const w = Number.isInteger(q.wrongMost) && q.wrongMost >= 0 && q.wrongMost < options.length ? q.wrongMost : null;
      return {
        n: i + 1,
        text: String(q.q ?? ""),
        share,
        pct: eligible ? Math.round(share * 100) : null,
        wrong: w === null ? null : { letter: HARF[w], text: String(options[w]) },
      };
    });
  }

  // CSV for Excel in Turkish: UTF-8 with BOM, ";" separator, CRLF rows.
  function reportCsv(r, HARF) {
    const cell = (x) => {
      let s = String(x ?? "");
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // a nickname must not run as a spreadsheet formula
      return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const stats = questionStats(r, HARF);
    const rows = [["Sıra", "Ad", "Puan", "Doğru", ...stats.map((q) => `S${q.n}`)]];
    for (const p of r.players) {
      const marks = Array.isArray(p.marks) ? p.marks : [];
      rows.push([whole(p.rank), p.name, whole(p.score), whole(p.correctCount), ...stats.map((_, i) => markOf(marks[i]).csv)]);
    }
    rows.push([]);
    rows.push(["Soru", "Metin", "Doğru oranı", "En çok seçilen yanlış"]);
    for (const q of stats) {
      rows.push([`S${q.n}`, q.text, q.pct === null ? "" : `%${q.pct}`, q.wrong ? `${q.wrong.letter}) ${q.wrong.text}` : ""]);
    }
    return "﻿" + rows.map((row) => row.map(cell).join(";")).join("\r\n") + "\r\n";
  }

  function downloadReport(r, HARF) {
    const d = new Date();
    const two = (n) => String(n).padStart(2, "0");
    const name = `kitapkurdu-yarisma-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.csv`;
    const url = URL.createObjectURL(new Blob([reportCsv(r, HARF)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.hidden = true;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ---------- host ----------
  function host(root, kk) {
    const { D, esc, ik, HARF, karistir, soruHavuzu, hazirla } = kk;
    // While another game runs (and this is not the teacher's browser) the book list arrives empty.
    const firstGroup = D.groups[0];
    const st = { src: firstGroup ? "k:" + firstGroup.books[0] : "", count: 10, sec: firstGroup ? firstGroup.time : 20, secTouched: false };
    let alive = true;
    let conn = null;
    let game = null; // { code, hostKey }
    let last = null; // latest view
    let ask = null; // playerId waiting for "remove?" confirmation
    let askEnd = false; // "end the game?" confirmation open
    let reportOpen = false; // the ended game shows the report instead of the podium
    const timer = countdown();
    const readyCount = readyCountdown();
    let probing = false;
    let stage = null;
    const music = window.KKMuzik || null;

    const stop = () => {
      if (conn) conn.close();
      conn = null;
      timer.stop();
      readyCount.stop();
    };
    // Music switch in the host toolbar; any click also unlocks audio (browsers need a gesture).
    const musicButton = () => (music
      ? `<button type="button" class="muzik${music.muted() ? " kapali" : ""}">${ik(music.muted() ? "music-off" : "music")}<span>Müzik ${music.muted() ? "kapalı" : "açık"}</span></button>`
      : "");
    const onRootClick = (e) => {
      if (!music) return;
      const b = e.target.closest?.(".muzik");
      if (b) {
        music.setMuted(!music.muted()); // before unlock, so a first click on "off" never sounds
        b.outerHTML = musicButton();
        root.querySelector(".muzik")?.focus();
      }
      music.unlock();
    };
    root.addEventListener("click", onRootClick);
    kk.setCleanup(() => { alive = false; stop(); music?.stop(); root.removeEventListener("click", onRootClick); });
    document.title = "Canlı Yarışma · Kitap Kurdu";

    // ----- setup -----
    const groupOf = (src) => D.groups.find((g) => (src.startsWith("g:") ? g.id === src.slice(2) : g.books.includes(src.slice(2))));
    const idsOf = (src) => (src.startsWith("g:") ? groupOf(src).books : [src.slice(2)]);

    function setup(message) {
      stop();
      music?.stop();
      game = null;
      last = null;
      if (!firstGroup) {
        const box = shell(root, `<h1 class="canli-bas">Canlı <span>Yarışma</span></h1>
          <div class="kagit canli-kur kilitli">
            ${message ? `<p class="canli-uyari" role="alert">${esc(message)}</p>` : ""}
            <h2 class="bas">Şu an bir yarışma sürüyor</h2>
            <p class="alt">Yeni bir oyun, süren yarışma bitince açılabilir.</p>
            <button type="button" class="dugme acik buyuk yenile">${ik("redo")} Yenile</button>
          </div>`);
        box.querySelector(".yenile").addEventListener("click", () => location.reload());
        return;
      }
      const pool = soruHavuzu(idsOf(st.src)).length;
      const count = Math.min(st.count, pool);
      const pick = (k, v, label) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(st[k]) === String(v)}">${label}</button>`;
      // The group's own time (e.g. 25 s) gets its own pill, so the pressed pill always matches the summary.
      const times = [...new Set([10, 20, 30, st.sec])].sort((a, b) => a - b);
      const box = shell(root, `<div class="canli-arac">${musicButton()}</div>
        <h1 class="canli-bas">Canlı <span>Yarışma</span></h1>
        <p class="canli-alt">Oyunu aç, kodu ekrana yansıt. Çocuklar kendi cihazlarından bu kodla katılır.</p>
        <div class="kagit canli-kur">
          ${message ? `<p class="canli-uyari" role="alert">${esc(message)}</p>` : ""}
          <span class="secim-ad" id="cs-kitap">Kitap</span>
          ${D.groups.map((g) => `<span class="grup-ad" id="cs-${g.id}">${esc(g.title)}</span>
            <div class="secim" role="group" aria-labelledby="cs-kitap cs-${g.id}">${g.books.map((id) => pick("src", "k:" + id, esc(D.books[id].title))).join("")}${pick("src", "g:" + g.id, "İki kitap")}</div>`).join("")}
          <span class="secim-ad" id="cs-sayi">Soru sayısı</span>
          <div class="secim" role="group" aria-labelledby="cs-sayi">${pick("count", 10, "10")}${pick("count", 20, "20")}${pick("count", Infinity, `Hepsi (${pool})`)}</div>
          <span class="secim-ad" id="cs-sure">Süre</span>
          <div class="secim" role="group" aria-labelledby="cs-sure">${times.map((n) => pick("sec", n, `${n} sn`)).join("")}</div>
          <p class="ozet">${count} soru · soru başına ${st.sec} saniye</p>
          <button type="button" class="dugme sari buyuk oyun-ac">${ik("play")} Oyunu Aç</button>
        </div>`);
      box.querySelector(".canli-kur").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-k]");
        if (!b) return;
        const k = b.dataset.k;
        if (k === "src") {
          st.src = b.dataset.v;
          if (!st.secTouched) st.sec = groupOf(st.src).time;
        } else {
          st[k] = +b.dataset.v;
          if (k === "sec") st.secTouched = true;
        }
        setup();
        root.querySelector(`button[data-k="${k}"][aria-pressed="true"]`)?.focus();
      });
      box.querySelector(".oyun-ac").addEventListener("click", (e) => create(e.currentTarget, count));
    }

    async function create(button, count) {
      button.disabled = true;
      const questions = karistir(soruHavuzu(idsOf(st.src))).map(hazirla).slice(0, count)
        .map(({ q, options, answer }) => ({ q, options, answer }));
      let res;
      try {
        res = await fetch("/canli/yeni", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ questions, seconds: st.sec }),
        });
      } catch {
        if (alive) setup("Sunucuya ulaşılamadı. İnternet bağlantısına bakıp yeniden dene.");
        return;
      }
      if (!alive) return;
      if (res.status === 503) return setup("Şu an yeni oyun açılamadı. Biraz sonra yeniden dene.");
      let body = null;
      try { body = await res.json(); } catch { /* not JSON */ }
      if (!alive) return;
      if (!res.ok || !body || !/^\d{6}$/.test(body.code) || typeof body.hostKey !== "string") {
        return setup("Oyun açılamadı. Yeniden dene.");
      }
      const g = { code: body.code, hostKey: body.hostKey };
      store.write(g);
      play(g);
    }

    // ----- game -----
    function play(g) {
      stop();
      game = g;
      last = null;
      ask = null;
      askEnd = false;
      reportOpen = false;
      const box = shell(root, `<div class="canli-arac"><p class="baglanti" role="status" hidden>Bağlantı yeniden kuruluyor…</p>${musicButton()}</div><div class="sahne"></div>`);
      stage = box.querySelector(".sahne");
      stage.addEventListener("click", onClick);
      conn = connect(g.code, { role: "host", key: g.hostKey }, { onMessage, onStatus });
    }

    function onMessage(msg) {
      if (!alive) return;
      if (msg.t === "view" && msg.view && typeof msg.view === "object") show(msg.view);
      else if (msg.t === "error" && msg.error === "no-game") gone();
    }

    function onStatus(status, failures) {
      if (!alive) return;
      const flag = root.querySelector(".baglanti");
      if (flag) flag.hidden = status !== "reconnecting";
      // No live socket: hold the main button until the fresh view arrives (show() gives it back).
      if (status === "reconnecting") stage?.querySelector(".ileri")?.setAttribute("disabled", "");
      if (status === "reconnecting" && failures >= GONE_AFTER_FAILURES) probe();
    }

    // 404 no game or 403 wrong host key: the game is gone; 401: login expired.
    // Anything else (426 = game is fine, 5xx, offline) means keep reconnecting.
    function probe() {
      if (probing || !game) return;
      probing = true;
      const g = game;
      probeStatus(g.code, { role: "host", key: g.hostKey })
        .then((status) => {
          if (!alive || game !== g) return;
          if (status === 404 || status === 403) gone();
          else if (status === 401) expired();
        })
        .finally(() => { probing = false; });
    }

    function expired() {
      stop();
      music?.stop();
      expiredNotice(root, ik);
    }

    function gone() {
      if (last && last.phase === "ended") {
        // Game deleted after the podium: keep the podium on screen, stop reconnecting.
        stop();
        const flag = root.querySelector(".baglanti");
        if (flag) flag.hidden = true;
        return;
      }
      store.clear();
      setup("Bu oyun artık yok. Yeni bir oyun açabilirsin.");
    }

    function advance() {
      if (!last || !conn) return;
      if (conn.send({ t: "advance", phase: last.phase, index: last.index })) {
        stage.querySelector(".ileri")?.setAttribute("disabled", "");
      }
    }

    function onClick(e) {
      const t = e.target.closest("button");
      if (!t) return;
      if (t.classList.contains("ileri")) return advance();
      // One confirmation at a time: opening one closes the other.
      if (t.classList.contains("bitir")) { askEnd = true; ask = null; drawPlayers(); drawEnd(); return stage.querySelector(".bitir-evet")?.focus(); }
      if (t.classList.contains("bitir-evet")) {
        if (conn?.send({ t: "end" })) t.disabled = true;
        return;
      }
      if (t.classList.contains("bitir-vazgec")) { askEnd = false; drawEnd(); return stage.querySelector(".bitir")?.focus(); }
      if (t.classList.contains("yeni")) { store.clear(); return setup(); }
      if (t.classList.contains("rapor-ac")) return openReport();
      if (t.classList.contains("rapor-indir")) { const r = reportOf(last); if (r) downloadReport(r, HARF); return; }
      if (t.classList.contains("kursu-don")) {
        reportOpen = false;
        drawPodium(last, true);
        window.scrollTo(0, 0);
        return stage.querySelector(".rapor-ac")?.focus({ preventScroll: true });
      }
      if (t.classList.contains("cocuk")) { ask = t.dataset.id; askEnd = false; drawEnd(); drawPlayers(); return stage.querySelector(".cikar")?.focus(); }
      if (t.classList.contains("cikar")) { if (ask) conn?.send({ t: "remove", playerId: ask }); ask = null; return drawPlayers(); }
      if (t.classList.contains("vazgec")) {
        const id = ask;
        ask = null;
        drawPlayers();
        return [...stage.querySelectorAll(".cocuk")].find((b) => b.dataset.id === id)?.focus();
      }
    }

    function show(v) {
      const prev = last;
      last = v;
      // The answer timer runs only once the options are out; the reading step has its own count.
      if (v.phase === "question" && hasOptions(v)) timer.sync(v.remainingMs, v.limitMs || 0);
      else timer.stop();
      if (v.phase !== "question") readyCount.stop();
      const same = prev && prev.phase === v.phase && prev.index === v.index;
      if (!same) {
        askEnd = false;
        reportOpen = false;
        cueMusic(v);
        draw(v);
        window.scrollTo(0, 0);
        stage.querySelector(".ileri")?.focus({ preventScroll: true });
      } else if (v.phase === "lobby") {
        drawPlayers();
      } else if (v.phase === "ranking") {
        const list = stage.querySelector(".ilk5-kutu");
        if (list) list.innerHTML = topList(v);
        drawPlayers();
      } else if (v.phase === "question") {
        if (hasOptions(v)) openOptions(v);
        else readyCount.run(stage, v.showInMs);
        const c = stage.querySelector(".cevapsay");
        if (c) c.textContent = answeredText(v);
      }
      // A re-sent view (e.g. an ignored advance) must give the button back.
      const next = stage.querySelector(".ileri");
      if (next) next.disabled = v.phase === "lobby" && !(v.players || []).length;
    }

    // Lobby and question loop; reveal ends the loop with a chime; ranking is the lobby tune, quieter;
    // the podium gets a fanfare, then silence.
    function cueMusic(v) {
      if (!music) return;
      if (v.phase === "lobby" || v.phase === "question" || v.phase === "ranking") music.start(v.phase);
      else if (v.phase === "reveal") music.cue("reveal");
      else if (v.phase === "ended" && Array.isArray(v.top) && v.top.length) music.cue("fanfare");
      else music.stop();
    }

    const players = (v) => (Array.isArray(v.players) ? v.players : []);
    const answeredText = (v) =>
      `${v.answeredCount || 0} / ${Number.isFinite(v.eligibleCount) ? v.eligibleCount : players(v).length} cevap`;
    // A streak of 3 or more correct answers in a row: flame and the number, spelled out for screen readers.
    const streakMark = (s) => (Number.isInteger(s) && s >= 3
      ? `<span class="seri-isaret">${FLAME}<span aria-hidden="true">${s}</span><span class="gizli">, ${s} doğru üst üste</span></span>`
      : "");
    const topList = (v) => {
      const top = Array.isArray(v.top) ? v.top : [];
      return top.length ? `<ol class="ilk5">${top.map((r) => `<li><span class="no">${r.rank}</span><span class="ad">${esc(r.name)}</span>${streakMark(r.streak)}<b>${r.score}</b></li>`).join("")}</ol>` : `<p class="alt">Oyunda kimse yok.</p>`;
    };
    // Secondary "end the game" button and its confirmation slot, on lobby, reveal and ranking.
    const endButton = `<button type="button" class="dugme acik bitir">${ik("x")} Oyunu bitir</button>`;
    const endSlot = `<div class="bitir-kutu"></div>`;
    const progress = (v) => `Soru ${v.index + 1} / ${v.total}`;
    const tiles = (v, mark) => `<div class="cevaplar">${v.question.options.map((o, j) => {
      const right = mark && j === v.answer;
      return `<div class="cevap k${j}${mark ? (right ? " dogru" : " soldu") : ""}"><span class="harfi">${HARF[j]}</span><span>${esc(o)}</span>${right ? `<span class="durum">${ik("check")} Doğru</span>` : ""}</div>`;
    }).join("")}</div>`;

    function draw(v) {
      if (v.phase === "lobby") {
        stage.innerHTML = `<div class="kod-kart"><span class="kod-ad">Oyun kodu</span>
            <span class="kod" role="img" aria-label="${game.code.split("").join(" ")}">${game.code.slice(0, 3)}<i></i>${game.code.slice(3)}</span></div>
          <p class="katil-ipucu">Katılmak için <b>${esc(location.host)}</b> ${ik("right")} <b>Canlı Yarışma</b></p>
          <div class="kagit"><div class="katilanlar"></div>
            <div class="satir sag">${endButton}<button type="button" class="dugme sari buyuk ileri">${ik("play")} Başla</button></div>${endSlot}</div>`;
        drawPlayers();
      } else if (v.phase === "question" && v.question) {
        // Reading step: same frame with the bar held back and "Hazır ol" where the tiles go,
        // so the question does not move when the options arrive.
        const open = hasOptions(v);
        stage.innerHTML = `<div class="kagit">
          <div class="soru-ust"><span>${progress(v)}</span><span class="sag"><span class="cevapsay">${answeredText(v)}</span><span class="sn">${open ? Math.ceil((v.remainingMs || 0) / 1000) : ""}</span></span></div>
          <div class="sure${open ? "" : " bekle"}" aria-hidden="true"><i></i></div>
          <h2 class="buyuk-soru">${esc(v.question.q)}</h2>
          ${open ? tiles(v, false) : readyBlock(v)}</div>`;
        if (open) timer.run(stage);
        else readyCount.run(stage, v.showInMs);
      } else if (v.phase === "reveal" && v.question) {
        const counts = Array.isArray(v.counts) ? v.counts : [];
        const most = Math.max(1, ...counts);
        const total = counts.reduce((a, b) => a + b, 0);
        stage.innerHTML = `<div class="kagit">
          <div class="soru-ust"><span>${progress(v)}</span><span>${total} cevap</span></div>
          <h2 class="buyuk-soru">${esc(v.question.q)}</h2>
          <div class="dagilim">${v.question.options.map((_, j) => `<div class="sutun k${j}${j === v.answer ? " dogru" : ""}">
            <b>${counts[j] || 0}</b><i style="--h:${(counts[j] || 0) / most}"></i>
            <span class="harfi">${j === v.answer ? ik("check") : ""}${HARF[j]}</span></div>`).join("")}</div>
          ${tiles(v, true)}
          <div class="satir sag">${v.index >= v.total - 1 ? "" : endButton}<button type="button" class="dugme sari buyuk ileri">${v.index >= v.total - 1 ? "Kazananlar" : "Sıralama"} ${ik("right")}</button></div>${endSlot}</div>`;
      } else if (v.phase === "ranking") {
        // Players stay folded away so the projector shows the top 5; the host opens it to remove a name.
        stage.innerHTML = `<div class="kagit"><h2 class="bas">Sıralama</h2><p class="alt">${progress(v)} bitti.</p>
          <div class="ilk5-kutu">${topList(v)}</div>
          <div class="satir sag">${endButton}<button type="button" class="dugme sari buyuk ileri">Sonraki soru ${ik("right")}</button></div>${endSlot}
          <details class="oyuncular"><summary>Oyuncular</summary><div class="katilanlar"></div></details></div>`;
        drawPlayers();
      } else if (v.phase === "ended") {
        drawPodium(v, false);
      }
    }

    // Podium; `still` when coming back from the report, so the steps do not rise a second time.
    function drawPodium(v, still) {
      const top = (Array.isArray(v.top) ? v.top : []).slice(0, 3);
      const colours = ["c0", "c2", "c1"];
      const r = reportOf(v);
      stage.innerHTML = `<h1 class="canli-bas orta">Kazananlar</h1>
          ${top.length ? `<ol class="podyum${still ? " durgun" : ""}">${top.map((p, i) => `<li class="yer${i + 1}">
            <span class="ad">${esc(p.name)}</span><span class="puan">${whole(p.score)} puan</span>
            <span class="basamak ${colours[i]}">${i + 1}</span></li>`).join("")}</ol>` : `<p class="canli-alt">Bu oyuna kimse katılmadı.</p>`}
          <div class="satir orta">${r && r.players.length ? `<button type="button" class="dugme acik buyuk rapor-ac">${ik("order")} Rapor</button>` : ""}<button type="button" class="dugme sari buyuk yeni">${ik("redo")} Yeni oyun</button></div>`;
    }

    // The report is silent: the fanfare (if still sounding) stops here.
    function openReport() {
      const r = reportOf(last);
      if (!r || !last || last.phase !== "ended") return;
      reportOpen = true;
      music?.stop();
      stage.innerHTML = reportHtml(r);
      window.scrollTo(0, 0);
      stage.querySelector(".rapor-bas")?.focus({ preventScroll: true });
    }

    function reportHtml(r) {
      const stats = questionStats(r, HARF);
      const pct = (q) => (q.pct === null ? "–" : `%${q.pct}`);
      const qRow = (q) => `<li><span class="rs-no"><span aria-hidden="true">S${q.n}</span><span class="gizli">Soru ${q.n}</span></span>
          <div class="rs-metin"><p class="rs-soru">${esc(q.text)}</p>
            <p class="rs-yanlis">${q.wrong ? `En çok seçilen yanlış: <span class="rs-harf">${esc(q.wrong.letter)}</span> ${esc(q.wrong.text)}` : q.pct === null ? "Bu soruda cevap verebilen yoktu." : "Yanlış cevap seçilmedi."}</p></div>
          <div class="rs-oran"><b>${pct(q)}</b><small>doğru</small><span class="oran-cubuk" aria-hidden="true"><i style="--o:${q.pct === null ? 0 : q.share}"></i></span></div></li>`;
      // Hardest three first (lowest share; ties keep question order), then the rest in order.
      const hard = stats.length > 3
        ? stats.filter((q) => q.pct !== null).sort((a, b) => a.share - b.share || a.n - b.n).slice(0, 3)
        : [];
      const rest = stats.filter((q) => !hard.includes(q));
      const mark = (m, withText) => {
        const k = markOf(m);
        return `<span class="isaret ${k.cls}"${withText ? "" : ` title="${k.label}"`}>${ik(k.icon)}${withText ? "" : `<span class="gizli">${k.label}</span>`}</span>`;
      };
      const legend = `<ul class="isaret-anahtar">${Object.keys(MARKS).map((m) => `<li>${mark(m, true)}${MARKS[m].label}</li>`).join("")}</ul>`;
      const table = `<div class="tablo-kutu" role="region" aria-labelledby="rp-cocuk" tabindex="0"><table class="rapor-tablo">
          <thead><tr><th scope="col" class="t-sira">Sıra</th><th scope="col" class="t-ad">Ad</th>${stats.map((q) => `<th scope="col"><span aria-hidden="true">S${q.n}</span><span class="gizli">Soru ${q.n}</span></th>`).join("")}<th scope="col" class="t-sayi">Doğru</th><th scope="col" class="t-sayi">Puan</th></tr></thead>
          <tbody>${r.players.map((p) => {
            const marks = Array.isArray(p.marks) ? p.marks : [];
            return `<tr><td class="t-sira">${whole(p.rank)}</td><th scope="row" class="t-ad">${esc(p.name)}</th>${stats.map((_, i) => `<td>${mark(marks[i], false)}</td>`).join("")}<td class="t-sayi">${whole(p.correctCount)}</td><td class="t-sayi">${whole(p.score)}</td></tr>`;
          }).join("")}</tbody></table></div>`;
      return `<div class="rapor">
          <h1 class="canli-bas rapor-bas" tabindex="-1">Yarışma <span>raporu</span></h1>
          <div class="rapor-ust"><p class="rapor-not">${ik("clock")} Bu rapor oyunla birlikte 10 dakika sonra silinir; saklamak için indir.</p>
            <div class="satir"><button type="button" class="dugme sari buyuk rapor-indir">${DOWNLOAD} İndir</button><button type="button" class="dugme acik buyuk kursu-don">${ik("left")} Kürsüye dön</button></div></div>
          ${stats.length ? `<section class="kagit" aria-labelledby="rp-soru"><h2 class="bas" id="rp-soru">Sorular</h2>
            <p class="alt">${stats.length} soru · ${r.players.length} çocuk</p>
            ${hard.length ? `<h3 class="rapor-ara">${hard.length === 3 ? "En zor 3 soru" : "En zor sorular"}</h3><ul class="rapor-sorular">${hard.map(qRow).join("")}</ul><h3 class="rapor-ara">Diğer sorular</h3>` : ""}
            <ul class="rapor-sorular">${rest.map(qRow).join("")}</ul></section>` : ""}
          <section class="kagit" aria-labelledby="rp-cocuk"><h2 class="bas" id="rp-cocuk">Çocuklar</h2>
            ${stats.length ? `${legend}${table}` : `<p class="alt">Hiçbir soru sonuna kadar oynanmadı.</p>`}</section></div>`;
    }

    // The options arrived on the reading screen: swap "Hazır ol" for the tiles and start the timer.
    function openOptions(v) {
      const wait = stage.querySelector(".hazir");
      if (!wait) return;
      readyCount.stop();
      wait.outerHTML = tiles(v, false);
      stage.querySelector(".sure")?.classList.remove("bekle");
      timer.run(stage);
    }

    function drawEnd() {
      const box = stage.querySelector(".bitir-kutu");
      if (!box) return;
      box.innerHTML = askEnd ? `<div class="cikar-sor"><p>Oyun bitsin mi? Sıralama gösterilecek.</p>
        <div class="satir"><button type="button" class="dugme cikar bitir-evet">${ik("x")} Bitir</button><button type="button" class="dugme acik bitir-vazgec">Vazgeç</button></div></div>` : "";
    }

    function drawPlayers() {
      const box = stage.querySelector(".katilanlar");
      if (!box || !last) return;
      const list = players(last);
      if (ask && !list.some((p) => p.playerId === ask)) ask = null;
      const asked = list.find((p) => p.playerId === ask);
      const focusId = document.activeElement?.classList.contains("cocuk") ? document.activeElement.dataset.id : null;
      box.innerHTML = `<h2 class="bas">${list.length ? `${list.length} çocuk katıldı` : "Çocuklar bekleniyor…"}</h2>
        <p class="alt">${list.length ? "Bir adı çıkarmak için ona dokun." : "Kodu girenlerin adları burada görünecek."}</p>
        ${list.length ? `<ul class="cocuklar">${list.map((p, i) => `<li><button type="button" class="cocuk c${i % 6}${p.connected ? "" : " kopuk"}" data-id="${esc(p.playerId)}" aria-expanded="${p.playerId === ask}">${esc(p.name)}${p.connected ? "" : `<span class="gizli"> (bağlı değil)</span>`}${ik("x")}</button></li>`).join("")}</ul>`
          : `<ul class="cocuklar bos" aria-hidden="true">${"<li><span></span></li>".repeat(3)}</ul>`}
        ${asked ? `<div class="cikar-sor"><p><b>${esc(asked.name)}</b> oyundan çıkarılsın mı?</p>
          <div class="satir"><button type="button" class="dugme cikar">${ik("x")} Çıkar</button><button type="button" class="dugme acik vazgec">Vazgeç</button></div></div>` : ""}`;
      if (focusId) [...box.querySelectorAll(".cocuk")].find((b) => b.dataset.id === focusId)?.focus();
    }

    // ----- a game this browser opened is still running (its tab closed, or another tab) -----
    // The teacher cookie still names it; ending it here lifts the site lock.
    async function checkRunning() {
      let s = null;
      try {
        const r = await fetch("/canli/durum", { cache: "no-store" });
        if (r.ok) s = await r.json();
      } catch { /* offline: the setup screen stays */ }
      if (alive && !game && s && s.teacher === true) running();
    }

    function running(message = "", asking = false) {
      stop();
      music?.stop();
      const box = shell(root, `<h1 class="canli-bas">Canlı <span>Yarışma</span></h1>
        <div class="kagit canli-kur kilitli">
          ${message ? `<p class="canli-uyari" role="alert">${esc(message)}</p>` : ""}
          <h2 class="bas">Bu tarayıcıda süren bir oyun var</h2>
          <p class="alt">Bu tarayıcıdan açtığın oyun hâlâ açık. O bitene kadar kitaplar çocuklara kapalı kalır. Bitirince yeni bir oyun açabilirsin.</p>
          ${asking ? `<div class="cikar-sor"><p>Oyun bitsin mi? Sıralama gösterilecek.</p>
            <div class="satir"><button type="button" class="dugme cikar bitir-evet">${ik("x")} Bitir</button><button type="button" class="dugme acik bitir-vazgec">Vazgeç</button></div></div>`
            : `<button type="button" class="dugme sari buyuk bitir">${ik("x")} Oyunu bitir</button>`}
        </div>`);
      box.querySelector(".bitir")?.addEventListener("click", () => {
        running("", true);
        root.querySelector(".bitir-evet")?.focus();
      });
      box.querySelector(".bitir-vazgec")?.addEventListener("click", () => {
        running();
        root.querySelector(".bitir")?.focus();
      });
      box.querySelector(".bitir-evet")?.addEventListener("click", (e) => finishRunning(e.currentTarget));
    }

    async function finishRunning(button) {
      button.disabled = true;
      let status = null;
      try {
        status = (await fetch("/canli/bitir", { method: "POST" })).status;
      } catch { /* offline */ }
      if (!alive || game) return;
      // 404: the game had already ended on its own; either way the setup screen is free now.
      if (status === 204 || status === 404) return setup();
      running(status === null ? "Sunucuya ulaşılamadı. İnternet bağlantısına bakıp yeniden dene." : "Oyun bitirilemedi. Biraz sonra yeniden dene.");
    }

    const saved = store.read();
    if (saved) play(saved);
    else {
      setup();
      checkRunning();
    }
  }

  // ---------- player ----------
  const NO_GAME = "Bu kodla bir oyun yok. Kodu kontrol et.";
  const REMOVED = "Bu oyuna yeniden giremezsin";
  const OFFLINE = "Sunucuya ulaşılamadı. İnternet bağlantına bakıp yeniden dene.";
  const JOIN_ERRORS = {
    "name-taken": "Bu ad alınmış, başka bir ad yaz",
    full: "Oyun dolu",
    "bad-name": "Bu ad olmadı. Başka bir takma ad yaz.",
  };
  const LATE_NOTE = "Bir sonraki soruda sen de varsın!";

  function player(root, kk) {
    const { esc, ik, HARF } = kk;
    let alive = true;
    let conn = null;
    let reconnecting = false;
    let code = null; // game code being joined or played
    let seat = null; // { code, playerId } once joined
    let ready = false; // this socket has been joined (answers sent before that are ignored by the server)
    let pendingName = null; // nickname sent with join, until "joined" or an error
    let last = null; // latest view (before joining it has no `me`)
    let shown = null; // view drawn on the game screen
    let drawn = ""; // its HTML, so a re-sent view with nothing new does not redraw
    let sent = null; // { index, choice } sent on this socket, until the server's view confirms it
    let probing = false;
    let checking = false;
    let stage = null;
    const timer = countdown();
    const readyCount = readyCountdown();
    const num = (n) => (Number.isFinite(n) ? n : 0);

    const stop = () => {
      if (conn) conn.close();
      conn = null;
      reconnecting = false;
      timer.stop();
      readyCount.stop();
    };
    const onKey = (e) => {
      const k = (e.key || "").toLowerCase();
      if (k.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, textarea, select")) return;
      const n = "1234abcd".indexOf(k);
      if (n !== -1) answer(n % 4);
    };
    document.addEventListener("keydown", onKey);
    kk.setCleanup(() => { alive = false; stop(); document.removeEventListener("keydown", onKey); });
    document.title = "Canlı Yarışma · Kitap Kurdu";

    const TITLE = `<h1 class="canli-bas">Canlı <span>Yarışma</span></h1>`;
    const FLAG = `<p class="baglanti" role="status" hidden>Bağlantı yeniden kuruluyor…</p>`;
    const alertHtml = (m) => (m ? `<p class="canli-uyari" role="alert">${esc(m)}</p>` : "");
    const setFlag = (on) => {
      const f = root.querySelector(".baglanti");
      if (f) f.hidden = !on;
    };

    // ----- join: code, then nickname -----
    function askCode(message = "", value = "") {
      stop();
      code = null;
      seat = null;
      pendingName = null;
      last = null;
      shown = null;
      sent = null;
      stage = null;
      const box = shell(root, `${TITLE}
        <p class="canli-alt">Öğretmeninin ekranındaki kodu yaz.</p>
        <form class="kagit katil" novalidate>${alertHtml(message)}
          <label class="secim-ad" for="cg-kod">Oyun kodu</label>
          <input id="cg-kod" class="giris kod-giris" type="text" inputmode="numeric" autocomplete="off" enterkeyhint="go" value="${esc(value)}">
          <button type="submit" class="dugme sari buyuk">Devam ${ik("right")}</button>
        </form>`);
      const form = box.querySelector("form");
      const input = form.querySelector("input");
      // Digits only; a pasted "123 456" becomes "123456" and moves on by itself.
      const digits = () => input.value.replace(/\D/g, "").slice(0, 6);
      input.addEventListener("input", () => {
        const d = digits();
        if (input.value !== d) input.value = d;
        if (d.length === 6) check(d, form);
      });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const d = digits();
        if (d.length === 6) check(d, form);
        else askCode("Kod 6 rakamdan oluşur.", d);
      });
      input.focus();
      input.select();
    }

    // Ask over plain HTTP first, so a wrong code is told at once instead of as a failing socket.
    async function check(d, form) {
      if (checking) return;
      if (removedCodes.has(d)) return askCode(REMOVED);
      checking = true;
      const button = form.querySelector("button[type=submit]");
      button.disabled = true;
      const status = await probeStatus(d, { role: "player" });
      checking = false;
      if (!alive || !form.isConnected) return;
      if (status === 404) return askCode(NO_GAME, d);
      if (status === null) return askCode(OFFLINE, d);
      if (status === 401) {
        button.disabled = false;
        return expiredNotice(root, ik);
      }
      code = d;
      openSocket();
      askName();
    }

    function askName(message = "", value = "") {
      stage = null;
      const box = shell(root, `${FLAG}${TITLE}
        <p class="canli-alt">Şimdi ekranda görünecek adını seç.</p>
        <form class="kagit katil" novalidate>${alertHtml(message)}
          <p class="kod-satir"><span>Oyun kodu <b>${code.slice(0, 3)} ${code.slice(3)}</b></span>
            <button type="button" class="dugme acik degistir">Kodu değiştir</button></p>
          <label class="secim-ad" for="cg-ad">Takma ad</label>
          <input id="cg-ad" class="giris" type="text" maxlength="16" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" aria-describedby="cg-ipucu" value="${esc(value)}">
          <p class="ipucu" id="cg-ipucu">Adını değil, bir takma ad yaz.</p>
          <button type="submit" class="dugme sari buyuk">${ik("play")} Katıl</button>
        </form>`);
      setFlag(reconnecting);
      const form = box.querySelector("form");
      const input = form.querySelector("input");
      form.querySelector(".degistir").addEventListener("click", () => askCode("", code));
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (pendingName !== null) return;
        if (!input.value.trim()) return askName("Önce bir takma ad yaz.");
        pendingName = input.value;
        form.querySelector("button[type=submit]").disabled = true;
        conn?.send({ t: "join", name: pendingName }); // if the socket is not open yet, onStatus sends it
      });
      input.focus();
      input.select();
    }

    // ----- connection -----
    function openSocket() {
      stop();
      conn = connect(code, { role: "player" }, { onMessage, onStatus });
    }

    function onStatus(status, failures) {
      if (!alive) return;
      reconnecting = status === "reconnecting";
      setFlag(reconnecting);
      if (status === "open") {
        // Every new socket starts anonymous: join again, by seat or by the name being sent.
        // An answer sent on the old socket may be lost: from here the server's myChoice is the truth.
        ready = false;
        sent = null;
        if (stage && shown && shown.phase === "question") markQuestion(shown);
        if (seat) conn?.send({ t: "join", playerId: seat.playerId });
        else if (pendingName !== null) conn?.send({ t: "join", name: pendingName });
      } else if (status === "closed") {
        removed(); // close code 4001
      } else {
        // No live socket: lock the options so a tap is not silently lost while reconnecting.
        ready = false;
        if (stage && shown && shown.phase === "question") markQuestion(shown);
        if (failures >= GONE_AFTER_FAILURES) probe();
      }
    }

    function onMessage(msg) {
      if (!alive) return;
      if (msg.t === "view" && msg.view && typeof msg.view === "object") {
        last = msg.view;
        if (seat && stage && last.me) draw(last);
      } else if (msg.t === "joined" && typeof msg.playerId === "string") {
        ready = true;
        kk.kilitle?.(); // in the game: the books stay shut in this tab, even if it loaded them before
        // Rejoined after a reconnect: give the options back now, not at the next view.
        if (stage && shown && shown.phase === "question") markQuestion(shown);
        if (seat || pendingName === null) return;
        seat = { code, playerId: msg.playerId };
        pendingName = null;
        playerStore.write(seat);
        enterGame();
      } else if (msg.t === "error") {
        if (msg.error === "removed") return removed();
        if (msg.error === "no-game") return gone();
        if (seat) {
          if (ready || !JOIN_ERRORS[msg.error]) return;
          // This game does not know the saved seat: join it again with a nickname.
          seat = null;
          playerStore.clear();
          return askName();
        }
        if (pendingName === null) return;
        // Any refusal ends this join attempt and gives the form back.
        const value = pendingName;
        pendingName = null;
        askName(JOIN_ERRORS[msg.error] || "Katılamadın. Yeniden dene.", value);
      }
    }

    // 404: the game is gone; 401: login expired. Anything else means keep reconnecting.
    function probe() {
      if (probing || !code) return;
      probing = true;
      const c = code;
      probeStatus(c, { role: "player" })
        .then((status) => {
          if (!alive || code !== c || !conn) return;
          if (status === 404) gone();
          else if (status === 401) {
            stop();
            expiredNotice(root, ik);
          }
        })
        .finally(() => { probing = false; });
    }

    function gone() {
      if (shown && shown.phase === "ended") {
        // Game deleted after it ended: keep the result on screen, stop reconnecting.
        stop();
        setFlag(false);
        return;
      }
      playerStore.clear();
      askCode(NO_GAME);
    }

    function removed() {
      removedCodes.add(code ?? seat?.code);
      playerStore.clear();
      askCode(REMOVED);
    }

    // ----- game screens, drawn only from the view -----
    function enterGame() {
      const box = shell(root, `${FLAG}<div class="sahne oyuncu"><p class="canli-alt">Bağlanıyor…</p></div>`);
      setFlag(reconnecting);
      stage = box.querySelector(".sahne");
      shown = null;
      drawn = "";
      stage.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.classList.contains("cevap")) answer(+b.dataset.j);
        else if (b.classList.contains("yeni-katil")) {
          playerStore.clear();
          askCode();
        }
      });
      if (last && last.me) draw(last);
    }

    function draw(v) {
      const prev = shown;
      shown = v;
      // The answer timer runs only once the options are out; the reading step has its own count.
      if (v.phase === "question" && hasOptions(v)) timer.sync(v.remainingMs, num(v.limitMs));
      else timer.stop();
      if (v.phase !== "question") readyCount.stop();
      const same = prev && prev.phase === v.phase && prev.index === v.index;
      if (same && v.phase === "question") {
        if (hasOptions(v)) openOptions(v);
        else readyCount.run(stage, v.showInMs);
        return markQuestion(v);
      }
      const html = screen(v);
      if (same && html === drawn) return;
      drawn = html;
      stage.innerHTML = html;
      if (!same) window.scrollTo(0, 0);
      if (v.phase === "question") {
        markQuestion(v);
        if (hasOptions(v)) timer.run(stage);
        else readyCount.run(stage, v.showInMs);
      }
    }

    // The options arrived on the reading screen: swap "Hazır ol" for the buttons and start the timer.
    // The question above stays where it is.
    function openOptions(v) {
      const wait = stage.querySelector(".hazir");
      if (!wait) return;
      readyCount.stop();
      wait.outerHTML = answerButtons(v);
      stage.querySelector(".sure")?.classList.remove("bekle");
      timer.run(stage);
    }

    const progress = (v) => `Soru ${num(v.index) + 1} / ${num(v.total)}`;
    const points = (me) => `${num(me.score)} puan`;
    const answerButtons = (v) => `<div class="cevaplar">${v.question.options.map((o, j) => `<button type="button" class="cevap k${j}" data-j="${j}"><span class="harfi">${HARF[j]}</span><span>${esc(o)}</span></button>`).join("")}</div>
          <p class="not" role="status"></p>`;

    function screen(v) {
      const me = v.me;
      if (v.phase === "lobby") {
        return `<div class="kod-kart ad-kart"><span class="kod-ad">Takma adın</span><span class="ad-buyuk">${esc(me.name)}</span></div>
          <p class="katil-ipucu">Adın ekranda! Öğretmenin başlatmasını bekle.</p>`;
      }
      if (v.phase === "question" && v.question) {
        const open = hasOptions(v);
        return `<div class="kagit soru-ekran">
          <div class="sure${open ? "" : " bekle"}" aria-hidden="true"><i></i></div>
          <div class="soru-ust"><span>${progress(v)} · ${points(me)}</span><span class="sn"></span></div>
          <h2 class="buyuk-soru">${esc(v.question.q)}</h2>
          ${open ? answerButtons(v) : readyBlock(v)}</div>`;
      }
      if (v.phase === "reveal" && v.question) {
        const r = me.lastResult;
        const mine = me.myChoice;
        const head = !r ? `${ik("star")} ${LATE_NOTE}`
          : r.correct ? `${ik("check")} Doğru! +${num(r.gained)}`
          : mine === null || mine === undefined ? `${ik("clock")} Süre bitti`
          : `${ik("x")} Olmadı`;
        // From 2 correct in a row; a reset shows nothing.
        const streak = r && r.correct && num(r.streak) >= 2
          ? `<span class="seri">${FLAME}${num(r.streak)} doğru üst üste${num(r.bonus) > 0 ? ` · +${num(r.bonus)} seri` : ""}</span>`
          : "";
        return `<div class="kagit">
          <div class="soru-ust"><span>${progress(v)}</span></div>
          <div class="geri-bildirim" role="status"><span class="gb-sonuc"><strong>${head}</strong>${streak}</span><div>${points(me)} · Sıran: ${num(me.rank)}</div></div>
          <h2 class="buyuk-soru">${esc(v.question.q)}</h2>
          <div class="cevaplar">${v.question.options.map((o, j) => {
            const right = j === v.answer;
            const cls = right ? " dogru" : j === mine ? " secildi" : " soldu";
            const tag = right ? `<span class="durum">${ik("check")} Doğru${j === mine ? " · Senin" : ""}</span>`
              : j === mine ? `<span class="durum">${ik("x")} Senin</span>` : "";
            return `<div class="cevap k${j}${cls}"><span class="harfi">${HARF[j]}</span><span>${esc(o)}</span>${tag}</div>`;
          }).join("")}</div></div>`;
      }
      if (v.phase === "ranking") {
        return `<div class="kagit oyuncu-kart"><h2 class="bas">Sıralama</h2>
          <p class="alt">${progress(v)} bitti. Öğretmenin sıradaki soruyu açacak.</p>
          <div class="karne"><div><small>Sıran</small><b>${num(me.rank)}</b></div><div><small>Puanın</small><b>${num(me.score)}</b></div></div></div>`;
      }
      if (v.phase === "ended") {
        const rank = num(me.rank);
        return `<div class="kod-kart ad-kart"><span class="kod-ad">Yarışma bitti</span><h1 class="ad-buyuk">${rank}. oldun</h1></div>
          <p class="katil-ipucu">${rank <= 3 ? "Kürsüdesin! Harika yarıştın." : "Çok güzel yarıştın. Okumaya devam!"}</p>
          <div class="kagit oyuncu-kart">
            <div class="karne"><div><small>Doğru</small><b>${num(me.correctCount)} / ${num(v.total)}</b></div><div><small>Puan</small><b>${num(me.score)}</b></div></div>
            <div class="satir"><button type="button" class="dugme sari buyuk yeni-katil">${ik("play")} Yeni oyuna katıl</button>
              <a class="dugme acik buyuk" href="#/">${ik("left")} Kitaplara dön</a></div></div>`;
      }
      return "";
    }

    // Answer state on the question screen: own choice marked, the rest faded.
    // The server says whether this player may still answer; a late joiner waits for the next question.
    function markQuestion(v) {
      if (!hasOptions(v)) return; // reading step: no buttons yet, nothing to mark
      const mine = v.me.myChoice ?? (sent && sent.index === v.index ? sent.choice : null);
      const open = mine === null && v.me.canAnswer === true;
      const late = mine === null && !open && num(v.remainingMs) > 0;
      stage.querySelectorAll(".cevap").forEach((b, j) => {
        b.disabled = !open || !ready;
        b.classList.toggle("benim", j === mine);
        b.classList.toggle("soldu", late || (mine !== null && j !== mine));
        const tag = b.querySelector(".durum");
        if (j === mine && !tag) b.insertAdjacentHTML("beforeend", `<span class="durum">Senin</span>`);
        else if (j !== mine && tag) tag.remove();
      });
      const note = stage.querySelector(".not");
      const text = late ? LATE_NOTE : mine !== null ? "Cevabın alındı" : "";
      if (note && note.textContent !== text) note.textContent = text;
    }

    function answer(j) {
      const v = shown;
      if (!v || v.phase !== "question" || !hasOptions(v) || !v.me || !stage) return;
      if (!ready || v.me.canAnswer !== true || j >= v.question.options.length) return;
      if (sent && sent.index === v.index) return;
      if (timer.remaining() <= 0) return;
      if (!conn || !conn.send({ t: "answer", index: v.index, choice: j })) return;
      sent = { index: v.index, choice: j };
      markQuestion(v);
    }

    const saved = playerStore.read();
    if (saved) {
      // Rejoin after a reload or a sleeping tablet: same seat, same name and points.
      code = saved.code;
      seat = { code: saved.code, playerId: saved.playerId };
      enterGame();
      openSocket();
      probe();
    } else {
      askCode();
    }
  }

  window.CANLI = { host, player };
})();
