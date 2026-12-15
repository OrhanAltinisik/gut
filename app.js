(() => {
  // While a live game runs the server sends empty data files and this flag (teacher excepted).
  const KILIT = window.KK_KILIT === true;
  // A page with the full data is locked in memory too: when its child joins a live game,
  // or (after a reload) when the server says a game started. See kilitSor below.
  let kilit = KILIT;
  const D = window.DATA || { groups: [], books: {} };
  const G = window.GLOSSARY || {};
  const O = window.GAMES || {};
  const ART = window.ART || {};
  const app = document.getElementById("app");
  const kok = document.documentElement;

  // ---------- yardımcılar ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const kucuk = (s) => String(s).toLocaleLowerCase("tr");
  const buyukH = (s) => String(s).toLocaleUpperCase("tr");
  const norm = (s) => kucuk(s).trim();
  const karistir = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ik = (ad) => `<svg class="i" aria-hidden="true"><use href="#i-${ad}"/></svg>`;
  const HARF = "ABCD";
  const grubu = (id) => D.groups.find((g) => g.books.includes(id));
  const depo = {
    al(k, v) { try { const x = localStorage.getItem(k); return x === null ? v : JSON.parse(x); } catch { return v; } },
    yaz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* kayıt yok */ } },
  };
  let temizle = null;

  // ---------- ses ----------
  const sesVar = false; // Sesli okuma kullanıcı isteğiyle kapatıldı (cihaz sesleri kötüydü).
  function seslendir(metin, bitince) {
    if (!sesVar) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(metin);
    u.lang = "tr-TR"; u.rate = 0.9;
    const v = speechSynthesis.getVoices().find((x) => (x.lang || "").toLowerCase().startsWith("tr"));
    if (v) u.voice = v;
    if (bitince) u.onend = bitince;
    speechSynthesis.speak(u);
  }
  const sustur = () => { if (sesVar) speechSynthesis.cancel(); };

  // ---------- çıkartmalar ----------
  const OYUNLAR = [
    { k: "kart", ad: "Kelime Kartları", ne: "Çevir, oku, Norveççesini gör.", ikon: "cards" },
    { k: "hafiza", ad: "Hafıza", ne: "Türkçe kelimeyi Norveççesiyle eşle.", ikon: "grid" },
    { k: "sira", ad: "Hikâyeyi Sırala", ne: "Olayları baştan sona diz.", ikon: "order" },
    { k: "kim", ad: "Kim Söyledi?", ne: "Sözü doğru kişiye ver.", ikon: "quote" },
    { k: "harf", ad: "Harfleri Diz", ne: "Karışık harflerden kelimeyi kur.", ikon: "letters" },
    { k: "dinle", ad: "Dinle, Bul", ne: "Duyduğun kelimeye dokun.", ikon: "ear", ses: true },
  ];
  const oyunlarOf = (id) => OYUNLAR.filter((o) => (!o.ses || sesVar) && (o.k !== "kim" || O[id]?.kim) && (o.k !== "sira" || O[id]?.sira))
    .map((o) => (o.k === "kim" && O[id].kim.baslik !== "Kim söyledi?" ? { ...o, ad: O[id].kim.baslik.replace("yaptı", "Yaptı"), ne: "Olayı yapan kişiyi bul." } : o));

  function yuvalar(id) {
    const b = D.books[id];
    const y = [{ k: "oku", ad: "Kitabı okudun" }];
    oyunlarOf(id).forEach((o) => y.push({ k: "o-" + o.k, ad: o.ad }));
    b.exercises.forEach((ex, i) => y.push({ k: "e-" + i, ad: ex.title }));
    y.push({ k: "deneme", ad: "Deneme yarışması" });
    const kel = G[id] || [];
    const adim = Math.max(1, Math.floor(kel.length / y.length));
    y.forEach((s, i) => { s.yazi = kel.length ? kel[(i * adim) % kel.length].w : b.title; s.renk = i % 6; s.no = i + 1; s.kitap = id; });
    return y;
  }
  const kazanilan = (id) => depo.al("kk.cikartma." + id, []);
  const cikartmaHtml = (s) => {
    const resimler = ART[s.kitap]?.cikartmalar;
    if (resimler?.length) return `<span class="cikartma resimli c${s.renk}" title="${esc(s.ad)}">${resimler[(s.no - 1) % resimler.length]}</span>`;
    const enUzun = Math.max(...s.yazi.split(" ").map((w) => w.length));
    return `<span class="cikartma c${s.renk}" title="${esc(s.ad)}"><span style="font-size:${Math.min(1, 6 / enUzun).toFixed(2)}em">${esc(buyukH(s.yazi))}</span></span>`;
  };
  const yuvaHtml = (s) => `<span class="yuva" title="${esc(s.ad)}">${s.no}</span>`;
  const slotHtml = (s, alinan) => alinan.includes(s.k) ? cikartmaHtml(s) : yuvaHtml(s);

  function kazan(id, k) {
    const alinan = kazanilan(id);
    if (alinan.includes(k)) return;
    alinan.push(k);
    depo.yaz("kk.cikartma." + id, alinan);
    const s = yuvalar(id).find((x) => x.k === k);
    if (!s) return;
    const d = document.createElement("div");
    d.className = "kazanc";
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-label", "Yeni çıkartma");
    d.innerHTML = `<div class="kutu">${cikartmaHtml(s)}<h2>Yeni çıkartma!</h2><p>${esc(s.ad)} · ${alinan.length} / ${yuvalar(id).length}</p><button type="button" class="dugme sari buyuk">Albüme yapıştır</button></div>`;
    document.body.appendChild(d);
    const kapat = () => { d.remove(); seritYenile(id); };
    d.querySelector("button").addEventListener("click", kapat);
    d.querySelector("button").focus();
    d.addEventListener("keydown", (e) => { if (e.key === "Escape") kapat(); });
  }
  function seritYenile(id) {
    const serit = document.querySelector(".serit-cikartma");
    if (!serit) return;
    const alinan = kazanilan(id), y = yuvalar(id);
    serit.innerHTML = y.map((s) => slotHtml(s, alinan)).join("");
    const sayac = document.querySelector(".album-bas .sayac");
    if (sayac) sayac.innerHTML = `${ik("star")} ${alinan.filter((k) => y.some((s) => s.k === k)).length} / ${y.length} çıkartma`;
  }

  // ---------- okuma ayarları ----------
  const AYAR = {
    kagit: { v: ["beyaz", "saman", "gece", "kontrast"], d: "beyaz" },
    boyut: { v: ["1", "2", "3", "4", "5", "6", "7"], d: "3" },
    aralik: { v: ["sik", "normal", "ferah"], d: "normal" },
    genislik: { v: ["dar", "normal", "genis"], d: "normal" },
  };
  const ayarlar = depo.al("ky.ayar", {});
  const ayarOku = (ad) => (AYAR[ad].v.includes(ayarlar[ad]) ? ayarlar[ad] : AYAR[ad].d);
  function ayarYaz(ad, deger) {
    if (!AYAR[ad].v.includes(deger)) return;
    if (deger === AYAR[ad].d) { delete ayarlar[ad]; delete kok.dataset[ad]; } else { ayarlar[ad] = deger; kok.dataset[ad] = deger; }
    depo.yaz("ky.ayar", ayarlar);
  }
  function ayarPaneli() {
    const ucDurum = (ad, et) => `<div class="bolmeli">${AYAR[ad].v.map((d, i) => `<label><input type="radio" name="${ad}" value="${d}" ${ayarOku(ad) === d ? "checked" : ""}>${et[i]}</label>`).join("")}</div>`;
    return `<div class="ayar-panel" id="ayar-panel" role="dialog" aria-label="Okuma ayarları" hidden>
      <fieldset><legend>Kâğıt</legend><div class="kagitlar">
        ${[["beyaz", "Beyaz"], ["saman", "Saman"], ["gece", "Gece"], ["kontrast", "Kontrast"]].map(([d, ad]) => `<label><input type="radio" name="kagit" value="${d}" ${ayarOku("kagit") === d ? "checked" : ""}><span class="ornek o-${d}" aria-hidden="true">Aa</span>${ad}</label>`).join("")}
      </div></fieldset>
      <fieldset><legend>Yazı boyu</legend><div class="boyut-satir">
        <button type="button" data-adim="-1" aria-label="Yazıyı küçült">A−</button>
        <input type="range" name="boyut" min="1" max="7" step="1" value="${ayarOku("boyut")}" aria-label="Yazı boyu">
        <button type="button" data-adim="1" aria-label="Yazıyı büyüt">A+</button>
      </div></fieldset>
      <fieldset><legend>Satır aralığı</legend>${ucDurum("aralik", ["Sık", "Normal", "Ferah"])}</fieldset>
      <fieldset><legend>Sayfa genişliği</legend>${ucDurum("genislik", ["Dar", "Normal", "Geniş"])}</fieldset>
    </div>`;
  }
  function ustKur() {
    const s = document.createElement("header");
    s.className = "ust";
    s.innerHTML = `<a href="#/" class="logo"><svg viewBox="0 0 120 100" aria-hidden="true"><use href="#kurt"/></svg>Kitap Kurdu</a><span class="bos"></span>
      <button type="button" class="yuvarlak ayar-ac" aria-expanded="false" aria-controls="ayar-panel" aria-label="Okuma ayarları">${ik("type")}</button>
      <a href="cikis.html" class="yuvarlak" aria-label="Çıkış">${ik("door")}</a>`;
    document.body.insertBefore(s, app);
    s.insertAdjacentHTML("afterend", ayarPaneli());
    const panel = document.getElementById("ayar-panel");
    const ac = s.querySelector(".ayar-ac");
    const kapat = () => { panel.hidden = true; ac.setAttribute("aria-expanded", "false"); };
    ac.addEventListener("click", (e) => { e.stopPropagation(); panel.hidden = !panel.hidden; ac.setAttribute("aria-expanded", String(!panel.hidden)); if (!panel.hidden) panel.querySelector("input:checked")?.focus(); });
    document.addEventListener("click", (e) => { if (!panel.hidden && !panel.contains(e.target)) kapat(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { kapat(); ac.focus(); } });
    panel.addEventListener("change", (e) => { if (e.target.name) ayarYaz(e.target.name, e.target.value); });
    panel.addEventListener("input", (e) => { if (e.target.type === "range") ayarYaz("boyut", e.target.value); });
    panel.querySelectorAll("[data-adim]").forEach((b) => b.addEventListener("click", () => {
      const r = panel.querySelector('input[name="boyut"]');
      r.value = String(Math.min(7, Math.max(1, +r.value + +b.dataset.adim)));
      ayarYaz("boyut", r.value);
    }));
  }

  // ---------- yönlendirme ----------
  function yonlendir() {
    if (location.hash === "#ana") { document.getElementById("ana")?.focus(); return; }
    if (temizle) { temizle(); temizle = null; }
    sustur(); sozlukKapat();
    document.querySelector(".kazanc")?.remove();
    const [a, b, c, d] = yol();
    window.scrollTo(0, 0);
    if (a === "canli" && window.CANLI) return window.CANLI.player(app, window.KK);
    if (a === "canli-yonet" && window.CANLI) return window.CANLI.host(app, window.KK); // like #/cevap: never linked
    if (kilit) return kilitSayfasi();
    if (a === "k" && D.books[b]) return kitapSayfasi(b, c || "oku", d);
    if (a === "cevap") return cevapAnahtari();
    return anaSayfa();
  }
  addEventListener("hashchange", () => { yonlendir(); kilitSor(); });

  // ---------- sayfa açıkken başlayan yarışma ----------
  // This page loaded the full data before any game began, so the server lock cannot reach it.
  // On navigation, on coming back to the tab and every 30 s, ask whether a game now locks the
  // site; if so, reload: the reload gets the empty data files and the lock screen.
  // Never on the live-game screens, never while the tab is hidden, one request at a time.
  function yol() { return location.hash.replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean); }
  const canliEkran = () => ["canli", "canli-yonet"].includes(yol()[0]);
  let soruyor = false;
  async function kilitSor() {
    if (KILIT || soruyor || document.hidden || canliEkran()) return;
    soruyor = true;
    try {
      const r = await fetch("/canli/durum", { cache: "no-store" });
      if (!r.ok) return; // e.g. login expired: nothing to decide here
      const s = await r.json();
      if (canliEkran()) return;
      if (s.locked === true && s.teacher !== true) return location.reload();
      if (kilit && (s.locked === false || s.teacher === true)) { kilit = false; yonlendir(); } // the game is over
    } catch { /* offline or unreadable: ask again later */ } finally { soruyor = false; }
  }
  if (!KILIT) {
    setInterval(kilitSor, 30000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) kilitSor(); });
  }

  // ---------- canlı yarışma sürerken: kilit ekranı ----------
  function kilitSayfasi() {
    document.title = "Canlı yarışma var · Kitap Kurdu";
    app.innerHTML = `<main class="kapak kilit" id="ana" tabindex="-1">
      <div class="kapak-bas"><svg class="kurt" viewBox="0 0 120 100" aria-hidden="true"><use href="#kurt"/></svg>
        <div><h1>Şu an canlı <span>yarışma var</span></h1></div></div>
      <div class="kagit kilit-kart">
        <p class="kilit-metin">Kitaplar ve alıştırmalar yarışma bitince yeniden açılacak.</p>
        <a class="dugme sari buyuk" href="#/canli">${ik("play")} Yarışmaya katıl</a>
        <button type="button" class="kilit-yenile">${ik("redo")} Yenile</button>
      </div>
    </main>`;
    app.querySelector(".kilit-yenile").addEventListener("click", () => location.reload());
  }

  // ---------- ana sayfa ----------
  function anaSayfa() {
    document.title = "Kitap Kurdu";
    app.innerHTML = `<main class="kapak" id="ana" tabindex="-1">
      <div class="kapak-bas"><svg class="kurt" viewBox="0 0 120 100" aria-hidden="true"><use href="#kurt"/></svg>
        <div><h1>Kitap <span>Kurdu</span></h1><p>Oku, oyna, çıkartmaları topla.</p></div></div>
      <a class="canli-giris" href="#/canli">${ik("play")}<span><b>Canlı Yarışma</b><small>Öğretmenin kodu verince buradan katıl.</small></span>${ik("right")}</a>
      ${D.groups.map((g) => `<section class="raf" aria-labelledby="r-${g.id}"><h2 id="r-${g.id}">${esc(g.title)}</h2>
        <div class="albumler">${g.books.map((id) => {
          const y = yuvalar(id), al = kazanilan(id);
          const n = al.filter((k) => y.some((s) => s.k === k)).length;
          return `<a class="album-kart" data-kitap="${id}" href="#/k/${id}/oku">
            ${ART[id]?.kapak ? `<div class="kart-resim" aria-hidden="true">${ART[id].kapak}</div>` : ""}
            <h3>${esc(D.books[id].title)}</h3>
            <span class="sayac">${ik("star")} ${n} / ${y.length} çıkartma</span>
            <div class="mini" aria-hidden="true">${y.slice(0, 14).map((s) => slotHtml(s, al)).join("")}</div>
            <span class="ac">Albümü aç ${ik("right")}</span></a>`;
        }).join("")}</div></section>`).join("")}
    </main>`;
  }

  // ---------- kitap kabuğu ----------
  const BOLUMLER = [
    ["oku", "book", "Oku", "Oku"], ["oyun", "play", "Oyunlar", "Oyun"], ["sozluk", "words", "Sözlük", "Sözlük"],
    ["kitap", "pencil", "Kitabın Soruları", "Sorular"], ["ek", "plus", "Ek Etkinlik", "Ek"], ["deneme", "clock", "Deneme", "Deneme"],
  ];
  const kitapEtk = (b, src) => b.exercises.map((ex, i) => ({ ex, i })).filter((x) => x.ex.src === src);

  function kabuk(id, bolum, ic) {
    const b = D.books[id];
    const g = grubu(id);
    const y = yuvalar(id), al = kazanilan(id);
    const n = al.filter((k) => y.some((s) => s.k === k)).length;
    const sekmeler = BOLUMLER.filter(([k]) => k !== "kitap" || kitapEtk(b, "kitap").length);
    document.title = `${b.title} · Kitap Kurdu`;
    app.innerHTML = `<main class="sayfa" data-kitap="${id}" id="ana" tabindex="-1"><div class="sayfa-ic">
      <a class="geri" href="#/">${ik("left")} ${esc(g.title)}</a>
      <div class="album-bas${ART[id]?.kapak ? " resimli" : ""}"><div><h1>${esc(b.title)}</h1><span class="sayac">${ik("star")} ${n} / ${y.length} çıkartma</span></div>${ART[id]?.kapak ? `<div class="bas-resim">${ART[id].kapak}</div>` : ""}</div>
      <div class="serit-cikartma" aria-label="Çıkartma albümü">${y.map((s) => slotHtml(s, al)).join("")}</div>
      <nav class="sekmeler" aria-label="Bölümler">${sekmeler.map(([k, i, t, kisa]) => `<a href="#/k/${id}/${k}" ${k === bolum ? 'aria-current="page"' : ""} aria-label="${t}">${ik(i)}<span class="uzun">${t}</span><span class="kisa" aria-hidden="true">${kisa}</span></a>`).join("")}</nav>
      <div class="kagit">${ic}</div>
    </div></main>`;
    return app.querySelector(".kagit");
  }

  function kitapSayfasi(id, bolum, alt) {
    if (bolum === "sozluk") return sozlukSayfasi(id);
    if (bolum === "oyun") return alt ? oyunAc(id, alt) : oyunListesi(id);
    if (bolum === "kitap" || bolum === "ek") return etkinlikSayfasi(id, bolum);
    if (bolum === "deneme") return denemeKurulum(id);
    return okumaSayfasi(id);
  }

  // ---------- okuma ----------
  function isaretle(paragraflar, sozluk) {
    const isr = paragraflar.map(() => []);
    sozluk.forEach((m, mi) => {
      for (let pi = 0; pi < paragraflar.length; pi++) {
        const alt = kucuk(paragraflar[pi]);
        let bulundu = false;
        for (const f of m.f) {
          const ar = kucuk(f);
          let i = alt.indexOf(ar);
          while (i !== -1) {
            const once = i === 0 ? " " : alt[i - 1];
            const cak = isr[pi].some(([s, e]) => i < e && i + ar.length > s);
            if (!/\p{L}/u.test(once) && !cak) { isr[pi].push([i, i + ar.length, mi]); bulundu = true; break; }
            i = alt.indexOf(ar, i + 1);
          }
          if (bulundu) break;
        }
        if (bulundu) break;
      }
    });
    return paragraflar.map((p, pi) => {
      let html = "", son = 0;
      for (const [s, e, mi] of isr[pi].sort((x, y) => x[0] - y[0])) {
        html += esc(p.slice(son, s)) + `<button type="button" class="terim" data-m="${mi}" aria-expanded="false">${esc(p.slice(s, e))}</button>`;
        son = e;
      }
      return html + esc(p.slice(son));
    });
  }

  function okumaSayfasi(id) {
    const b = D.books[id];
    const sozluk = G[id] || [];
    const yerA = "ky.yer." + id;
    const kayitli = depo.al(yerA, 0);
    const kagit = kabuk(id, "oku", `
      <div class="satir" style="margin-bottom:24px">${sesVar ? `<button type="button" class="dugme sesli">${ik("speaker")}<span>Sesli oku</span></button>` : ""}</div>
      ${kayitli > 0 ? `<div class="devam">${ik("flag")}<span>Kaldığın yer işaretli.</span><button type="button" class="dugme acik git">Oraya git</button></div>` : ""}
      <div class="metin">${isaretle(b.paragraphs, sozluk).map((h, i) => `<p data-i="${i}" class="${/^[–-]|[,:]$/.test(b.paragraphs[i]) ? "konusma" : ""}${i === kayitli && kayitli > 0 ? " kaldigin" : ""}">${h}</p>`).join("")}</div>
      <div class="satir" style="margin-top:30px"><button type="button" class="dugme sari buyuk bitti">${ik("star")} Okudum!</button><a class="dugme buyuk" href="#/k/${id}/oyun">${ik("play")} Oyunlara geç</a></div>`);
    const ps = [...kagit.querySelectorAll(".metin p")];
    kagit.querySelector(".git")?.addEventListener("click", () => ps[kayitli]?.scrollIntoView({ behavior: "smooth", block: "center" }));
    kagit.querySelector(".bitti").addEventListener("click", () => kazan(id, "oku"));

    let bekle = false;
    const yerBul = () => {
      bekle = false;
      let i = ps.findIndex((p) => p.getBoundingClientRect().bottom > innerHeight * 0.33);
      if (i < 0) i = ps.length - 1;
      if (window.scrollY < 40) i = 0;
      ps.forEach((p, j) => p.classList.toggle("kaldigin", i > 0 && j === i));
      depo.yaz(yerA, i);
    };
    const kaydir = () => { if (!bekle) { bekle = true; requestAnimationFrame(yerBul); } };
    addEventListener("scroll", kaydir, { passive: true });

    let okuyor = false;
    const sb = kagit.querySelector(".sesli");
    const sy = (on) => { if (sb) sb.innerHTML = on ? `${ik("stop")}<span>Durdur</span>` : `${ik("speaker")}<span>Sesli oku</span>`; };
    function oku(i) {
      ps.forEach((p) => p.classList.remove("okunuyor"));
      if (!okuyor || i >= ps.length) { okuyor = false; sy(false); return; }
      ps[i].classList.add("okunuyor");
      ps[i].scrollIntoView({ behavior: "smooth", block: "center" });
      seslendir(ps[i].textContent, () => oku(i + 1));
    }
    sb?.addEventListener("click", () => { okuyor = !okuyor; sy(okuyor); if (okuyor) oku(Math.max(0, depo.al(yerA, 0))); else { sustur(); ps.forEach((p) => p.classList.remove("okunuyor")); } });
    kagit.querySelector(".metin").addEventListener("click", (e) => { const t = e.target.closest("button.terim"); if (t) { e.stopPropagation(); sozlukAc(t, sozluk[+t.dataset.m]); } });
    temizle = () => { okuyor = false; sustur(); removeEventListener("scroll", kaydir); };
  }

  const norskHtml = (m) => m.no ? `<span class="norsk" lang="nb"><span class="bayrak">Norsk</span>${esc(m.no)}${m.lx ? `<span class="kaynak">· Lexin</span>` : ""}</span>` : "";

  let acikKutu = null;
  function sozlukKapat(odak) {
    if (!acikKutu) return;
    acikKutu.kutu.remove(); acikKutu.dugme.setAttribute("aria-expanded", "false");
    if (odak) acikKutu.dugme.focus();
    acikKutu = null;
  }
  function sozlukAc(dugme, m) {
    const ayni = acikKutu && acikKutu.dugme === dugme;
    sozlukKapat();
    if (ayni || !m) return;
    const kutu = document.createElement("div");
    kutu.className = "sozluk-kutu";
    kutu.setAttribute("role", "dialog");
    kutu.setAttribute("aria-label", `Sözlük: ${m.w}`);
    kutu.innerHTML = `<div class="sk-bas"><span>Sözlük</span><div>${sesVar ? `<button type="button" class="sk-dinle" aria-label="Dinle">${ik("speaker")}</button>` : ""}<button type="button" class="sk-kapat" aria-label="Kapat">${ik("x")}</button></div></div>
      <strong>${esc(m.w)}</strong><p>${esc(m.m)}</p>${norskHtml(m)}`;
    document.body.appendChild(kutu);
    const r = dugme.getBoundingClientRect();
    kutu.style.left = Math.max(12, Math.min(r.left + scrollX, scrollX + innerWidth - kutu.offsetWidth - 12)) + "px";
    kutu.style.top = r.bottom + scrollY + 10 + "px";
    dugme.setAttribute("aria-expanded", "true");
    acikKutu = { kutu, dugme };
    kutu.querySelector(".sk-kapat").addEventListener("click", () => sozlukKapat(true));
    kutu.querySelector(".sk-dinle")?.addEventListener("click", () => seslendir(m.w));
    kutu.querySelector(".sk-kapat").focus();
  }
  document.addEventListener("click", (e) => { if (acikKutu && !acikKutu.kutu.contains(e.target)) sozlukKapat(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") sozlukKapat(true); });

  // ---------- sözlük ----------
  function sozlukSayfasi(id) {
    const liste = (G[id] || []).slice().sort((a, b) => a.w.localeCompare(b.w, "tr"));
    const kagit = kabuk(id, "sozluk", `<h2 class="bas">Sözlük</h2><p class="alt">${liste.length} kelime</p>
      <ul class="sozlukce">${liste.map((m, i) => `<li><b>${esc(m.w)}</b>${sesVar ? `<button type="button" class="dinle" data-i="${i}" aria-label="${esc(m.w)}: dinle">${ik("speaker")}</button>` : ""}<span class="anlam">${esc(m.m)}</span>${norskHtml(m)}</li>`).join("")}</ul>`);
    kagit.querySelector(".sozlukce").addEventListener("click", (e) => { const d = e.target.closest(".dinle"); if (d) seslendir(liste[+d.dataset.i].w); });
  }

  // ---------- oyunlar ----------
  function oyunListesi(id) {
    const al = kazanilan(id), y = yuvalar(id);
    kabuk(id, "oyun", `<h2 class="bas">Oyunlar</h2><p class="alt">Her oyun bir çıkartma.</p>
      <div class="oyunlar">${oyunlarOf(id).map((o, i) => {
        const s = y.find((x) => x.k === "o-" + o.k);
        return `<a class="oyun-kart c${(i + 1) % 6}" href="#/k/${id}/oyun/${o.k}">${ik(o.ikon)}<span class="rozet">${slotHtml(s, al)}</span><span class="ad">${o.ad}</span><span class="ne">${o.ne}</span></a>`;
      }).join("")}</div>`);
  }
  function oyunAc(id, k) {
    const o = oyunlarOf(id).find((x) => x.k === k);
    if (!o) return oyunListesi(id);
    const kagit = kabuk(id, "oyun", `<div class="oyun-ust"><h2 class="bas">${o.ad}</h2><a class="dugme acik" href="#/k/${id}/oyun">${ik("left")} Oyunlar</a></div><div class="oyun"></div>`);
    const kap = kagit.querySelector(".oyun");
    ({ kart: oyunKart, hafiza: oyunHafiza, sira: oyunSira, kim: oyunKim, harf: oyunHarf, dinle: oyunDinle })[k](id, kap);
  }
  const bitisHtml = (metin) => `<div class="geri-bildirim"><strong>${ik("star")} ${metin}</strong><button type="button" class="dugme yeniden">${ik("redo")} Yeniden oyna</button></div>`;
  const yenidenBagla = (kap, f) => kap.querySelector(".yeniden")?.addEventListener("click", f);

  function oyunKart(id, kap) {
    const liste = karistir(G[id] || []);
    let i = 0;
    const ciz = () => {
      const m = liste[i];
      kap.innerHTML = `<p class="ilerleme" style="text-align:center">${i + 1} / ${liste.length}</p>
        <div class="kart-sahne"><button type="button" class="flip" aria-label="Kartı çevir">
          <span class="yuz on"><b>${esc(m.w)}</b><small>Çevirmek için dokun</small></span>
          <span class="yuz arka"><p>${esc(m.m)}</p>${norskHtml(m)}</span></button></div>
        <div class="satir" style="justify-content:center">
          <button type="button" class="dugme acik onceki" ${i === 0 ? "disabled" : ""}>${ik("left")} Önceki</button>
          ${sesVar ? `<button type="button" class="dugme acik ses" aria-label="Dinle">${ik("speaker")}</button>` : ""}
          <button type="button" class="dugme sonraki">${i + 1 < liste.length ? "Sonraki" : "Bitir"} ${ik("right")}</button></div>`;
      const f = kap.querySelector(".flip");
      f.addEventListener("click", () => f.classList.toggle("dondu"));
      kap.querySelector(".onceki").addEventListener("click", () => { i--; ciz(); });
      kap.querySelector(".ses")?.addEventListener("click", () => seslendir(m.w));
      kap.querySelector(".sonraki").addEventListener("click", () => {
        if (i + 1 < liste.length) { i++; ciz(); return; }
        kap.innerHTML = bitisHtml(`${liste.length} kartın hepsini gördün!`);
        yenidenBagla(kap, () => { i = 0; ciz(); });
        kazan(id, "o-kart");
      });
    };
    ciz();
  }

  function oyunHafiza(id, kap) {
    const basla = () => {
      const secim = karistir((G[id] || []).filter((m) => m.no)).slice(0, 6);
      const taslar = karistir(secim.flatMap((m, i) => [{ p: i, t: m.w, no: false }, { p: i, t: m.no.split(/[,;]/)[0].replace(/\s*\(.*\)/, "").trim(), no: true }]));
      let acik = [], bulunan = 0, deneme = 0, kilit = false;
      kap.innerHTML = `<p class="alt">Türkçe kelimeyi Norveççesiyle eşleştir. <span class="ilerleme">0 / ${secim.length}</span></p>
        <div class="hafiza">${taslar.map((t, i) => `<button type="button" class="tas" data-i="${i}" aria-label="Kapalı kart"><span class="ic"><span class="y kapali"><svg viewBox="0 0 120 100" aria-hidden="true"><use href="#kurt"/></svg></span><span class="y yuzu${t.no ? " no" : ""}" lang="${t.no ? "nb" : "tr"}">${esc(t.t)}${t.no ? "<small>NORSK</small>" : ""}</span></span></button>`).join("")}</div><div class="son"></div>`;
      const ilr = kap.querySelector(".ilerleme");
      kap.querySelector(".hafiza").addEventListener("click", (e) => {
        const b = e.target.closest(".tas");
        if (!b || kilit || b.classList.contains("acik") || b.classList.contains("bitti")) return;
        b.classList.add("acik"); b.setAttribute("aria-label", taslar[+b.dataset.i].t);
        acik.push(b);
        if (acik.length < 2) return;
        deneme++;
        const [x, y] = acik.map((n) => taslar[+n.dataset.i]);
        if (x.p === y.p && x.no !== y.no) {
          acik.forEach((n) => { n.classList.remove("acik"); n.classList.add("bitti"); });
          acik = []; bulunan++; ilr.textContent = `${bulunan} / ${secim.length}`;
          if (bulunan === secim.length) {
            kap.querySelector(".son").innerHTML = bitisHtml(`${deneme} denemede bitirdin!`);
            yenidenBagla(kap, basla);
            kazan(id, "o-hafiza");
          }
        } else {
          kilit = true;
          setTimeout(() => { acik.forEach((n) => { n.classList.remove("acik"); n.setAttribute("aria-label", "Kapalı kart"); }); acik = []; kilit = false; }, 900);
        }
      });
    };
    basla();
  }

  function oyunSira(id, kap) {
    const olaylar = O[id].sira;
    let kalan, sira, hata;
    const ciz = () => {
      kap.innerHTML = `<p class="alt">Hikâyede önce ne oldu? Sırayla dokun.</p>
        <div class="siralama">${olaylar.slice(0, sira).map((t, i) => `<div class="olay yerlesti"><span class="no">${i + 1}</span>${esc(t)}</div>`).join("")}
        ${kalan.map((x) => `<button type="button" class="olay" data-i="${x.i}"><span class="no">?</span>${esc(x.t)}</button>`).join("")}</div><div class="son"></div>`;
      if (!kalan.length) {
        kap.querySelector(".son").innerHTML = bitisHtml(hata ? `Tamam! ${hata} kez şaşırdın.` : "Hiç şaşırmadan dizdin!");
        yenidenBagla(kap, basla);
        kazan(id, "o-sira");
      }
    };
    const basla = () => { kalan = karistir(olaylar.map((t, i) => ({ t, i }))); sira = 0; hata = 0; ciz(); };
    kap.addEventListener("click", (e) => {
      const b = e.target.closest("button.olay");
      if (!b) return;
      if (+b.dataset.i === sira) { kalan.splice(kalan.findIndex((x) => x.i === sira), 1); sira++; ciz(); }
      else { hata++; b.classList.remove("salla"); void b.offsetWidth; b.classList.add("salla"); }
    });
    basla();
  }

  function oyunKim(id, kap) {
    const veri = O[id].kim;
    const basla = () => {
      const sorular = karistir(veri.sozler);
      let i = 0, dogru = 0;
      const ciz = () => {
        if (i >= sorular.length) {
          const iyi = dogru / sorular.length >= 0.6;
          kap.innerHTML = bitisHtml(`${sorular.length} sorudan ${dogru} doğru${iyi ? "!" : ". Bir daha dene!"}`);
          yenidenBagla(kap, basla);
          if (iyi) kazan(id, "o-kim");
          return;
        }
        const [soz, kim] = sorular[i];
        kap.innerHTML = `<p class="ilerleme">${veri.baslik} · ${i + 1} / ${sorular.length}</p><blockquote class="alinti">${esc(soz)}</blockquote>
          <div class="secenekler">${veri.kisiler.map((k) => `<button type="button" class="secenek">${esc(k)}</button>`).join("")}</div><div class="son"></div>`;
        kap.querySelectorAll(".secenek").forEach((b) => b.addEventListener("click", () => {
          const ok = b.textContent === kim;
          if (ok) dogru++;
          kap.querySelectorAll(".secenek").forEach((x) => { x.disabled = true; if (x.textContent === kim) x.classList.add("dogru"); });
          if (!ok) b.classList.add("yanlis");
          kap.querySelector(".son").innerHTML = `<div class="satir" style="margin-top:18px"><button type="button" class="dugme ileri">Devam ${ik("right")}</button></div>`;
          const ileri = kap.querySelector(".ileri"); ileri.focus();
          ileri.addEventListener("click", () => { i++; ciz(); });
        }));
      };
      ciz();
    };
    basla();
  }

  function oyunHarf(id, kap) {
    const havuz = (G[id] || []).filter((m) => /^\p{L}{3,8}$/u.test(m.w));
    const basla = () => {
      const kelimeler = karistir(havuz).slice(0, 5);
      let i = 0;
      const ciz = () => {
        if (i >= kelimeler.length) {
          kap.innerHTML = bitisHtml(`${kelimeler.length} kelimenin hepsini kurdun!`);
          yenidenBagla(kap, basla);
          kazan(id, "o-harf");
          return;
        }
        const m = kelimeler[i];
        const hedef = [...buyukH(m.w)];
        let harfler = karistir(hedef.map((h, j) => ({ h, j })));
        if (harfler.map((x) => x.h).join("") === hedef.join("")) harfler = harfler.reverse();
        const yazilan = [];
        kap.innerHTML = `<p class="ilerleme" style="text-align:center">${i + 1} / ${kelimeler.length}</p>
          <p class="ipucu">${esc(m.m)}</p>${m.no ? `<div style="display:flex;justify-content:center">${norskHtml(m)}</div>` : ""}
          <div class="harfler">${harfler.map((x, j) => `<button type="button" class="harf" data-j="${j}">${esc(x.h)}</button>`).join("")}</div>
          <div class="cevap-yeri" aria-live="polite">${hedef.map(() => "<span></span>").join("")}</div>
          <div class="satir" style="justify-content:center;margin-top:16px"><button type="button" class="dugme acik sil">${ik("left")} Sil</button></div>`;
        const yer = kap.querySelector(".cevap-yeri");
        const goster = () => yer.querySelectorAll("span").forEach((s, j) => { s.textContent = yazilan[j]?.h || ""; s.classList.toggle("dolu", !!yazilan[j]); });
        kap.querySelectorAll(".harf").forEach((b) => b.addEventListener("click", () => {
          if (yazilan.length >= hedef.length) return;
          yazilan.push({ ...harfler[+b.dataset.j], b }); b.disabled = true; goster();
          if (yazilan.length === hedef.length) {
            if (yazilan.map((x) => x.h).join("") === hedef.join("")) { yer.classList.add("dogru"); setTimeout(() => { i++; ciz(); }, 900); }
            else { yer.classList.remove("salla"); void yer.offsetWidth; yer.classList.add("salla"); setTimeout(() => { yazilan.splice(0).forEach((x) => (x.b.disabled = false)); goster(); }, 650); }
          }
        }));
        kap.querySelector(".sil").addEventListener("click", () => { const x = yazilan.pop(); if (x) { x.b.disabled = false; goster(); } });
      };
      ciz();
    };
    basla();
  }

  function oyunDinle(id, kap) {
    const havuz = G[id] || [];
    const basla = () => {
      const turlar = karistir(havuz).slice(0, 6);
      let i = 0, dogru = 0;
      const ciz = () => {
        if (i >= turlar.length) {
          const iyi = dogru >= 4;
          kap.innerHTML = bitisHtml(`${turlar.length} kelimeden ${dogru} tanesini buldun${iyi ? "!" : ". Bir daha dene!"}`);
          yenidenBagla(kap, basla);
          if (iyi) kazan(id, "o-dinle");
          return;
        }
        const m = turlar[i];
        const sec = karistir([m, ...karistir(havuz.filter((x) => x !== m)).slice(0, 3)]);
        kap.innerHTML = `<p class="ilerleme" style="text-align:center">${i + 1} / ${turlar.length}</p>
          <button type="button" class="dinle-dev" aria-label="Kelimeyi tekrar dinle">${ik("speaker")}</button>
          <div class="secenekler">${sec.map((x) => `<button type="button" class="secenek">${esc(x.w)}</button>`).join("")}</div><div class="son"></div>`;
        const soyle = () => seslendir(m.w);
        kap.querySelector(".dinle-dev").addEventListener("click", soyle);
        setTimeout(soyle, 300);
        kap.querySelectorAll(".secenek").forEach((b) => b.addEventListener("click", () => {
          const ok = b.textContent === m.w;
          if (ok) dogru++;
          kap.querySelectorAll(".secenek").forEach((x) => { x.disabled = true; if (x.textContent === m.w) x.classList.add("dogru"); });
          if (!ok) b.classList.add("yanlis");
          kap.querySelector(".son").innerHTML = `<div class="satir" style="margin-top:18px;justify-content:center"><button type="button" class="dugme ileri">Devam ${ik("right")}</button></div>`;
          const ileri = kap.querySelector(".ileri"); ileri.focus();
          ileri.addEventListener("click", () => { i++; ciz(); });
        }));
      };
      ciz();
    };
    basla();
  }

  // ---------- etkinlikler ----------
  const isaretHtml = (ok) => ok ? `<span class="isaret d">${ik("check")} Doğru</span>` : `<span class="isaret y">${ik("x")} Yanlış</span>`;
  const kontrolHtml = (temiz) => `<div class="kontrol"><button type="button" class="dugme kontrol-et">${ik("check")} Kontrol et</button>${temiz ? `<button type="button" class="dugme acik temizle">${ik("redo")} Temizle</button>` : ""}<p class="sonuc" role="status"></p></div>`;
  function sonucYaz(el, dogru, toplam, odul) {
    el.innerHTML = dogru === toplam ? `${ik("star")} Hepsi doğru!` : `${toplam} sorudan ${dogru} doğru. Kırmızılara bir daha bak.`;
    if (dogru / toplam >= 0.75 && odul) odul();
  }

  function etkCoktan(ex, kap, odul) {
    kap.insertAdjacentHTML("beforeend", ex.items.map((it, qi) => `
      <div class="soru" data-q="${qi}"><p class="soru-metin"><span>${qi + 1}) ${esc(it.q)}</span></p>
        <div class="siklar" role="group" aria-label="${qi + 1}. sorunun şıkları">${it.options.map((o, oi) => `<button type="button" class="sik" data-o="${oi}" aria-pressed="false"><span class="harfi">${HARF[oi]}</span><span class="st">${esc(o)}</span></button>`).join("")}</div>
      </div>`).join("") + kontrolHtml());
    const secim = {};
    kap.addEventListener("click", (e) => {
      const s = e.target.closest(".sik");
      if (s) {
        const q = s.closest(".soru");
        q.querySelectorAll(".sik").forEach((x) => { x.setAttribute("aria-pressed", String(x === s)); x.classList.remove("dogru", "yanlis"); });
        q.querySelector(".isaret")?.remove();
        secim[q.dataset.q] = +s.dataset.o;
      }
      if (e.target.closest(".kontrol-et")) {
        let n = 0;
        ex.items.forEach((it, qi) => {
          const q = kap.querySelector(`[data-q="${qi}"]`);
          q.querySelector(".isaret")?.remove();
          if (secim[qi] === undefined) return;
          const ok = secim[qi] === it.answer; if (ok) n++;
          q.querySelector(`[data-o="${secim[qi]}"]`).classList.add(ok ? "dogru" : "yanlis");
          q.querySelector(".soru-metin").insertAdjacentHTML("beforeend", isaretHtml(ok));
        });
        sonucYaz(kap.querySelector(".sonuc"), n, ex.items.length, odul);
      }
    });
  }
  function etkDY(ex, kap, odul) {
    kap.insertAdjacentHTML("beforeend", ex.items.map((it, qi) => `
      <div class="soru" data-q="${qi}"><p class="soru-metin"><span>${qi + 1}) ${esc(it.q)}</span></p>
        <div class="dy" role="group" aria-label="Doğru mu yanlış mı"><button type="button" data-o="1" aria-pressed="false">${ik("check")} Doğru</button><button type="button" data-o="0" aria-pressed="false">${ik("x")} Yanlış</button></div>
      </div>`).join("") + kontrolHtml());
    const secim = {};
    kap.addEventListener("click", (e) => {
      const s = e.target.closest(".dy button");
      if (s) {
        const q = s.closest(".soru");
        q.querySelectorAll(".dy button").forEach((x) => { x.setAttribute("aria-pressed", String(x === s)); x.classList.remove("dogru", "yanlis"); });
        q.querySelector(".isaret")?.remove();
        secim[q.dataset.q] = s.dataset.o === "1";
      }
      if (e.target.closest(".kontrol-et")) {
        let n = 0;
        ex.items.forEach((it, qi) => {
          const q = kap.querySelector(`[data-q="${qi}"]`);
          q.querySelector(".isaret")?.remove();
          if (secim[qi] === undefined) return;
          const ok = secim[qi] === it.answer; if (ok) n++;
          q.querySelector(`[data-o="${secim[qi] ? 1 : 0}"]`).classList.add(ok ? "dogru" : "yanlis");
          q.querySelector(".soru-metin").insertAdjacentHTML("beforeend", isaretHtml(ok));
        });
        sonucYaz(kap.querySelector(".sonuc"), n, ex.items.length, odul);
      }
    });
  }
  function etkBosluk(ex, kap, acik, odul) {
    const kelimeler = acik ? ex.choices : ex.bank;
    const cevaplar = [];
    let html = acik ? `<p class="ana-cumle">${esc(ex.sentence)}</p>` : "";
    html += `<div class="kelime-kutusu">${karistir(kelimeler).map((w) => `<button type="button" class="kelime" data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div>`;
    html += ex.items.map((it, qi) => {
      if (acik) { cevaplar.push(it.answer); return `<div class="soru"><p class="bosluklu"><b>${qi + 1}. ${esc(it.q)}</b> <button type="button" class="bosluk" data-s="${cevaplar.length - 1}" aria-label="${qi + 1}. boşluk"></button></p></div>`; }
      const parca = it.text.split("___");
      let satir = "";
      parca.forEach((p, i) => { satir += esc(p); if (i < parca.length - 1) { cevaplar.push(it.answers[i]); satir += `<button type="button" class="bosluk" data-s="${cevaplar.length - 1}" aria-label="${qi + 1}. cümledeki boşluk"></button>`; } });
      return `<div class="soru"><p class="bosluklu">${qi + 1}. ${satir}</p></div>`;
    }).join("");
    kap.insertAdjacentHTML("beforeend", html + kontrolHtml(true));
    const dolu = {}; let secili = 0;
    const bosluklar = [...kap.querySelectorAll(".bosluk")];
    const ciz = () => {
      bosluklar.forEach((b, i) => { b.classList.toggle("secili", i === secili); b.textContent = dolu[i] ?? ""; });
      const kul = Object.values(dolu);
      kap.querySelectorAll(".kelime").forEach((k) => k.classList.toggle("kullanildi", !acik && kul.includes(k.dataset.w)));
    };
    ciz();
    kap.addEventListener("click", (e) => {
      const b = e.target.closest(".bosluk");
      if (b) { const i = +b.dataset.s; if (dolu[i] !== undefined && secili === i) delete dolu[i]; secili = i; b.classList.remove("dogru", "yanlis"); ciz(); }
      const k = e.target.closest(".kelime");
      if (k && secili >= 0) {
        dolu[secili] = k.dataset.w; bosluklar[secili].classList.remove("dogru", "yanlis");
        const s = bosluklar.findIndex((_, i) => dolu[i] === undefined); if (s !== -1) secili = s; ciz();
      }
      if (e.target.closest(".temizle")) { Object.keys(dolu).forEach((x) => delete dolu[x]); bosluklar.forEach((x) => x.classList.remove("dogru", "yanlis")); secili = 0; ciz(); kap.querySelector(".sonuc").textContent = ""; }
      if (e.target.closest(".kontrol-et")) {
        let n = 0; secili = -1; bosluklar.forEach((x) => x.classList.remove("secili"));
        cevaplar.forEach((c, i) => { bosluklar[i].classList.remove("dogru", "yanlis"); if (dolu[i] === undefined) return; const ok = norm(dolu[i]) === norm(c); if (ok) n++; bosluklar[i].classList.add(ok ? "dogru" : "yanlis"); });
        sonucYaz(kap.querySelector(".sonuc"), n, cevaplar.length, odul);
      }
    });
  }
  function etkEsles(ex, kap, odul) {
    const sag = karistir(ex.items.map((p, i) => ({ t: p[1], i })));
    const hf = "abcdefgh";
    kap.insertAdjacentHTML("beforeend", `<p class="yonerge">Önce soldaki kelimeye, sonra sağdaki anlamına dokun.</p>
      <div class="esles"><ol>${ex.items.map((p, i) => `<li><button type="button" class="mitem" data-l="${i}" aria-pressed="false"><span class="harf-k">${i + 1}.</span><span>${esc(p[0])}</span><span class="kutu"></span></button></li>`).join("")}</ol>
      <ol>${sag.map((x, j) => `<li><button type="button" class="mitem" data-r="${x.i}" data-h="${hf[j]}" aria-pressed="false"><span class="harf-k">${hf[j]})</span><span>${esc(x.t)}</span></button></li>`).join("")}</ol></div>` + kontrolHtml(true));
    const es = {}; let sl = null, sr = null;
    const bagla = () => {
      if (sl === null || sr === null) return;
      es[sl] = sr;
      const b = kap.querySelector(`[data-l="${sl}"]`);
      b.querySelector(".kutu").textContent = kap.querySelector(`[data-r="${sr}"]`).dataset.h;
      b.classList.remove("dogru", "yanlis"); sl = sr = null;
      kap.querySelectorAll(".mitem").forEach((x) => x.setAttribute("aria-pressed", "false"));
    };
    kap.addEventListener("click", (e) => {
      const l = e.target.closest("[data-l]"), r = e.target.closest("[data-r]");
      if (l) { sl = +l.dataset.l; kap.querySelectorAll("[data-l]").forEach((b) => b.setAttribute("aria-pressed", String(b === l))); bagla(); }
      if (r) { sr = +r.dataset.r; kap.querySelectorAll("[data-r]").forEach((b) => b.setAttribute("aria-pressed", String(b === r))); bagla(); }
      if (e.target.closest(".temizle")) { Object.keys(es).forEach((k) => delete es[k]); kap.querySelectorAll("[data-l]").forEach((b) => { b.querySelector(".kutu").textContent = ""; b.classList.remove("dogru", "yanlis"); }); kap.querySelector(".sonuc").textContent = ""; }
      if (e.target.closest(".kontrol-et")) {
        let n = 0;
        ex.items.forEach((_, i) => { const b = kap.querySelector(`[data-l="${i}"]`); b.classList.remove("dogru", "yanlis"); if (es[i] === undefined) return; const ok = es[i] === i; if (ok) n++; b.classList.add(ok ? "dogru" : "yanlis"); });
        sonucYaz(kap.querySelector(".sonuc"), n, ex.items.length, odul);
      }
    });
  }
  function etkinlikSayfasi(id, src) {
    const b = D.books[id];
    const kitaptan = src === "kitap";
    const kagit = kabuk(id, src, `<h2 class="bas">${kitaptan ? "Kitabın Soruları" : "Ek Etkinlikler"}</h2><p class="alt">${kitaptan ? "Kitaptaki etkinliklerin aynısı." : "Kitapta olmayan, ekstra sorular."}</p><div class="etkinlikler"></div>`);
    const kutu = kagit.querySelector(".etkinlikler");
    kitapEtk(b, src).forEach(({ ex, i }, n) => {
      const sec = document.createElement("section");
      sec.className = "etkinlik";
      sec.setAttribute("aria-labelledby", `e-${n}`);
      sec.innerHTML = `<div class="etkinlik-bas"><span class="no" aria-hidden="true">${n + 1}</span><h3 id="e-${n}">${esc(ex.title)}</h3><span class="etiket${kitaptan ? "" : " ek"}">${kitaptan ? "Kitaptan" : "Ek"}</span></div>${ex.hint && ex.type !== "match" ? `<p class="yonerge">${esc(ex.hint)}</p>` : ""}`;
      kutu.appendChild(sec);
      const odul = () => kazan(id, "e-" + i);
      if (ex.type === "mc") etkCoktan(ex, sec, odul);
      else if (ex.type === "tf") etkDY(ex, sec, odul);
      else if (ex.type === "fill") etkBosluk(ex, sec, false, odul);
      else if (ex.type === "open") etkBosluk(ex, sec, true, odul);
      else if (ex.type === "match") etkEsles(ex, sec, odul);
    });
  }

  // ---------- deneme ----------
  function soruHavuzu(ids) {
    const h = [];
    ids.forEach((id) => {
      const b = D.books[id];
      b.exercises.filter((x) => x.src === "kitap" && x.type === "mc").forEach((x) => x.items.forEach((it) => {
        const opts = [it.options[it.answer], ...it.options.filter((_, i) => i !== it.answer)];
        h.push({ q: it.q, options: opts.map((o) => o.charAt(0).toLocaleUpperCase("tr") + o.slice(1)), kitap: true });
      }));
      b.quiz.forEach((q) => h.push({ q: q.q, options: q.options, kitap: false }));
    });
    return h;
  }
  const hazirla = (q) => { const s = karistir(q.options.map((_, i) => i)); return { q: q.q, options: s.map((i) => q.options[i]), answer: s.indexOf(0), kitap: q.kitap, ham: q }; };

  function denemeKurulum(id) {
    const g = grubu(id);
    const st = { kapsam: "kitap", sure: g.time, ses: false };
    const ciz = () => {
      const say = soruHavuzu(st.kapsam === "kitap" ? [id] : g.books).length;
      const kagit = kabuk(id, "deneme", `<h2 class="bas">Deneme Yarışması</h2><p class="alt">Kahoot’taki gibi süreli. Hızlı ve doğru cevap daha çok puan.</p>
        <span class="secim-ad" id="s1">Sorular</span>
        <div class="secim" role="group" aria-labelledby="s1" data-k="kapsam"><button type="button" data-v="kitap" aria-pressed="${st.kapsam === "kitap"}">Bu kitap</button><button type="button" data-v="grup" aria-pressed="${st.kapsam === "grup"}">${esc(g.title)}: iki kitap</button></div>
        <span class="secim-ad" id="s2">Süre</span>
        <div class="secim" role="group" aria-labelledby="s2" data-k="sure">${[10, 20, 30].map((n) => `<button type="button" data-v="${n}" aria-pressed="${st.sure === n}">${n} sn</button>`).join("")}</div>
        ${sesVar ? `<span class="secim-ad" id="s3">Soruları sesli oku</span><div class="secim" role="group" aria-labelledby="s3" data-k="ses"><button type="button" data-v="1" aria-pressed="${st.ses}">Evet</button><button type="button" data-v="0" aria-pressed="${!st.ses}">Hayır</button></div>` : ""}
        <button type="button" class="dugme sari buyuk basla">${ik("clock")} ${say} soruyla başla</button>`);
      kagit.querySelectorAll(".secim").forEach((s) => s.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        const k = s.dataset.k; st[k] = k === "sure" ? +b.dataset.v : k === "ses" ? b.dataset.v === "1" : b.dataset.v;
        ciz(); app.querySelector(`.secim[data-k="${k}"] [aria-pressed="true"]`)?.focus();
      }));
      kagit.querySelector(".basla").addEventListener("click", () => denemeOyna(id, karistir(soruHavuzu(st.kapsam === "kitap" ? [id] : g.books)).map(hazirla), st));
    };
    ciz();
  }

  function denemeOyna(id, sorular, st) {
    let i = 0, puan = 0, zaman = null;
    const kayit = [];
    const dur = () => { if (zaman) clearInterval(zaman); zaman = null; };
    let tus = () => {};
    const dinleyici = (e) => tus(e);
    document.addEventListener("keydown", dinleyici);
    temizle = () => { dur(); sustur(); document.removeEventListener("keydown", dinleyici); };
    const noktalar = () => `<div class="ilerleme-nokta" aria-hidden="true">${sorular.map((_, j) => `<span class="${kayit[j] ? (kayit[j].ok ? "d" : "y") : j === i ? "simdi" : ""}">${j + 1}</span>`).join("")}</div>`;

    function soru() {
      const q = sorular[i];
      let kalan = st.sure, bitti = false;
      const kagit = kabuk(id, "deneme", `<div class="sure" aria-hidden="true"><i></i></div>
        <div class="soru-ust"><span>Soru ${i + 1} / ${sorular.length} · ${puan} puan</span><span class="sn">${kalan}</span></div>
        <h2 class="buyuk-soru">${esc(q.q)}${q.kitap ? `<span class="etiket">Kitaptan</span>` : ""}</h2>
        <div class="cevaplar">${q.options.map((o, j) => `<button type="button" class="cevap k${j}" data-j="${j}"><span class="harfi">${HARF[j]}</span><span>${esc(o)}</span></button>`).join("")}</div>
        <div class="sonra" role="status"></div>${noktalar()}`);
      if (st.ses) seslendir(q.q + ". " + q.options.map((o, j) => `${HARF[j]}, ${o}`).join(". "));
      const bar = kagit.querySelector(".sure"), cub = bar.querySelector("i"), sn = kagit.querySelector(".sn");
      requestAnimationFrame(() => { cub.style.transform = `scaleX(${(kalan - 1) / st.sure})`; });
      zaman = setInterval(() => {
        kalan--; sn.textContent = Math.max(0, kalan);
        cub.style.transform = `scaleX(${Math.max(0, kalan - 1) / st.sure})`;
        bar.classList.toggle("az", kalan <= 5);
        if (kalan <= 0) bitir(null);
      }, 1000);
      function bitir(secim) {
        if (bitti) return;
        bitti = true; dur(); sustur();
        const ok = secim === q.answer;
        const kz = ok ? 500 + Math.round(500 * Math.max(0, kalan) / st.sure) : 0;
        puan += kz; kayit[i] = { ok, q };
        kagit.querySelectorAll(".cevap").forEach((b, j) => {
          b.disabled = true;
          if (j === q.answer) { b.classList.add("dogru"); b.insertAdjacentHTML("beforeend", `<span class="durum">${ik("check")} Doğru</span>`); }
          else if (j === secim) { b.classList.add("secildi"); b.insertAdjacentHTML("beforeend", `<span class="durum">${ik("x")} Senin</span>`); }
          else b.classList.add("soldu");
        });
        const son = i + 1 >= sorular.length;
        kagit.querySelector(".sonra").innerHTML = `<div class="geri-bildirim"><div><strong>${ok ? ik("check") + " Doğru!" : secim === null ? ik("clock") + " Süre bitti" : ik("x") + " Olmadı"}</strong><div>${ok ? `+${kz} · ` : ""}${puan} puan</div></div>
          <button type="button" class="dugme ileri">${son ? "Sonuç" : "Sonraki"} ${ik("right")}</button></div>`;
        kagit.querySelector(".ilerleme-nokta").outerHTML = noktalar();
        const ileri = kagit.querySelector(".ileri"); ileri.focus();
        ileri.addEventListener("click", () => { i++; i < sorular.length ? soru() : sonuc(); });
      }
      kagit.querySelector(".cevaplar").addEventListener("click", (e) => { const b = e.target.closest(".cevap"); if (b) bitir(+b.dataset.j); });
      tus = (e) => { if (bitti) return; const n = "1234abcd".indexOf(e.key.toLowerCase()); if (n !== -1 && n % 4 < q.options.length) bitir(n % 4); };
    }

    function sonuc() {
      tus = () => {};
      const dogru = kayit.filter((k) => k.ok).length;
      const yanlis = kayit.filter((k) => !k.ok);
      const kagit = kabuk(id, "deneme", `<h2 class="bas">${dogru === sorular.length ? "Hepsi doğru!" : "Bitti!"}</h2>
        <div class="karne"><div><small>Doğru</small><b>${dogru}/${sorular.length}</b></div><div><small>Puan</small><b>${puan}</b></div></div>
        ${yanlis.length ? `<ul class="tekrar-liste">${yanlis.map((k) => `<li>${esc(k.q.q)}<span class="dc">${ik("check")} ${esc(k.q.options[k.q.answer])}</span></li>`).join("")}</ul>` : ""}
        <div class="satir">${yanlis.length ? `<button type="button" class="dugme sari buyuk tekrar">${ik("redo")} Yanlışları yeniden çöz</button>` : ""}<button type="button" class="dugme acik buyuk bastan">${ik("redo")} Baştan</button></div>`);
      kagit.querySelector(".tekrar")?.addEventListener("click", () => { temizle(); denemeOyna(id, karistir(yanlis.map((k) => hazirla(k.q.ham))), st); });
      kagit.querySelector(".bastan").addEventListener("click", () => { temizle(); denemeOyna(id, karistir(sorular.map((q) => hazirla(q.ham))), st); });
      if (dogru / sorular.length >= 0.6) kazan(id, "deneme");
    }
    soru();
  }

  // ---------- cevap anahtarı (hiçbir yerden bağlantı yok; yalnız #/cevap adresiyle açılır) ----------
  function cevapAnahtari() {
    document.title = "Cevap anahtarı · Kitap Kurdu";
    const cvp = (ex) => {
      if (ex.type === "mc") return `<ol>${ex.items.map((it) => `<li>${esc(it.q)} <span class="dc">${HARF[it.answer]}) ${esc(it.options[it.answer])}</span></li>`).join("")}</ol>`;
      if (ex.type === "tf") return `<ol>${ex.items.map((it) => `<li>${esc(it.q)} <span class="dc">${it.answer ? "Doğru" : "Yanlış"}</span></li>`).join("")}</ol>`;
      if (ex.type === "fill") return `<ol>${ex.items.map((it) => { let k = 0; return `<li>${esc(it.text).replace(/___/g, () => `<span class="dc">${esc(it.answers[k++])}</span>`)}</li>`; }).join("")}</ol>`;
      if (ex.type === "open") return `<ol>${ex.items.map((it) => `<li>${esc(it.q)} <span class="dc">${esc(it.answer)}</span></li>`).join("")}</ol>`;
      if (ex.type === "match") return `<ol>${ex.items.map((p) => `<li>${esc(p[0])}: <span class="dc">${esc(p[1])}</span></li>`).join("")}</ol>`;
      return "";
    };
    app.innerHTML = `<main class="sayfa" id="ana" tabindex="-1" style="--sayfa:#ece9f4;--sayfa-yazi:#1d1546"><div class="sayfa-ic"><div class="kagit anahtar">
      <h2 class="bas">Cevap Anahtarı</h2>
      <div class="satir no-print" style="margin:16px 0"><button type="button" class="dugme yazdir">${ik("print")} Yazdır</button></div>
      ${D.groups.map((g) => g.books.map((id) => { const b = D.books[id]; return `<h2>${esc(b.title)} · ${esc(g.title)}</h2>
        ${b.exercises.map((ex) => `<h3>${esc(ex.title)} (${ex.src === "kitap" ? "kitaptan" : "ek"})</h3>${cvp(ex)}`).join("")}
        <h3>Deneme soruları</h3><ol>${soruHavuzu([id]).map((q) => `<li>${esc(q.q)} <span class="dc">${esc(q.options[0])}</span></li>`).join("")}</ol>`; }).join("")).join("")}
    </div></div></main>`;
    app.querySelector(".yazdir").addEventListener("click", () => print());
  }

  // canli.js (live quiz) reads these; setCleanup lets it close sockets and timers when the route changes.
  // kilitle(): this tab joined a live game, so every other page shows the lock screen until reload.
  window.KK = { D, esc, ik, HARF, karistir, soruHavuzu, hazirla, grubu, setCleanup(fn) { temizle = fn; }, kilitle() { kilit = true; } };

  ustKur();
  yonlendir();
})();
