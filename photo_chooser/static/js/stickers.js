/* ══════════════════════════════════════════════════════
   Photo Studio – travel stickers (flat SVG, drawn in the album theme's colours)

   Each sticker: { n: label, ar: height / width, svg(p, o) } where p = palette
   { A: accent, B: 2nd accent, C: 3rd colour, D: dark (text), W: white } and
   o = { word, year } for the stickers that carry text. No network needed.
══════════════════════════════════════════════════════ */
(function () {
  const S = (vb, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`;
  const FONT = `font-family="Bahnschrift, 'Arial Narrow', Arial, sans-serif" font-weight="700"`;
  const esc = t => String(t || "").replace(/[<&>"]/g, c => ({ "<": "&lt;", "&": "&amp;", ">": "&gt;", '"': "&quot;" }[c]));
  const GLASS = "#bfe3ef", TYRE = "#2b2b2b";

  const STICKERS = {
    van: { n: "Van", ar: 70 / 120, svg: p => S("0 0 120 70",
      `<rect x="6" y="6" width="108" height="48" rx="15" fill="${p.A}"/>` +
      `<path d="M6 32h108v8a15 15 0 0 1-15 15H21A15 15 0 0 1 6 40z" fill="${p.W}"/>` +
      `<path d="M6 32h108" stroke="${p.D}" stroke-opacity=".25" stroke-width="1.5"/>` +
      `<rect x="16" y="13" width="20" height="14" rx="3" fill="${GLASS}"/><rect x="41" y="13" width="20" height="14" rx="3" fill="${GLASS}"/>` +
      `<rect x="66" y="13" width="18" height="14" rx="3" fill="${GLASS}"/><path d="M90 13h12a8 8 0 0 1 8 8v6H90z" fill="${GLASS}"/>` +
      `<circle cx="104" cy="40" r="5" fill="${p.W}" stroke="${p.D}" stroke-width="1.6"/><path d="M101.5 38l2.5 5 2.5-5" fill="none" stroke="${p.D}" stroke-width="1.3"/>` +
      `<rect x="2" y="50" width="12" height="5" rx="2" fill="#9aa0a6"/><rect x="106" y="50" width="12" height="5" rx="2" fill="#9aa0a6"/>` +
      `<circle cx="30" cy="57" r="11" fill="${TYRE}"/><circle cx="30" cy="57" r="4.5" fill="#d7d7d7"/>` +
      `<circle cx="92" cy="57" r="11" fill="${TYRE}"/><circle cx="92" cy="57" r="4.5" fill="#d7d7d7"/>`) },
    car: { n: "Voiture", ar: 60 / 120, svg: p => S("0 0 120 60",
      `<path d="M10 40c0-8 4-12 12-13l14-2 12-13c3-3 6-4 10-4h22c5 0 8 2 11 5l11 12 9 2c6 1 9 5 9 11v6H10z" fill="${p.A}"/>` +
      `<path d="M50 14h12v12H40zM67 14h13c3 0 5 1 7 3l8 9H67z" fill="${GLASS}"/>` +
      `<rect x="8" y="40" width="104" height="8" rx="3" fill="${p.D}" opacity=".85"/>` +
      `<circle cx="32" cy="48" r="10" fill="${TYRE}"/><circle cx="32" cy="48" r="4" fill="#d7d7d7"/>` +
      `<circle cx="90" cy="48" r="10" fill="${TYRE}"/><circle cx="90" cy="48" r="4" fill="#d7d7d7"/>` +
      `<rect x="102" y="31" width="7" height="4" rx="2" fill="${p.C}"/>`) },
    plane: { n: "Avion", ar: 1, svg: p => S("0 0 100 100",
      `<path d="M50 6c4 0 6 5 6 10v22l34 20v9l-34-10v19l10 8v7l-16-5-16 5v-7l10-8V57l-34 10v-9l34-20V16c0-5 2-10 6-10z" fill="${p.A}"/>` +
      `<path d="M50 10c2 0 3 3 3 6v20" stroke="${p.W}" stroke-opacity=".5" stroke-width="2" fill="none"/>`) },
    route: { n: "Itinéraire", ar: 60 / 200, svg: p => S("0 0 200 60",
      `<path d="M14 46C50 50 60 14 100 22s56 24 78-6" fill="none" stroke="${p.D}" stroke-width="2.6" stroke-dasharray="7 6" stroke-linecap="round"/>` +
      `<circle cx="14" cy="46" r="6" fill="${p.W}" stroke="${p.D}" stroke-width="2.6"/>` +
      `<path d="M182 2c-7 0-12 5-12 12 0 9 12 20 12 20s12-11 12-20c0-7-5-12-12-12z" fill="${p.A}"/><circle cx="182" cy="14" r="4.5" fill="${p.W}"/>` +
      `<g transform="translate(92 6) rotate(28)"><path d="M10 0c1.5 0 2 2 2 4v7l11 7v3l-11-3v6l3 3v2l-5-1.5L5 29v-2l3-3v-6l-11 3v-3l11-7V4c0-2 .5-4 2-4z" fill="${p.B}"/></g>`) },
    pin: { n: "Repère", ar: 1.3, svg: p => S("0 0 60 78",
      `<path d="M30 2C15 2 4 13 4 28c0 20 26 48 26 48s26-28 26-48C56 13 45 2 30 2z" fill="${p.A}"/><circle cx="30" cy="28" r="10" fill="${p.W}"/>`) },
    sun: { n: "Soleil", ar: 1, svg: p => S("0 0 100 100",
      Array.from({ length: 12 }, (_, i) => `<rect x="47" y="4" width="6" height="16" rx="3" fill="${p.C}" transform="rotate(${i * 30} 50 50)"/>`).join("") +
      `<circle cx="50" cy="50" r="24" fill="${p.C}"/>`) },
    sunset: { n: "Coucher rétro", ar: 60 / 100, svg: p => S("0 0 100 60",
      `<defs><clipPath id="c"><circle cx="50" cy="56" r="44"/></clipPath></defs>` +
      `<g clip-path="url(#c)"><rect x="0" y="0" width="100" height="60" fill="${p.C}"/><rect x="0" y="28" width="100" height="32" fill="${p.A}"/>` +
      `<rect x="0" y="31" width="100" height="3" fill="${p.W}"/><rect x="0" y="39" width="100" height="4" fill="${p.W}"/><rect x="0" y="48" width="100" height="5" fill="${p.W}"/></g>` +
      `<rect x="2" y="56" width="96" height="4" rx="2" fill="${p.B}"/>`) },
    palm: { n: "Palmier", ar: 1.15, svg: () => S("0 0 100 115",
      `<path d="M52 40c-4 22-2 48 6 72h-12c-6-24-6-50-2-72z" fill="#9a6a3a"/>` +
      `<path d="M50 38C36 20 14 20 4 34c16-6 30-2 44 8zM50 38c10-20 32-26 46-14-16 0-32 6-42 18zM50 38C48 18 38 6 22 4c12 10 18 22 24 36zM50 38c16-6 36 2 44 20-14-10-30-12-42-14zM50 38C34 40 18 54 16 72c8-14 20-24 34-30z" fill="#2f9e6e"/>` +
      `<circle cx="46" cy="44" r="5" fill="#7a4a24"/><circle cx="55" cy="45" r="5" fill="#7a4a24"/>`) },
    mountain: { n: "Montagne", ar: 1, svg: p => S("0 0 100 100",
      `<circle cx="50" cy="50" r="46" fill="${p.B}"/><circle cx="68" cy="32" r="9" fill="${p.C}"/>` +
      `<path d="M8 72l26-34 14 18 12-14 32 30a46 46 0 0 1-84 0z" fill="${p.W}"/>` +
      `<path d="M34 38l8 10-6-2-4 5-4-5z" fill="${p.B}" opacity=".35"/>` +
      `<circle cx="50" cy="50" r="46" fill="none" stroke="${p.W}" stroke-width="3" stroke-dasharray="2 5" opacity=".9"/>`) },
    compass: { n: "Boussole", ar: 1, svg: p => S("0 0 100 100",
      `<circle cx="50" cy="50" r="44" fill="${p.W}" stroke="${p.D}" stroke-width="5"/><circle cx="50" cy="50" r="35" fill="none" stroke="${p.D}" stroke-width="1.2" stroke-dasharray="1.5 4"/>` +
      `<path d="M50 16l9 34H41z" fill="${p.A}"/><path d="M50 84l-9-34h18z" fill="${p.D}"/><circle cx="50" cy="50" r="5" fill="${p.W}" stroke="${p.D}" stroke-width="2"/>` +
      `<text x="50" y="13" text-anchor="middle" font-size="9" ${FONT} fill="${p.D}">N</text>`) },
    camera: { n: "Appareil photo", ar: 0.75, svg: p => S("0 0 100 75",
      `<path d="M30 12l6-9h28l6 9h18c5 0 9 4 9 9v42c0 5-4 9-9 9H12c-5 0-9-4-9-9V21c0-5 4-9 9-9z" fill="${p.D}"/>` +
      `<rect x="3" y="26" width="94" height="22" fill="${p.A}"/>` +
      `<circle cx="50" cy="42" r="21" fill="${p.W}"/><circle cx="50" cy="42" r="15" fill="${p.D}"/><circle cx="50" cy="42" r="8" fill="#4a6a8a"/><circle cx="46" cy="38" r="3" fill="${p.W}" opacity=".8"/>` +
      `<rect x="78" y="16" width="10" height="6" rx="2" fill="${p.C}"/>`) },
    suitcase: { n: "Valise", ar: 1.05, svg: p => S("0 0 100 105",
      `<path d="M36 20V10c0-4 3-7 7-7h14c4 0 7 3 7 7v10" fill="none" stroke="${p.D}" stroke-width="6"/>` +
      `<rect x="8" y="20" width="84" height="74" rx="10" fill="${p.A}"/>` +
      `<rect x="26" y="20" width="8" height="74" fill="${p.D}" opacity=".25"/><rect x="66" y="20" width="8" height="74" fill="${p.D}" opacity=".25"/>` +
      `<circle cx="40" cy="48" r="10" fill="${p.C}"/><rect x="52" y="60" width="26" height="14" rx="3" fill="${p.W}" transform="rotate(-8 65 67)"/>` +
      `<circle cx="24" cy="98" r="5" fill="${TYRE}"/><circle cx="76" cy="98" r="5" fill="${TYRE}"/>`) },
    ticket: { n: "Billet", ar: 50 / 120, svg: (p, o) => S("0 0 120 50",
      `<path d="M4 2h112v16a7 7 0 0 0 0 14v16H4V32a7 7 0 0 0 0-14z" fill="${p.A}"/>` +
      `<path d="M86 4v42" stroke="${p.W}" stroke-width="1.5" stroke-dasharray="3 3"/>` +
      `<text x="12" y="21" font-size="11" ${FONT} fill="${p.W}" letter-spacing="1">BOARDING PASS</text>` +
      `<text x="12" y="38" font-size="10" ${FONT} fill="${p.W}" opacity=".85">${esc((o.word || "VOYAGE").slice(0, 14))}</text>` +
      `<g transform="translate(94 15) scale(.7)"><path d="M14 0c2 0 3 3 3 6v10l15 9v4l-15-4v8l4 4v3l-7-2-7 2v-3l4-4v-8L-4 29v-4l15-9V6c0-3 1-6 3-6z" fill="${p.W}"/></g>`) },
    postmark: { n: "Tampon de poste", ar: 1, svg: (p, o) => S("0 0 120 100",
      `<circle cx="45" cy="50" r="43" fill="${p.W}" fill-opacity=".85"/>` +
      `<g fill="none" stroke="${p.D}" stroke-opacity=".8"><circle cx="45" cy="50" r="40" stroke-width="3"/><circle cx="45" cy="50" r="28" stroke-width="1.5"/>` +
      `<path d="M88 30c8 4 16 4 28 0M88 42c8 4 16 4 28 0M88 54c8 4 16 4 28 0M88 66c8 4 16 4 28 0" stroke-width="3"/></g>` +
      `<defs><path id="r" d="M45 50m-34 0a34 34 0 1 1 68 0a34 34 0 1 1-68 0"/></defs>` +
      `<text font-size="9" ${FONT} fill="${p.D}" fill-opacity=".8" letter-spacing="2"><textPath href="#r" startOffset="4%">${esc((o.word || "VOYAGE").toUpperCase().slice(0, 16))} ★ ${esc(o.year || "")} ★</textPath></text>` +
      `<text x="45" y="56" text-anchor="middle" font-size="17" ${FONT} fill="${p.D}" fill-opacity=".8">${esc(o.year || "★")}</text>`) },
    stamp: { n: "Timbre", ar: 1.2, svg: p => S("0 0 84 100",
      `<defs><mask id="m"><rect width="84" height="100" fill="#fff"/>` +
      Array.from({ length: 9 }, (_, i) => `<circle cx="${6 + i * 9}" cy="0" r="3.2" fill="#000"/><circle cx="${6 + i * 9}" cy="100" r="3.2" fill="#000"/>`).join("") +
      Array.from({ length: 11 }, (_, i) => `<circle cx="0" cy="${5 + i * 9}" r="3.2" fill="#000"/><circle cx="84" cy="${5 + i * 9}" r="3.2" fill="#000"/>`).join("") +
      `</mask></defs><rect width="84" height="100" fill="${p.W}" mask="url(#m)"/>` +
      `<rect x="9" y="9" width="66" height="70" fill="${p.B}"/><circle cx="58" cy="26" r="8" fill="${p.C}"/><path d="M9 70l20-26 12 14 10-10 24 22v9H9z" fill="${p.W}" opacity=".9"/>` +
      `<text x="42" y="93" text-anchor="middle" font-size="9" ${FONT} fill="${p.D}">1,50 €</text>`) },
    burst: { n: "Badge", ar: 1, svg: (p, o) => {
      const pts = Array.from({ length: 32 }, (_, i) => { const r = i % 2 ? 41 : 48, t = i / 32 * Math.PI * 2; return `${(50 + r * Math.cos(t)).toFixed(1)},${(50 + r * Math.sin(t)).toFixed(1)}`; }).join(" ");
      const w = esc((o.word || "ROAD TRIP").toUpperCase()).split(" ");
      return S("0 0 100 100", `<polygon points="${pts}" fill="${p.C}"/><circle cx="50" cy="50" r="35" fill="none" stroke="${p.D}" stroke-width="1.5" stroke-dasharray="3 3"/>` +
        `<g transform="rotate(-10 50 50)">` + w.slice(0, 2).map((x, i) => `<text x="50" y="${(w.length > 1 ? 47 : 56) + i * 17}" text-anchor="middle" font-size="${x.length > 6 ? 14 : 17}" ${FONT} fill="${p.D}">${x}</text>`).join("") +
        (o.year ? `<text x="50" y="${w.length > 1 ? 76 : 72}" text-anchor="middle" font-size="9" ${FONT} fill="${p.D}">${esc(o.year)}</text>` : "") + `</g>`);
    } },
    heart: { n: "Cœur", ar: .9, svg: p => S("0 0 100 90", `<path d="M50 86S4 58 4 28C4 13 15 4 28 4c10 0 17 6 22 14C55 10 62 4 72 4c13 0 24 9 24 24 0 30-46 58-46 58z" fill="${p.A}"/>`) },
    wave: { n: "Vague", ar: .5, svg: p => S("0 0 100 50",
      `<path d="M2 34c10-14 22-14 32 0s22 14 32 0 22-14 32 0" fill="none" stroke="${p.B}" stroke-width="6" stroke-linecap="round"/>` +
      `<path d="M2 18c10-14 22-14 32 0s22 14 32 0 22-14 32 0" fill="none" stroke="${p.B}" stroke-width="6" stroke-linecap="round" opacity=".5"/>`) },
    arrow: { n: "Flèche", ar: .6, svg: p => S("0 0 100 60",
      `<path d="M6 50C24 14 58 6 86 20" fill="none" stroke="${p.D}" stroke-width="3.5" stroke-dasharray="7 6" stroke-linecap="round"/>` +
      `<path d="M74 8l16 12-18 8" fill="none" stroke="${p.D}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`) },
    tape: { n: "Washi tape", ar: 26 / 100, svg: p => S("0 0 100 26",
      `<path d="M0 0l3 4-3 4 3 4-3 4 3 5-3 5h100l-3-5 3-5-3-4 3-4-3-4 3-4z" fill="${p.A}" fill-opacity=".82"/>` +
      `<path d="M0 0h100v26H0z" fill="none"/>` +
      Array.from({ length: 9 }, (_, i) => `<rect x="${8 + i * 10}" y="0" width="4" height="26" fill="${p.W}" opacity=".22"/>`).join("")) },
    // ── parties & family ──
    balloon: { n: "Ballon", cat: "Fête", ar: 1.4, svg: p => S("0 0 70 98",
      `<path d="M35 62c2 8-6 12-2 20s-4 10 0 14" fill="none" stroke="${p.D}" stroke-width="1.6" stroke-opacity=".7"/>` +
      `<ellipse cx="35" cy="32" rx="27" ry="31" fill="${p.A}"/><path d="M31 62h8l-4 5z" fill="${p.A}"/>` +
      `<ellipse cx="25" cy="20" rx="6" ry="10" fill="${p.W}" opacity=".35" transform="rotate(-25 25 20)"/>`) },
    gift: { n: "Cadeau", cat: "Fête", ar: 1, svg: p => S("0 0 100 100",
      `<rect x="16" y="44" width="68" height="48" rx="4" fill="${p.A}"/><rect x="10" y="32" width="80" height="16" rx="4" fill="${p.A}"/>` +
      `<rect x="10" y="44" width="80" height="4" fill="${p.D}" opacity=".15"/><rect x="45" y="32" width="10" height="60" fill="${p.C}"/>` +
      `<path d="M50 32c-6-14-26-18-24-6 1 6 14 6 24 6zM50 32c6-14 26-18 24-6-1 6-14 6-24 6z" fill="${p.C}"/>`) },
    cake: { n: "Gâteau", cat: "Fête", ar: 1, svg: p => S("0 0 100 100",
      `<rect x="40" y="10" width="5" height="18" rx="2" fill="${p.B}"/><rect x="55" y="10" width="5" height="18" rx="2" fill="${p.B}"/>` +
      `<ellipse cx="42.5" cy="7" rx="3" ry="5" fill="#ffb300"/><ellipse cx="57.5" cy="7" rx="3" ry="5" fill="#ffb300"/>` +
      `<rect x="26" y="28" width="48" height="24" rx="5" fill="${p.C}"/><rect x="14" y="50" width="72" height="34" rx="6" fill="${p.A}"/>` +
      `<path d="M14 58c6 8 12 8 18 0s12 8 18 0 12 8 18 0 12 8 18 0V54H14z" fill="${p.W}"/><rect x="8" y="84" width="84" height="6" rx="3" fill="${p.D}" opacity=".8"/>`) },
    sparkle: { n: "Étincelles", cat: "Fête", ar: 1, svg: p => S("0 0 100 100",
      `<path d="M46 8l7 27 27 7-27 7-7 27-7-27-27-7 27-7z" fill="${p.C}"/><path d="M78 58l3 11 11 3-11 3-3 11-3-11-11-3 11-3z" fill="${p.A}"/>` +
      `<path d="M20 64l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" fill="${p.B}"/>`) },
    star: { n: "Étoile", cat: "Fête", ar: 1, svg: p => S("0 0 100 100",
      `<polygon points="50,6 62,36 95,38 70,59 78,92 50,74 22,92 30,59 5,38 38,36" fill="${p.C}" stroke="${p.D}" stroke-opacity=".15" stroke-width="2" stroke-linejoin="round"/>`) },
    crown: { n: "Couronne", cat: "Fête", ar: .75, svg: p => S("0 0 100 75",
      `<path d="M8 22l20 18 22-32 22 32 20-18-8 46H16z" fill="${p.C}"/><rect x="16" y="62" width="68" height="8" rx="2" fill="${p.A}"/>` +
      `<circle cx="8" cy="20" r="5" fill="${p.C}"/><circle cx="50" cy="7" r="5" fill="${p.C}"/><circle cx="92" cy="20" r="5" fill="${p.C}"/>`) },
    rings: { n: "Alliances", cat: "Fête", ar: .8, svg: p => S("0 0 100 80",
      `<circle cx="38" cy="48" r="24" fill="none" stroke="${p.C}" stroke-width="7"/><circle cx="62" cy="48" r="24" fill="none" stroke="${p.C}" stroke-width="7" opacity=".9"/>` +
      `<path d="M30 14l8-10 8 10-8 8z" fill="${p.W}" stroke="${p.B}" stroke-width="2"/>`) },
    // ── nature & seasons ──
    cloud: { n: "Nuage", cat: "Nature", ar: .62, svg: p => S("0 0 100 62",
      `<path d="M24 56a18 18 0 0 1-2-36 24 24 0 0 1 45-6 17 17 0 0 1 13 30 12 12 0 0 1-4 12z" fill="${p.W}" stroke="${p.B}" stroke-width="3"/>`) },
    rainbow: { n: "Arc-en-ciel", cat: "Nature", ar: .6, svg: p => S("0 0 100 60",
      `<g fill="none" stroke-width="7"><path d="M12 54a38 38 0 0 1 76 0" stroke="${p.A}"/><path d="M20 54a30 30 0 0 1 60 0" stroke="${p.C}"/><path d="M28 54a22 22 0 0 1 44 0" stroke="${p.B}"/></g>` +
      `<circle cx="14" cy="52" r="8" fill="${p.W}"/><circle cx="22" cy="54" r="6" fill="${p.W}"/><circle cx="86" cy="52" r="8" fill="${p.W}"/><circle cx="78" cy="54" r="6" fill="${p.W}"/>`) },
    moon: { n: "Lune", cat: "Nature", ar: 1, svg: p => S("0 0 100 100",
      `<path d="M62 10a40 40 0 1 0 28 62A34 34 0 0 1 62 10z" fill="${p.C}"/>` +
      `<path d="M78 20l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="${p.C}"/><path d="M88 44l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="${p.C}"/>`) },
    flower: { n: "Fleur", cat: "Nature", ar: 1, svg: p => S("0 0 100 100",
      Array.from({ length: 6 }, (_, i) => `<ellipse cx="50" cy="27" rx="13" ry="22" fill="${p.A}" transform="rotate(${i * 60} 50 50)"/>`).join("") +
      `<circle cx="50" cy="50" r="13" fill="${p.C}"/>`) },
    leaf: { n: "Branche", cat: "Nature", ar: 1.2, svg: () => S("0 0 80 96",
      `<path d="M40 94C38 64 42 34 52 4" fill="none" stroke="#5b7f4f" stroke-width="3" stroke-linecap="round"/>` +
      [[44, 70, -50], [40, 52, 40], [46, 38, -45], [44, 22, 40], [50, 12, -40]].map(([x, y, r]) =>
        `<ellipse cx="${x + (r < 0 ? -12 : 12)}" cy="${y}" rx="14" ry="6.5" fill="${r < 0 ? "#6a994e" : "#8fb573"}" transform="rotate(${r} ${x} ${y})"/>`).join("")) },
    tree: { n: "Sapin", cat: "Nature", ar: 1.15, svg: p => S("0 0 90 104",
      `<rect x="39" y="86" width="12" height="16" fill="#7a4a24"/><path d="M45 8l26 32H58l20 24H62l20 24H8l20-24H12l20-24H19z" fill="#2f7d4f"/>` +
      `<circle cx="34" cy="52" r="4" fill="${p.A}"/><circle cx="58" cy="66" r="4" fill="${p.B}"/><circle cx="40" cy="78" r="4" fill="${p.C}"/><circle cx="54" cy="38" r="3.5" fill="${p.A}"/>` +
      `<polygon points="45,0 48,7 55,7 49,11 51,18 45,14 39,18 41,11 35,7 42,7" fill="${p.C}"/>`) },
    snowflake: { n: "Flocon", cat: "Nature", ar: 1, svg: p => S("0 0 100 100",
      `<g stroke="${p.B}" stroke-width="5" stroke-linecap="round" fill="none">` +
      Array.from({ length: 6 }, (_, i) => `<g transform="rotate(${i * 60} 50 50)"><path d="M50 50V8M50 22l-9-9M50 22l9-9M50 36l-7-7M50 36l7-7"/></g>`).join("") + `</g>`) },
    anchor: { n: "Ancre", cat: "Nature", ar: 1, svg: p => S("0 0 100 100",
      `<g fill="none" stroke="${p.D}" stroke-width="6" stroke-linecap="round"><circle cx="50" cy="14" r="8"/><path d="M50 22v68M32 36h36M14 60c4 22 20 30 36 30s32-8 36-30"/></g>` +
      `<path d="M8 62l8-10 8 12zM92 62l-8-10-8 12z" fill="${p.D}"/>`) },
  };
  for (const k of ["van", "car", "plane", "route", "pin", "suitcase", "ticket", "postmark", "stamp", "burst", "compass", "camera", "tape"]) STICKERS[k].cat = "Voyage";
  for (const k of ["sun", "sunset", "palm", "mountain", "wave"]) STICKERS[k].cat = "Nature";
  for (const k of ["heart", "arrow"]) STICKERS[k].cat = "Fête";
  window.Stickers = STICKERS;
})();
