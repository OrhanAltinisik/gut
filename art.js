// Kodla çizilmiş görseller (SVG). Çizim dili: düz renk, koyu mürekkep kontur, yuvarlak hatlar, maskotla aynı palet.
// Çıkartma sırası, zemin rengiyle çakışmasın diye seçildi (sıra i → renk c(i%6): sarı, pembe, turkuaz, lacivert, kayısı, limon).
// Kendi görselleriniz gelince bir kitabın "kapak" ya da "cikartmalar" değerini değiştirmek yeterli.
(() => {
  const K = "#1d1546"; // kontur
  const yesil = "#a7f070", koyu = "#2fb560", sari = "#ffd23f", pembe = "#ff4fa3", su = "#2ad1c9", beyaz = "#fff";
  const sw = 'stroke="' + K + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';

  // Şişko, kendini beğenmiş kurbağa: burnu havada, göz kapakları yarı kapalı, tacı var.
  const sisko = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="50" cy="66" rx="38" ry="28" fill="${yesil}" ${sw}/>
    <ellipse cx="50" cy="72" rx="24" ry="16" fill="#e4fbc4"/>
    <circle cx="32" cy="38" r="13" fill="${yesil}" ${sw}/><circle cx="68" cy="38" r="13" fill="${yesil}" ${sw}/>
    <circle cx="32" cy="38" r="7" fill="${beyaz}"/><circle cx="68" cy="38" r="7" fill="${beyaz}"/>
    <path d="M25 37h14M61 37h14" ${sw}/>
    <circle cx="33" cy="41" r="2.5" fill="${K}"/><circle cx="69" cy="41" r="2.5" fill="${K}"/>
    <path d="M38 58q12 6 24-2" fill="none" ${sw}/>
    <path d="M40 22l4-12 6 8 6-8 4 12z" fill="${sari}" ${sw}/>
    <path d="M14 88q-6 4-2 8h14M86 88q6 4 2 8H74" fill="${yesil}" ${sw}/>
  </g>`;

  // Sıska, sporcu kurbağa: ince, alnında ter bandı, zıplarken.
  const siska = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M30 70q-18 10-24 24M70 70q18 10 24 24" fill="none" stroke="${K}" stroke-width="9" stroke-linecap="round"/>
    <path d="M30 70q-18 10-24 24M70 70q18 10 24 24" fill="none" stroke="${koyu}" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="50" cy="60" rx="20" ry="22" fill="${koyu}" ${sw}/>
    <ellipse cx="50" cy="66" rx="11" ry="12" fill="#c9f5d8"/>
    <circle cx="38" cy="32" r="11" fill="${koyu}" ${sw}/><circle cx="62" cy="32" r="11" fill="${koyu}" ${sw}/>
    <circle cx="38" cy="32" r="6" fill="${beyaz}"/><circle cx="62" cy="32" r="6" fill="${beyaz}"/>
    <circle cx="40" cy="31" r="3" fill="${K}"/><circle cx="64" cy="31" r="3" fill="${K}"/>
    <path d="M30 23q20-8 40 0" fill="none" stroke="${pembe}" stroke-width="6" stroke-linecap="round"/>
    <path d="M42 48q8 6 16 0" fill="none" ${sw}/>
    <path d="M32 50l-16-12M68 50l16-12" ${sw}/>
  </g>`;

  const nilufer = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M50 20a40 28 0 1 0 6 0l-6 26z" fill="${koyu}" ${sw}/>
    <path d="M50 46l-22-14M50 46l26-10M50 46l-8 26M50 46l22 18" stroke="#157a3b" stroke-width="3" stroke-linecap="round"/>
    <g transform="translate(64 34)">
      <path d="M0 8q-10-12 0-20q10 8 0 20z" fill="${pembe}" ${sw}/>
      <path d="M0 8q-16-2-14-14q12-2 14 14zM0 8q16-2 14-14q-12-2-14 14z" fill="#ffb3d6" ${sw}/>
    </g>
  </g>`;

  const bayrak = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M26 92V10" ${sw}/>
    <path d="M26 12h50l-10 16 10 16H26z" fill="${beyaz}" ${sw}/>
    <path d="M26 12h12v8H26zM50 12h12v8H50zM38 20h12v8H38zM62 20h10l-4 8h-6zM26 28h12v8H26zM50 28h12v8H50zM38 36h12v8H38z" fill="${K}"/>
    <rect x="12" y="56" width="58" height="26" rx="8" fill="${sari}" ${sw}/>
    <text x="41" y="75" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="900" font-size="17" fill="${K}">100 m</text>
  </g>`;

  const dambil = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="30" y="44" width="40" height="12" rx="6" fill="#d9d3ff" ${sw}/>
    <rect x="12" y="26" width="18" height="48" rx="7" fill="${pembe}" ${sw}/>
    <rect x="70" y="26" width="18" height="48" rx="7" fill="${pembe}" ${sw}/>
    <rect x="4" y="36" width="10" height="28" rx="4" fill="${pembe}" ${sw}/>
    <rect x="86" y="36" width="10" height="28" rx="4" fill="${pembe}" ${sw}/>
  </g>`;

  const dere = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M6 40q11-10 22 0t22 0 22 0 22 0v40q-11 10-22 0t-22 0-22 0-22 0z" fill="${su}" ${sw}/>
    <path d="M16 54q8-6 16 0M50 66q8-6 16 0M62 50q6-4 12 0" fill="none" stroke="${beyaz}" stroke-width="4" stroke-linecap="round"/>
    <path d="M14 26q4-14 0-20M24 30q8-16 6-26M84 28q-4-14 2-22" fill="none" stroke="#157a3b" stroke-width="5" stroke-linecap="round"/>
  </g>`;

  const svg = (vb, ic, etiket) => `<svg viewBox="${vb}" role="img" aria-label="${etiket}" xmlns="http://www.w3.org/2000/svg">${ic}</svg>`;

  window.ART = {
    kurbaga: {
      kapak: svg("0 0 360 200", `
        <path d="M0 150q45-18 90 0t90 0 90 0 90 0V200H0z" fill="${su}" stroke="${K}" stroke-width="4"/>
        <path d="M30 172q10-7 20 0M150 182q10-7 20 0M262 174q10-7 20 0" fill="none" stroke="${beyaz}" stroke-width="4" stroke-linecap="round"/>
        <path d="M150 64q40-48 92-20" fill="none" stroke="${beyaz}" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>
        ${nilufer(-6, 98, 0.9)}
        ${sisko(6, 70, 1.05)}
        ${siska(190, 8, 0.95)}
        ${bayrak(278, 78, 0.85)}
      `, "Dere kenarında iki kurbağa: şişko kurbağa nilüfer yaprağında oturuyor, sıska kurbağa bitiş bayrağına doğru zıplıyor."),
      cikartmalar: [
        svg("0 0 100 100", sisko(), "Şişko kurbağa"),
        svg("0 0 100 100", siska(), "Sıska kurbağa"),
        svg("0 0 100 100", bayrak(), "Bitiş bayrağı, 100 metre"),
        svg("0 0 100 100", nilufer(0, 10), "Nilüfer yaprağı"),
        svg("0 0 100 100", dambil(), "Dambıl"),
        svg("0 0 100 100", dere(), "Dere"),
      ],
    },
  };

  // ================= Dağınık Çocuk: konuşan eşyalar =================
  const mavi = "#5aa9ff", kirmizi = "#ff6a3d", turuncu = "#ff8a3d", kahve = "#8a5a3c", lacivert = "#3d63ff";
  // küçük yüz: iki göz + ağız (mutsuz / şaşkın / neşeli)
  const yuz = (x, y, ruh = "uzgun", s = 1) => {
    const agiz = { uzgun: "M-6 9q6-5 12 0", saskin: "M-3 9a3 3 0 1 0 6 0a3 3 0 1 0-6 0", nese: "M-7 6q7 7 14 0" }[ruh];
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <circle cx="-7" cy="0" r="5" fill="${beyaz}" stroke="${K}" stroke-width="2.5"/><circle cx="7" cy="0" r="5" fill="${beyaz}" stroke="${K}" stroke-width="2.5"/>
      <circle cx="-6" cy="1" r="2.2" fill="${K}"/><circle cx="8" cy="1" r="2.2" fill="${K}"/>
      <path d="${agiz}" fill="${ruh === "saskin" ? K : "none"}" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/>
    </g>`;
  };
  const corap = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M36 8h28v50q0 8 8 12l10 6q8 6 2 14t-16 4L44 82q-8-6-8-16z" fill="${beyaz}" ${sw}/>
    <path d="M36 18h28M36 28h28" stroke="${mavi}" stroke-width="6"/>
    <path d="M36 8h28v6H36z" fill="${mavi}" ${sw}/>
    ${yuz(50, 46, "uzgun", 0.9)}
  </g>`;
  const gomlek = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M34 14l-22 12 8 18 10-6v50h40V38l10 6 8-18-22-12q-8 8-16 8t-16-8z" fill="${mavi}" ${sw}/>
    <path d="M50 22v66" stroke="${K}" stroke-width="2.5"/><circle cx="50" cy="40" r="2" fill="${K}"/><circle cx="50" cy="56" r="2" fill="${K}"/><circle cx="50" cy="72" r="2" fill="${K}"/>
    <path d="M30 70l6 4-4 6M66 62l6-3-2 7M38 84l6-4" fill="none" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/>
    ${yuz(50, 32, "uzgun", 0.75)}
  </g>`;
  const ceket = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M36 12l-24 14 6 60h64l6-60-24-14-14 22z" fill="${sari}" ${sw}/>
    <path d="M36 12l14 22 14-22M50 34v52" fill="none" ${sw}/>
    <rect x="22" y="58" width="16" height="12" rx="3" fill="${turuncu}" ${sw}/>
    ${yuz(50, 52, "saskin", 0.8)}
  </g>`;
  const pantolon = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M24 10h52l6 82H58l-8-48-8 48H18z" fill="${lacivert}" ${sw}/>
    <path d="M24 20h52" ${sw}/>
    <path d="M62 26h14v14H62z" fill="${lacivert}" ${sw}/>
    <rect x="64" y="14" width="18" height="12" rx="2" fill="${sari}" ${sw} transform="rotate(14 73 20)"/>
    ${yuz(38, 36, "nese", 0.75)}
  </g>`;
  const kitap = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M14 24l36 8 36-8v56l-36 8-36-8z" fill="${beyaz}" ${sw}/>
    <path d="M10 22l40 10v58L10 80z" fill="${pembe}" ${sw}/>
    <path d="M50 32l40-10v58L50 90z" fill="${pembe}" ${sw}/>
    <path d="M58 40l24-6M58 50l24-6" stroke="${beyaz}" stroke-width="3" stroke-linecap="round"/>
    <path d="M18 52q6-4 12 0" stroke="${K}" stroke-width="3" fill="none" opacity=".25"/>
    <ellipse cx="30" cy="62" rx="10" ry="6" fill="${kahve}" opacity=".45"/>
    ${yuz(30, 46, "saskin", 0.7)}
  </g>`;
  const otobus = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="6" y="20" width="88" height="56" rx="14" fill="${sari}" ${sw}/>
    <path d="M14 30h18v18H14zM38 30h18v18H38zM62 30h24v18H62z" fill="#bfe8ff" ${sw}/>
    <path d="M6 60h88" ${sw}/>
    <circle cx="28" cy="78" r="10" fill="${K}"/><circle cx="28" cy="78" r="4" fill="#d9d3ff"/>
    <circle cx="74" cy="78" r="10" fill="${K}"/><circle cx="74" cy="78" r="4" fill="#d9d3ff"/>
    <rect x="80" y="52" width="10" height="6" rx="2" fill="${turuncu}"/>
  </g>`;

  window.ART.daginik = {
    kapak: svg("0 0 360 200", `
      <path d="M0 150h360v50H0z" fill="#ffb38f" stroke="${K}" stroke-width="4"/>
      <path d="M40 150v50M120 150v50M200 150v50M280 150v50" stroke="#e8875b" stroke-width="3"/>
      ${otobus(236, 24, 1.15)}
      <path d="M236 90q-40 4-56 26" fill="none" stroke="${beyaz}" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>
      ${kitap(-4, 96, 0.9)}
      ${corap(70, 82, 0.95)}
      ${gomlek(132, 70, 1)}
    `, "Dağınık odada konuşan eşyalar: ders kitabı, çorap ve buruşuk gömlek; arkada onları kıra götürecek sarı otobüs."),
    cikartmalar: [
      svg("0 0 100 100", corap(), "Çorap"),
      svg("0 0 100 100", gomlek(), "Buruşuk gömlek"),
      svg("0 0 100 100", ceket(), "Ceket"),
      svg("0 0 100 100", kitap(), "Ders kitabı"),
      svg("0 0 100 100", pantolon(), "Cebinde bilet olan pantolon"),
      svg("0 0 100 100", otobus(), "Otobüs"),
    ],
  };

  // ================= Meraklı Hakan =================
  const buyutec = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M62 62l26 26" stroke="${K}" stroke-width="14" stroke-linecap="round"/>
    <path d="M62 62l26 26" stroke="${kahve}" stroke-width="7" stroke-linecap="round"/>
    <circle cx="42" cy="42" r="28" fill="#bfe8ff" ${sw}/>
    <circle cx="42" cy="42" r="28" fill="none" stroke="${sari}" stroke-width="6"/>
    <circle cx="42" cy="42" r="31" fill="none" stroke="${K}" stroke-width="3"/>
    <path d="M28 32q6-10 16-10" fill="none" stroke="${beyaz}" stroke-width="5" stroke-linecap="round"/>
  </g>`;
  const valiz = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M38 24v-10h24v10" fill="none" ${sw}/>
    <rect x="14" y="24" width="72" height="56" rx="10" fill="${kirmizi}" ${sw}/>
    <path d="M34 24v56M66 24v56" stroke="${K}" stroke-width="3"/>
    <circle cx="26" cy="86" r="5" fill="${K}"/><circle cx="74" cy="86" r="5" fill="${K}"/>
    <rect x="42" y="44" width="16" height="10" rx="2" fill="${sari}" ${sw}/>
  </g>`;
  const bagajliOtobus = (x = 0, y = 0, s = 1, kafa = true) => `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="4" y="10" width="150" height="70" rx="16" fill="${beyaz}" ${sw}/>
    <path d="M14 20h26v22H14zM48 20h26v22H48zM82 20h26v22H82zM116 20h28v22h-28z" fill="#bfe8ff" ${sw}/>
    <path d="M4 52h150" stroke="${lacivert}" stroke-width="8"/>
    <rect x="44" y="58" width="58" height="26" rx="4" fill="${K}"/>
    <path d="M44 58l-6-26h70l-6 26" fill="#d9d3ff" ${sw}/>
    ${kafa ? `<g transform="translate(73 72)"><circle r="13" fill="#f2b98f" ${sw}/><path d="M-13-2q2-14 13-14t13 12q-8-6-14-4t-12 6z" fill="${kahve}" ${sw}/>
      <circle cx="-5" cy="0" r="3.6" fill="${beyaz}" stroke="${K}" stroke-width="2"/><circle cx="5" cy="0" r="3.6" fill="${beyaz}" stroke="${K}" stroke-width="2"/>
      <circle cx="-4.5" cy="0.5" r="1.8" fill="${K}"/><circle cx="5.5" cy="0.5" r="1.8" fill="${K}"/></g>` : ""}
    <circle cx="30" cy="84" r="11" fill="${K}"/><circle cx="30" cy="84" r="4" fill="#d9d3ff"/>
    <circle cx="128" cy="84" r="11" fill="${K}"/><circle cx="128" cy="84" r="4" fill="#d9d3ff"/>
  </g>`;
  const karakol = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M14 44L50 16l36 28v44H14z" fill="${beyaz}" ${sw}/>
    <rect x="22" y="36" width="56" height="14" rx="4" fill="${lacivert}" ${sw}/>
    <text x="50" y="47" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="900" font-size="10" fill="${beyaz}">POLİS</text>
    <rect x="40" y="60" width="20" height="28" rx="3" fill="${sari}" ${sw}/>
    <path d="M22 60h12v10H22zM66 60h12v10H66z" fill="#bfe8ff" ${sw}/>
    <path d="M44 8l6-6 6 6-6 6z" fill="${kirmizi}" ${sw}/>
  </g>`;
  const telefon = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="28" y="8" width="44" height="84" rx="10" fill="${K}"/>
    <rect x="33" y="16" width="34" height="62" rx="5" fill="#2ad1c9"/>
    <circle cx="50" cy="84" r="3" fill="${beyaz}"/>
    <text x="50" y="44" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="900" font-size="11" fill="${K}">BABA</text>
    <path d="M40 56l6 6 14-14" fill="none" stroke="${beyaz}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M78 22q8 8 0 18M84 16q14 14 0 30" fill="none" stroke="${pembe}" stroke-width="4" stroke-linecap="round"/>
  </g>`;
  const agac = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M44 92V58h12v34z" fill="${kahve}" ${sw}/>
    <circle cx="50" cy="40" r="30" fill="#34c768" ${sw}/>
    <circle cx="38" cy="34" r="5" fill="${kirmizi}" ${sw}/><circle cx="62" cy="46" r="5" fill="${kirmizi}" ${sw}/>
  </g>`;

  window.ART.hakan = {
    kapak: svg("0 0 360 200", `
      <path d="M0 160h360v40H0z" fill="#9fb4ff" stroke="${K}" stroke-width="4"/>
      ${agac(-6, 66, 1)}
      ${bagajliOtobus(96, 62, 1.12)}
      ${buyutec(278, 22, 0.75)}
      <path d="M210 60q30-30 66-24" fill="none" stroke="${beyaz}" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>
    `, "Parkın köşesindeki otobüsün açık bagajından meraklı Hakan bakıyor; yanında büyüteç ve bir ağaç."),
    cikartmalar: [
      svg("0 0 100 100", buyutec(), "Büyüteç"),
      svg("0 0 160 100", bagajliOtobus(0, 0, 1, true), "Bagajında Hakan olan otobüs"),
      svg("0 0 100 100", agac(), "Parktaki ağaç"),
      svg("0 0 100 100", karakol(), "Karakol"),
      svg("0 0 100 100", telefon(), "Telefon"),
      svg("0 0 100 100", valiz(), "Valiz"),
    ],
  };

  // ================= Yemeye İzin Yok (insan figürü yok, yalnız nesneler) =================
  const hilal = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M58 12a38 38 0 1 0 26 64a30 30 0 1 1-26-64z" fill="${sari}" ${sw}/>
    <path d="M80 22l3 8 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="${sari}" ${sw}/>
  </g>`;
  const corba = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M30 26q-4-10 4-16M48 24q-4-10 4-16M66 26q-4-10 4-16" fill="none" stroke="${beyaz}" stroke-width="4" stroke-linecap="round"/>
    <path d="M8 44h84q-4 40-42 40T8 44z" fill="${kirmizi}" ${sw}/>
    <ellipse cx="50" cy="44" rx="42" ry="9" fill="#e8552a" ${sw}/>
    <circle cx="36" cy="43" r="2.5" fill="#34c768"/><circle cx="58" cy="45" r="2.5" fill="#34c768"/><circle cx="48" cy="42" r="2" fill="${beyaz}"/>
    <path d="M36 82h28v6H36z" fill="${kirmizi}" ${sw}/>
    <path d="M76 30l18-20" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M76 30l18-20" stroke="#d9d3ff" stroke-width="3" stroke-linecap="round"/>
  </g>`;
  const gozleme = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="50" cy="66" rx="44" ry="16" fill="#d9d3ff" ${sw}/>
    <path d="M14 60q36-40 72 0q-36 14-72 0z" fill="#f7c873" ${sw}/>
    <circle cx="34" cy="52" r="3" fill="#c98a2b"/><circle cx="54" cy="46" r="3" fill="#c98a2b"/><circle cx="66" cy="54" r="3" fill="#c98a2b"/><circle cx="44" cy="58" r="2.5" fill="#c98a2b"/>
  </g>`;
  const cay = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="50" cy="88" rx="30" ry="6" fill="#d9d3ff" ${sw}/>
    <path d="M32 26q-6 14 6 26t-6 34h36q-12-22 0-34t6-26z" fill="#ff8a3d" ${sw}/>
    <path d="M32 26h36" ${sw}/>
    <path d="M70 36q14-8 12 4l-8 6M64 18q8-14 20-10" fill="none" stroke="#34c768" stroke-width="4" stroke-linecap="round"/>
    <path d="M40 12q-4-8 4-12M54 12q-4-8 4-12" fill="none" stroke="${beyaz}" stroke-width="3" stroke-linecap="round"/>
  </g>`;
  const araba = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M8 62q0-14 14-16l14-18h34l16 18q10 2 10 16v10H8z" fill="#2ad1c9" ${sw}/>
    <path d="M40 34h12v12H30zM58 34h10l10 12H58z" fill="#bfe8ff" ${sw}/>
    <circle cx="28" cy="74" r="11" fill="${K}"/><circle cx="28" cy="74" r="4" fill="#d9d3ff"/>
    <path d="M66 76q4-12 12-10t10 10q-2 4-22 0z" fill="${K}"/>
    <path d="M90 58l6-6M94 64l8-2M88 50l2-8" stroke="${kirmizi}" stroke-width="3" stroke-linecap="round"/>
  </g>`;
  const ev = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M12 50L50 18l38 32v40H12z" fill="#ffd9b3" ${sw}/>
    <path d="M6 52L50 14l44 38" fill="none" stroke="${kirmizi}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="22" y="56" width="20" height="16" rx="2" fill="${sari}" ${sw}/>
    <rect x="56" y="58" width="18" height="32" rx="2" fill="${kahve}" ${sw}/>
    <path d="M66 22v-12h10v20" fill="#ffd9b3" ${sw}/>
    <path d="M70 6q-4-6 2-8" fill="none" stroke="${beyaz}" stroke-width="3" stroke-linecap="round"/>
  </g>`;

  window.ART.yesim = {
    kapak: svg("0 0 360 200", `
      <path d="M0 120L70 50l60 54 70-80 90 90 70-50v136H0z" fill="#5530d0" stroke="${K}" stroke-width="4"/>
      <path d="M0 168q90-26 180-6t180-10V200H0z" fill="#34c768" stroke="${K}" stroke-width="4"/>
      ${hilal(262, -2, 0.85)}
      <circle cx="40" cy="30" r="3" fill="${beyaz}"/><circle cx="120" cy="18" r="2.5" fill="${beyaz}"/><circle cx="210" cy="40" r="3" fill="${beyaz}"/>
      ${ev(150, 92, 0.85)}
      ${araba(12, 110, 1.05)}
      ${corba(250, 112, 0.8)}
    `, "Gece vadide ışığı yanan köy evi, gökyüzünde hilal, yolda lastiği patlamış araba ve sıcak tarhana çorbası."),
    cikartmalar: [
      svg("0 0 100 100", corba(), "Tarhana çorbası"),
      svg("0 0 100 100", gozleme(), "Gözleme"),
      svg("0 0 100 100", ev(), "Köy evi"),
      svg("0 0 100 100", hilal(), "Hilal ve yıldız"),
      svg("0 0 110 100", araba(), "Lastiği patlamış araba"),
      svg("0 0 100 100", cay(), "Kekik çayı"),
    ],
  };

  // ================= Çizmeli Kedi =================
  const mor = "#7b4dff";
  const kedi = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M70 70q22-4 20-26" fill="none" stroke="${K}" stroke-width="9" stroke-linecap="round"/>
    <path d="M70 70q22-4 20-26" fill="none" stroke="${turuncu}" stroke-width="4" stroke-linecap="round"/>
    <path d="M34 54q-4 22 4 30h24q8-8 4-30z" fill="${turuncu}" ${sw}/>
    <path d="M30 80h18v14H26q-4 0-2-6zM52 80h18l2 8q2 6-2 6H52z" fill="${kahve}" ${sw}/>
    <path d="M28 82h20M52 82h20" stroke="${sari}" stroke-width="3"/>
    <path d="M28 30l-2-18 14 10M72 30l2-18-14 10" fill="${turuncu}" ${sw}/>
    <circle cx="50" cy="38" r="22" fill="${turuncu}" ${sw}/>
    <path d="M18 18q32-16 64 0l-6 6H24z" fill="${mor}" ${sw}/>
    <path d="M66 10q12-10 22-4q-10 2-14 10" fill="${pembe}" ${sw}/>
    <circle cx="42" cy="38" r="5" fill="${beyaz}" stroke="${K}" stroke-width="2.5"/><circle cx="58" cy="38" r="5" fill="${beyaz}" stroke="${K}" stroke-width="2.5"/>
    <circle cx="43" cy="39" r="2.5" fill="${K}"/><circle cx="59" cy="39" r="2.5" fill="${K}"/>
    <path d="M47 46l3 3 3-3z" fill="${pembe}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M44 52q6 5 12 0M30 46l-10-2M30 50l-10 2M70 46l10-2M70 50l10 2" fill="none" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/>
  </g>`;
  const cizme = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M30 10h30l-2 52 22 10q10 6 6 16H22q-4-2-2-8l10-12z" fill="${kahve}" ${sw}/>
    <path d="M26 10h38v14H26z" fill="${sari}" ${sw}/>
    <path d="M24 86h62" ${sw}/>
    <circle cx="44" cy="44" r="4" fill="${sari}" ${sw}/>
  </g>`;
  const cuval = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M30 34q-18 18-12 44q4 12 32 12t32-12q6-26-12-44z" fill="#d9b382" ${sw}/>
    <path d="M30 34q20 6 40 0" fill="none" ${sw}/>
    <path d="M36 32q-6-14 4-22M48 30q2-18 8-22M60 32q10-14 2-24" fill="none" stroke="#34c768" stroke-width="5" stroke-linecap="round"/>
    <path d="M56 34l14-26q6 2 6 8l-14 22z" fill="${turuncu}" ${sw}/>
    <path d="M40 60q10 6 20 0" fill="none" stroke="${kahve}" stroke-width="3" stroke-linecap="round"/>
  </g>`;
  const tac = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M14 74l-4-46 22 18 18-30 18 30 22-18-4 46z" fill="${sari}" ${sw}/>
    <path d="M14 74h72v12H14z" fill="${sari}" ${sw}/>
    <circle cx="32" cy="60" r="5" fill="${pembe}" ${sw}/><circle cx="50" cy="56" r="6" fill="#2ad1c9" ${sw}/><circle cx="68" cy="60" r="5" fill="${pembe}" ${sw}/>
  </g>`;
  const sato = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M10 40h20v50H10zM70 40h20v50H70z" fill="#efedf6" ${sw}/>
    <path d="M30 50h40v40H30z" fill="#efedf6" ${sw}/>
    <path d="M6 42l14-26 14 26zM66 42l14-26 14 26z" fill="${mor}" ${sw}/>
    <path d="M30 50v-8h8v8h8v-8h8v8h8v-8h8v8" fill="none" ${sw}/>
    <path d="M42 90V72a8 8 0 0 1 16 0v18z" fill="${kahve}" ${sw}/>
    <path d="M16 56h8v10h-8zM76 56h8v10h-8z" fill="${sari}" ${sw}/>
    <path d="M20 16V4l10 4-10 4" fill="${pembe}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  </g>`;
  const tavsan = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M38 34q-8-30 2-30t6 30M58 34q4-30 14-28t-6 30" fill="${beyaz}" ${sw}/>
    <path d="M40 30q-2-14 2-20M62 30q4-14 8-18" stroke="#ffb3d6" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="52" cy="70" rx="28" ry="22" fill="${beyaz}" ${sw}/>
    <circle cx="52" cy="44" r="18" fill="${beyaz}" ${sw}/>
    <circle cx="45" cy="42" r="3" fill="${K}"/><circle cx="59" cy="42" r="3" fill="${K}"/>
    <path d="M49 50l3 3 3-3z" fill="${pembe}"/>
    <circle cx="80" cy="74" r="7" fill="${beyaz}" ${sw}/>
  </g>`;
  window.ART.kedi = {
    kapak: svg("0 0 360 200", `
      <path d="M0 146q60-26 120-8t120-6 120 4V200H0z" fill="#34c768" stroke="${K}" stroke-width="4"/>
      <path d="M0 176q90-14 180 0t180-6V200H0z" fill="#2ad1c9" stroke="${K}" stroke-width="4"/>
      <path d="M40 186q10-6 20 0M200 190q10-6 20 0" fill="none" stroke="${beyaz}" stroke-width="4" stroke-linecap="round"/>
      ${sato(232, 22, 1.15)}
      ${cuval(132, 92, 0.7)}
      ${kedi(10, 44, 1.2)}
    `, "Çizmeli, şapkalı kedi; yanında havuç ve marul dolu çuval, arkada tepedeki şato ve ırmak."),
    cikartmalar: [
      svg("0 0 100 100", kedi(), "Çizmeli Kedi"),
      svg("0 0 100 100", cizme(), "Çizme"),
      svg("0 0 100 100", cuval(), "Sebze dolu çuval"),
      svg("0 0 100 100", sato(), "Şato"),
      svg("0 0 100 100", tavsan(), "Tavşan"),
      svg("0 0 100 100", tac(), "Kralın tacı"),
    ],
  };

  // ================= Göründüğü Gibi Boş Değil (figür yok: şehir, gökyüzü, nesneler) =================
  const kopru = (x = 0, y = 0, s = 1, c = K) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M4 66h92" stroke="${K}" stroke-width="8"/><path d="M4 66h92" stroke="${kirmizi}" stroke-width="4"/>
    <path d="M24 86V20M76 86V20" stroke="${c}" stroke-width="7" stroke-linecap="round"/>
    <path d="M4 40q20 30 20 0q26 40 52 0q0 30 20 0" fill="none" stroke="${c}" stroke-width="3"/>
    <path d="M34 66V48M44 66V56M56 66V56M66 66V48" stroke="${c}" stroke-width="2"/>
    <path d="M0 86q12-6 25 0t25 0 25 0 25 0" fill="none" stroke="#2ad1c9" stroke-width="5" stroke-linecap="round"/>
  </g>`;
  const ince = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="50" cy="88" rx="30" ry="7" fill="${beyaz}" ${sw}/>
    <path d="M34 22h32q-2 18-8 26q6 10 6 30H36q0-20 6-30q-6-8-8-26z" fill="#c23a1c" stroke="${K}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M34 22h32" ${sw}/>
    <path d="M40 30h20" stroke="#ffb38f" stroke-width="3" stroke-linecap="round"/>
    <path d="M42 14q-4-6 2-10M56 14q-4-6 2-10" fill="none" stroke="${beyaz}" stroke-width="3" stroke-linecap="round"/>
  </g>`;
  const gezegen = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <circle cx="50" cy="50" r="24" fill="${pembe}" ${sw}/>
    <path d="M34 42q16 6 34-2M32 56q18 4 36-2" fill="none" stroke="#ffb3d6" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="50" cy="52" rx="44" ry="11" fill="none" stroke="${K}" stroke-width="8" transform="rotate(-16 50 52)"/>
    <ellipse cx="50" cy="52" rx="44" ry="11" fill="none" stroke="${sari}" stroke-width="4" transform="rotate(-16 50 52)"/>
    <path d="M14 18l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1zM84 80l2 4 4 1-3 2 1 4-4-2-4 2 1-4-3-2 4-1z" fill="${beyaz}" stroke="${K}" stroke-width="2"/>
  </g>`;
  const yali = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M10 40h80v38H10z" fill="#ffd9b3" ${sw}/>
    <path d="M4 42L50 14l46 28z" fill="${kirmizi}" ${sw}/>
    <path d="M20 50h12v14H20zM44 50h12v14H44zM68 50h12v14H68z" fill="#bfe8ff" ${sw}/>
    <path d="M6 78h88v8H6z" fill="${kahve}" ${sw}/>
    <path d="M0 94q12-6 25 0t25 0 25 0 25 0" fill="none" stroke="#2ad1c9" stroke-width="5" stroke-linecap="round"/>
  </g>`;
  const tezgah = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M10 30h80l-6 14H16z" fill="${kirmizi}" ${sw}/>
    <path d="M24 30l-4 14M40 30l-2 14M60 30l2 14M76 30l4 14" stroke="${beyaz}" stroke-width="4"/>
    <path d="M18 44v44M82 44v44" ${sw}/>
    <rect x="12" y="62" width="76" height="12" rx="3" fill="${kahve}" ${sw}/>
    <circle cx="28" cy="56" r="7" fill="${kirmizi}" ${sw}/><circle cx="44" cy="56" r="7" fill="${turuncu}" ${sw}/><circle cx="60" cy="56" r="7" fill="#a7f070" ${sw}/><circle cx="74" cy="56" r="6" fill="${sari}" ${sw}/>
  </g>`;
  const siluet = `<path d="M0 132h20v-18h14v-26h10v26h16v-12h18v12h12v-34l8-10 8 10v34h18v-20h22v-14h4v14h12v20h16v-30a16 16 0 0 1 32 0v30h14v-44l4-10 4 10v44h20v-16h18v-22h14v22h16v-8h22v8h12v38H0z" fill="#3a2f80" stroke="${K}" stroke-width="3"/>
    <path d="M44 100h6v6h-6zM82 96h6v6h-6zM118 104h6v6h-6zM196 102h6v6h-6zM244 96h6v6h-6zM302 104h6v6h-6z" fill="${sari}"/>`;

  window.ART.gorundugu = {
    kapak: svg("0 0 360 200", `
      <rect x="0" y="0" width="360" height="200" rx="0" fill="#2a2063"/>
      <circle cx="40" cy="26" r="3" fill="${beyaz}"/><circle cx="96" cy="14" r="2.5" fill="${sari}"/><circle cx="150" cy="34" r="3" fill="${beyaz}"/><circle cx="214" cy="12" r="2.5" fill="${beyaz}"/><circle cx="268" cy="30" r="3" fill="${sari}"/><circle cx="330" cy="16" r="2.5" fill="${beyaz}"/>
      ${gezegen(286, -6, 0.62)}
      ${siluet}
      <path d="M0 170q45-10 90 0t90 0 90 0 90 0V200H0z" fill="#2ad1c9" stroke="${K}" stroke-width="4"/>
      ${kopru(118, 98, 1.25, "#ece9f4")}
      ${ince(8, 104, 0.95)}
    `, "Gece İstanbul: ışıkları yanan şehir silueti, Boğaz köprüsü, yıldızlar ve halkalı bir gezegen; önde buharı tüten çay bardağı."),
    cikartmalar: [
      svg("0 0 100 100", ince(), "Çay bardağı"),
      svg("0 0 100 100", kopru(), "Boğaz köprüsü"),
      svg("0 0 100 100", tezgah(), "Pazar tezgâhı"),
      svg("0 0 100 100", gezegen(), "Gezegen ve yıldızlar"),
      svg("0 0 100 100", yali(), "Yalı"),
      svg("0 0 100 100", ev(), "Köy evi"),
    ],
  };
})();
