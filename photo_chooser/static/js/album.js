/* ══════════════════════════════════════════════════════
   Photo Studio – Album module (photo-book maker)

   One pageEl() draws everything: editor page, thumbnails, preview, the browser
   print and the rasterised print files.
   A look   = theme preset + the user's overrides (album.style) → CSS variables.
   A page   = a layout (or its own geometry once frames were moved: page.geom)
              + items (photos: crop, zoom, effect, rotation) + notes (text blocks)
              + extras (free text / logos / icons); album.overlays repeat on every page.
   A background (colour / image) is set for all pages, left or right ones, or one page.
   Two views: one page, or the open book (two pages side by side).
══════════════════════════════════════════════════════ */
(function () {
  const $ = id => document.getElementById(id);
  const { api, toast } = window.App;

  // bgimg: a CSS background drawn in "em" (1em = 1 % of the page width), so it scales with the page
  const TH = (label, o) => ({ label, bg: "#ffffff", fg: "#222222", muted: "#777777", accent: null, bgimg: null, margin: 4.5, gap: 1, radius: 0,
                              bw: 0, bc: "#ffffff", shadow: false, tilt: 0, fs: 1, upper: false, weight: 400, title: "Georgia", text: "Georgia", ...o });
  // Travel themes: tstyle = how titles look, frame = how photos are framed, decor = stickers placed
  // automatically (washi tape on photos, a badge on the cover, a route on chapter pages…).
  const TRIP = (label, o) => TH(label, { travel: true, ...o });
  const THEMES = {
    roadtrip:  TRIP("Road trip", { bg: "#f6ead3", fg: "#2b2118", muted: "#8a6d4f", accent: "#e2622a", accent2: "#1f8a8a", accent3: "#f2b134",
                                   title: "Bahnschrift", text: "Segoe UI", script: "Segoe Script", weight: 800, upper: true, stretch: "condensed",
                                   tstyle: "banner", frame: "polaroid", tilt: 2.2, shadow: true, margin: 5.5, gap: 3, fs: 1.05,
                                   decor: { tape: true, stickers: ["van", "sunset", "pin", "car", "sun", "suitcase"], cover: "burst", chapter: "route", word: "Road trip" } }),
    carnetroute: TRIP("Carnet de route", { bg: "#fbf7ee", fg: "#2f2a24", muted: "#7d7263", accent: "#c2553d", accent2: "#4a7c8c", accent3: "#e8b04a",
                                   title: "Ink Free", text: "Candara", script: "Ink Free", weight: 700, tstyle: "script", bw: .9, bc: "#ffffff", shadow: true,
                                   tilt: 1.6, margin: 5, gap: 2.6, fs: 1.05,
                                   decor: { tape: true, stickers: ["stamp", "ticket", "plane", "compass", "camera", "postmark"], cover: "postmark", chapter: "route", word: "Carnet de voyage" } }),
    passeport: TRIP("Passeport", { bg: "#1d2a44", fg: "#f4ecd8", muted: "#b9b19f", accent: "#d9b45a", accent2: "#c8553d", accent3: "#e9d9a8",
                                   title: "Bahnschrift", text: "Segoe UI", script: "Segoe Script", weight: 700, upper: true, tls: .12, tstyle: "stamp",
                                   bw: .5, bc: "#f4ecd8", margin: 4.5, gap: 1.8,
                                   decor: { stickers: ["postmark", "plane", "ticket", "stamp"], cover: "postmark", chapter: "route", word: "Passeport", rate: .6 } }),
    summer:    TRIP("Summer", { bg: "#fffaf2", fg: "#0f3d4a", muted: "#5f8a94", accent: "#ff7a59", accent2: "#1fb5b5", accent3: "#ffd166",
                                title: "Segoe Script", text: "Trebuchet MS", script: "Segoe Script", weight: 700, tstyle: "script", radius: 1.6, margin: 4.5, gap: 1.8, fs: 1.05,
                                decor: { stickers: ["palm", "sun", "wave", "sunset", "heart"], cover: "sun", chapter: "wave", word: "Summer", rate: .55 } }),
    aventure:  TRIP("Aventure", { bg: "#eef0e6", fg: "#1e2b22", muted: "#66705f", accent: "#d9822b", accent2: "#3f6b52", accent3: "#f2c14e",
                                  title: "Bahnschrift", text: "Corbel", script: "Ink Free", weight: 800, upper: true, stretch: "condensed", tls: .04, tstyle: "label",
                                  bw: .35, bc: "#1e2b22", margin: 4.2, gap: 1.6,
                                  decor: { stickers: ["mountain", "compass", "pin", "car", "sun"], cover: "mountain", chapter: "route", word: "Aventure", rate: .5 } }),
    postcard:  TRIP("Carte postale", { bg: "#fbf5e9", fg: "#23324a", muted: "#6d7686", accent: "#c8102e", accent2: "#1f3f8f", accent3: "#f2b134",
                                       title: "Impact", text: "Segoe UI", script: "Segoe Script", weight: 400, upper: true, tstyle: "postcard", bw: 1, bc: "#ffffff",
                                       shadow: true, margin: 6, gap: 2.4, pagedeco: { style: "airmail", w: .28, inset: 0 },
                                       decor: { stickers: ["stamp", "postmark", "plane"], cover: "stamp", chapter: "postmark", word: "Greetings from", rate: .45 } }),
    citytrip:  TRIP("City trip", { bg: "#ffffff", fg: "#111111", muted: "#6b6b6b", accent: "#ffcc00", accent2: "#111111", accent3: "#ff5a5f",
                                   title: "Bahnschrift", text: "Segoe UI", script: "Segoe Script", weight: 800, upper: true, tstyle: "label", margin: 3.5, gap: 1.2,
                                   decor: { tape: true, stickers: ["camera", "pin", "ticket", "arrow"], cover: "burst", chapter: "route", word: "City trip", rate: .45 } }),
    // ── family & parties, elegant, modern (bgdef: the theme's own background; shape: default photo shape) ──
    mariage:   TH("Mariage", { group: "Fêtes et famille", bg: "#fbf8f3", fg: "#3b3631", muted: "#9a8f84", accent: "#b8924a", accent2: "#c9a9a6", accent3: "#e9d9b6",
                               title: "Great Vibes", text: "Cormorant Garamond", script: "Great Vibes", weight: 400, ts: 1.3, fs: 1.1, margin: 7, gap: 2.4,
                               bw: .6, bc: "#ffffff", shadow: true, pagedeco: { style: "double", c: "#b8924a", w: .14, inset: 2.6 },
                               bgdef: { color: "#fbf8f3", pat: { id: "grain", c: "#b8924a", a: .12 } },
                               decor: { stickers: ["rings", "flower", "leaf", "heart"], cover: "rings", chapter: "leaf", word: "Notre mariage", rate: .3 } }),
    bebe:      TH("Bébé", { group: "Fêtes et famille", bg: "#fdf6f9", fg: "#5a4a5e", muted: "#a395a8", accent: "#f2a0bd", accent2: "#8cc3e6", accent3: "#ffe08a",
                            title: "Fredoka", text: "Quicksand", script: "Pacifico", weight: 700, radius: 3, margin: 5.5, gap: 2.6, fs: 1.05,
                            bgdef: { color: "#fdf6f9", pat: { id: "nuagesmotif", c: "#8cc3e6", a: .22, s: 1.1 } },
                            decor: { stickers: ["cloud", "star", "heart", "balloon", "moon", "rainbow"], cover: "rainbow", chapter: "moon", word: "Bébé", rate: .55 } }),
    famille:   TH("Scrapbook", { group: "Fêtes et famille", bg: "#e9dcc4", fg: "#3a2e22", muted: "#7d6a52", accent: "#c2553d", accent2: "#4a7c8c", accent3: "#e8b04a",
                                 title: "Caveat", text: "Kalam", script: "Caveat", weight: 700, ts: 1.15, frame: "polaroid", tilt: 2.4, shadow: true, margin: 5, gap: 3,
                                 bgdef: { color: "#e2cfab", pat: { id: "mouchetis", c: "#6b4a2b", a: .4 } },
                                 decor: { tape: true, stickers: ["heart", "flower", "star", "camera", "sparkle"], cover: "heart", chapter: "flower", word: "Famille", rate: .5 } }),
    anniv:     TH("Anniversaire", { group: "Fêtes et famille", bg: "#ffffff", fg: "#2a2140", muted: "#7a7192", accent: "#ff5c8a", accent2: "#3fb8e8", accent3: "#ffd23f",
                                    title: "Fredoka", text: "Nunito", script: "Pacifico", weight: 700, tstyle: "banner", radius: 1.5, margin: 5, gap: 2,
                                    bgdef: { color: "#ffffff", pat: { id: "confettis", c: "#ff5c8a", a: .55 } },
                                    decor: { stickers: ["balloon", "gift", "cake", "sparkle", "star"], cover: "balloon", chapter: "cake", word: "Joyeux anniversaire", rate: .6 } }),
    noel:      TH("Noël", { group: "Fêtes et famille", bg: "#16402f", fg: "#fbf3e4", muted: "#c9d8c5", accent: "#e0b43a", accent2: "#d2463a", accent3: "#f6e7b4",
                            title: "Dancing Script", text: "Lora", script: "Dancing Script", weight: 700, tstyle: "script", bw: .6, bc: "#fbf3e4", margin: 5, gap: 2,
                            bgdef: { color: "#16402f", pat: { id: "floconsmotif", c: "#ffffff", a: .1, s: 1.2 } },
                            decor: { stickers: ["tree", "gift", "snowflake", "star"], cover: "tree", chapter: "snowflake", word: "Joyeux Noël", rate: .5 } }),
    boheme:    TH("Bohème", { group: "Élégants", bg: "#f3e9dc", fg: "#4a3426", muted: "#9c7f6a", accent: "#c0703f", accent2: "#8a9a5b", accent3: "#e8b974",
                              title: "Cormorant Garamond", text: "Josefin Sans", script: "Allura", weight: 600, upper: true, tls: .14, shape: "arch", margin: 5.5, gap: 2.8,
                              bgdef: { color: "#f3e9dc", pat: { id: "grain", c: "#8a5a3a", a: .18 } },
                              decor: { stickers: ["sun", "leaf", "flower"], cover: "sun", chapter: "leaf", word: "Bohème", rate: .35 } }),
    botanique: TH("Botanique", { group: "Élégants", bg: "#f5f7f1", fg: "#22352a", muted: "#6b7d6f", accent: "#4f7a5a", accent2: "#b5c99a", accent3: "#e9c46a",
                                 title: "Lora", text: "Raleway", script: "Parisienne", weight: 700, radius: .8, margin: 5, gap: 2,
                                 bgdef: { color: "#f5f7f1", pat: { id: "feuillesmotif", c: "#4f7a5a", a: .09, s: 1.4 } },
                                 decor: { stickers: ["leaf", "flower"], cover: "leaf", chapter: "flower", word: "Nature", rate: .35 } }),
    douceur:   TH("Douceur", { group: "Élégants", bg: "#fbf1ee", fg: "#5b4b57", muted: "#9a8a96", accent: "#e39a9a", accent2: "#9dbfd6", accent3: "#f4d6a0",
                              title: "Playfair Display", text: "Quicksand", script: "Sacramento", weight: 400, radius: 2.5, margin: 5.5, gap: 2.4,
                              bgdef: { color: "#fdf6f4", pat: { id: "aquarelle", c: "#e9a6a6", a: .35 } } }),
    editorial: TH("Éditorial", { group: "Modernes", bg: "#ffffff", fg: "#111111", muted: "#777777", accent: "#111111", accent2: "#b0a28a",
                                 title: "Playfair Display", text: "Montserrat", script: "Great Vibes", weight: 900, ts: 1.2, margin: 3, gap: .6, fs: .95 }),
    bloc:      TH("Bloc de couleur", { group: "Modernes", bg: "#fffaf0", fg: "#111111", muted: "#555555", accent: "#ff4f5a", accent2: "#2d6cdf", accent3: "#ffd23f",
                                       title: "Bebas Neue", text: "Montserrat", script: "Pacifico", weight: 400, ts: 1.35, tstyle: "label", margin: 2.5, gap: 1,
                                       bgdef: { color: "#fffaf0", grad: { type: "split", angle: 100, c2: "#ffd23f" } } }),
    retro70:   TH("Rétro 70's", { group: "Modernes", bg: "#f6e7c8", fg: "#4a2c1a", muted: "#8a6a4f", accent: "#e07a2b", accent2: "#b5452a", accent3: "#f2b134",
                                  title: "Righteous", text: "Poppins", script: "Pacifico", weight: 400, tstyle: "banner", radius: 2, margin: 5, gap: 2,
                                  bgdef: { color: "#f6e7c8", pat: { id: "rayons", c: "#e07a2b", a: .08 } },
                                  decor: { stickers: ["sunset", "sun", "flower", "rainbow"], cover: "sunset", chapter: "sun", word: "Good vibes", rate: .4 } }),
    bestof:    TH("Best of", { group: "Modernes", bg: "#111111", fg: "#ffffff", muted: "#a8a8a8", accent: "#ffd23f", accent2: "#ff4f5a", accent3: "#4cc9f0",
                               title: "Anton", text: "Poppins", script: "Pacifico", weight: 400, upper: true, ts: 1.35, tstyle: "label", margin: 3, gap: 1,
                               decor: { stickers: ["sparkle", "star", "heart", "arrow"], cover: "sparkle", chapter: "star", word: "Best of", rate: .35 } }),
    plage:     TH("Plage", { group: "Voyage", travel: true, bg: "#fffaf0", fg: "#0f3d4a", muted: "#5f8a94", accent: "#ff8a5b", accent2: "#20b2aa", accent3: "#ffd166",
                             title: "Pacifico", text: "Nunito", script: "Pacifico", weight: 400, radius: 1.6, margin: 4.5, gap: 2,
                             bgdef: { color: "#fffaf0", pat: { id: "ondes", c: "#20b2aa", a: .12 } },
                             decor: { stickers: ["palm", "sun", "wave", "anchor"], cover: "sun", chapter: "wave", word: "Summer", rate: .5 } }),
    hiver:     TH("Montagne enneigée", { group: "Voyage", travel: true, bg: "#eef3f8", fg: "#1d3042", muted: "#6a8197", accent: "#3d6fa3", accent2: "#9cc3e6", accent3: "#ffffff",
                                         title: "Bebas Neue", text: "Raleway", script: "Satisfy", weight: 400, ts: 1.3, tstyle: "label", margin: 4, gap: 1.4,
                                         bgdef: { color: "#dfeaf4", grad: { type: "linear", angle: 180, c2: "#f6f9fc" }, pat: { id: "neige", c: "#ffffff", a: 1 } },
                                         decor: { stickers: ["mountain", "snowflake", "compass"], cover: "mountain", chapter: "snowflake", word: "Hiver", rate: .45 } }),
    vintage:   TH("Journal vintage", { group: "Voyage", travel: true, bg: "#efe4cf", fg: "#3a2e22", muted: "#7d6b55", accent: "#8b3a2b", accent2: "#4a5d6b", accent3: "#d9b46a",
                                       title: "Special Elite", text: "Libre Baskerville", script: "Satisfy", weight: 400, bw: 1, bc: "#fffaf0", tilt: 1.5, shadow: true, margin: 5, gap: 2.4,
                                       bgdef: { color: "#efe4cf", grad: { type: "vignette", c2: "#6b5a40", a: .35 }, pat: { id: "grain", c: "#6b5a40", a: .2 } },
                                       decor: { stickers: ["stamp", "postmark", "ticket", "compass"], cover: "postmark", chapter: "route", word: "Souvenirs", rate: .45 } }),
    classique: TH("Classique", {}),
    noir:      TH("Noir", { bg: "#0c0c0e", fg: "#f3f3f3", muted: "#9a9aa2", margin: 3.4, gap: 0.6, weight: 200, title: "Segoe UI", text: "Segoe UI" }),
    carnet:    TH("Carnet", { bg: "#f1e7d3", fg: "#3a2f25", muted: "#7a6853", margin: 5, gap: 2.4, bw: 1.1, bc: "#fdfbf6", shadow: true, tilt: 1.3,
                              title: "Segoe Print", text: "Segoe Print" }),
    minimal:   TH("Minimal", { bg: "#fafafa", fg: "#1c1c1c", muted: "#8a8a8a", margin: 8, gap: 2.6, fs: 0.85, upper: true, weight: 300,
                               title: "Segoe UI Light", text: "Segoe UI" }),
    magazine:  TH("Magazine", { fg: "#111111", muted: "#555555", margin: 1.2, gap: 0.5, fs: 1.1, upper: true, weight: 700, title: "Bahnschrift", text: "Segoe UI" }),
    voyage:    TH("Voyage", { bg: "#eadcc2", fg: "#3b2a1c", muted: "#8a6e52", accent: "#b5532f", margin: 5.5, gap: 2.2, bw: 0.9, bc: "#fffdf8", shadow: true, tilt: 1.8,
                              title: "Ink Free", text: "Candara", fs: 1.05,
                              bgimg: "radial-gradient(ellipse at center, #0000 55%, #7a5a3026 100%), repeating-linear-gradient(45deg, #0000 0 1.2em, #7a5a300d 1.2em 1.32em)" }),
    mer:       TH("Mer", { bg: "#eef8fa", fg: "#12324a", muted: "#5d8296", accent: "#1899b4", margin: 4.5, gap: 1.4, radius: 1.2, title: "Candara", text: "Candara", weight: 700,
                           bgimg: "repeating-radial-gradient(circle at 50% 175%, #0000 0 3.2em, #1899b414 3.2em 3.5em), linear-gradient(180deg, #d9f0f5 0%, #f7fcfd 50%, #e2f2f7 100%)" }),
    montagne:  TH("Montagne", { bg: "#eef1f2", fg: "#1f2d36", muted: "#62737d", accent: "#3f6b52", margin: 4, gap: 0.9, upper: true, weight: 600, title: "Bahnschrift", text: "Corbel", fs: 0.95,
                                bgimg: "repeating-radial-gradient(ellipse at 15% 115%, #0000 0 2.3em, #3d556a16 2.3em 2.5em), repeating-radial-gradient(ellipse at 90% -15%, #0000 0 2.8em, #3d556a10 2.8em 3em)" }),
    foret:     TH("Forêt", { bg: "#16261d", fg: "#f1ecdc", muted: "#a9b79f", accent: "#c8d67a", margin: 4.2, gap: 1.2, radius: 0.6, title: "Constantia", text: "Constantia",
                             bgimg: "radial-gradient(ellipse at 28% 18%, #2a4a37 0%, #16261d 72%)" }),
    coucher:   TH("Coucher de soleil", { bg: "#fbd9c0", fg: "#4a1f3a", muted: "#8b5568", accent: "#d9552f", margin: 4.6, gap: 1.6, radius: 0.8, shadow: true, title: "Gabriola", text: "Palatino Linotype", fs: 1.15,
                                         bgimg: "linear-gradient(180deg, #ffe6c7 0%, #f9c7b1 55%, #eaa7b6 100%)" }),
    nuit:      TH("Nuit étoilée", { bg: "#0f1638", fg: "#eef0ff", muted: "#9aa3d1", accent: "#ffd66e", margin: 4, gap: 1.2, radius: 0.5, weight: 300, title: "Segoe UI Light", text: "Segoe UI",
                                    bgimg: "radial-gradient(circle, #ffffff70 0 .12em, #0000 .15em) 0 0 / 7em 7em, radial-gradient(circle, #ffffff40 0 .09em, #0000 .12em) 3.5em 2em / 9em 9em, radial-gradient(circle, #ffd66e66 0 .1em, #0000 .13em) 1em 5em / 13em 11em, linear-gradient(180deg, #0a1030, #1c2456)" }),
    polaroid:  TH("Polaroid", { bg: "#e9e7e1", fg: "#2b2b2b", muted: "#777777", accent: "#d0453a", margin: 6, gap: 3, bw: 1.5, bc: "#ffffff", shadow: true, tilt: 2.4, title: "Segoe Print", text: "Segoe UI",
                                bgimg: "repeating-linear-gradient(0deg, #0000 0 .5em, #00000006 .5em .55em)" }),
    pastel:    TH("Pastel", { bg: "#f6eef6", fg: "#4b4460", muted: "#8d86a3", accent: "#e58fb1", margin: 5.5, gap: 2, radius: 3, title: "Corbel", text: "Corbel", weight: 700,
                              bgimg: "linear-gradient(135deg, #fde7ef 0%, #eef0fb 50%, #e1f4f4 100%)" }),
    retro:     TH("Rétro", { bg: "#f4e6c8", fg: "#3d2b1f", muted: "#8a6f4d", accent: "#c9762b", margin: 5, gap: 1.8, bw: 0.5, bc: "#3d2b1f", upper: true, weight: 700, title: "Franklin Gothic Medium", text: "Trebuchet MS",
                             bgimg: "repeating-linear-gradient(90deg, #0000 0 5em, #c9762b14 5em 5.5em, #0000 5.5em 6em, #3d2b1f0d 6em 6.2em)" }),
    tropical:  TH("Tropical", { bg: "#fff6dd", fg: "#12443a", muted: "#5d8a79", accent: "#ff6b5c", margin: 4.4, gap: 1.6, radius: 2, title: "Trebuchet MS", text: "Candara", weight: 700,
                                bgimg: "radial-gradient(circle at 100% 0%, #ffd66e66 0 22em, #0000 22.2em), radial-gradient(circle at 0% 100%, #2fb59a33 0 26em, #0000 26.2em), linear-gradient(160deg, #fff7e0, #e6f6ec)" }),
    neige:     TH("Neige", { bg: "#f2f6fa", fg: "#22364a", muted: "#7890a6", accent: "#4a8fd0", margin: 5, gap: 1.2, radius: 0.4, weight: 300, title: "Segoe UI Light", text: "Corbel",
                             bgimg: "radial-gradient(circle, #ffffff 0 .22em, #0000 .26em) 0 0 / 6em 6em, radial-gradient(circle, #ffffffcc 0 .15em, #0000 .19em) 3em 3.4em / 8em 8em, linear-gradient(180deg, #dfeaf4, #f6f9fc)" }),
    journal:   TH("Journal", { bg: "#fbfaf6", fg: "#111111", muted: "#555555", accent: "#a01818", margin: 3, gap: 0.8, upper: true, weight: 700, title: "Times New Roman", text: "Georgia", fs: 1.05,
                               bgimg: "linear-gradient(#111, #111) 3em 2.2em / calc(100% - 6em) .25em no-repeat, linear-gradient(#111, #111) 3em 2.9em / calc(100% - 6em) .08em no-repeat" }),
  };
  const FONTS = ["Georgia", "Cambria", "Constantia", "Times New Roman", "Segoe UI", "Segoe UI Light", "Calibri", "Arial",
                 "Bahnschrift", "Impact", "Segoe Print", "Segoe Script", "Gabriola", "Consolas",
                 "Candara", "Corbel", "Trebuchet MS", "Verdana", "Franklin Gothic Medium", "Palatino Linotype", "Sitka Text",
                 "Ink Free", "MV Boli", "Comic Sans MS", "Courier New"];
  const SYSFONTS = FONTS.slice();
  const WEB = Object.fromEntries((window.WebFonts || []).map(f => [f.name, f]));
  FONTS.unshift(...Object.keys(WEB));
  /** fonts by category, for the pickers: the bundled ones (work everywhere, print exactly), then the computer's */
  const FONT_GROUPS = () => {
    const g = {};
    for (const f of window.WebFonts || []) (g[f.cat] = g[f.cat] || []).push(f.name);
    const own = [...new Set(((A.album && A.album.fonts) || []).map(f => f.family))];
    if (own.length) return [["Polices du modèle", own], ...Object.entries(g), ["Polices de l'ordinateur", SYSFONTS]];
    g["Polices de l'ordinateur"] = SYSFONTS;
    return Object.entries(g);
  };
  const FALLBACK = f => { const w = WEB[f]; if (w) return `"${f}", ${w.cat === "Manuscrites" ? "cursive" : w.cat === "Élégantes" ? "serif" : "sans-serif"}`;
    return `"${f}", ${/Print|Script|Gabriola|Ink Free|Boli|Comic/.test(f) ? "cursive" : /Georgia|Cambria|Constantia|Times|Palatino|Sitka/.test(f) ? "serif" : /Consolas|Courier/.test(f) ? "monospace" : "sans-serif"}`; };

  // ── frame shapes: all as clip-path polygons in %, so they scale and print like the rest ──
  const pts = list => `polygon(${list.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(", ")})`;
  const ring = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n * Math.PI * 2, i));
  /** stretch any outline to fill the frame exactly */
  function fitBox(list) {
    const xs = list.map(p => p[0]), ys = list.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return list.map(([x, y]) => [(x - x0) / (x1 - x0) * 100, (y - y0) / (y1 - y0) * 100]);
  }
  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; }; }
  const regular = (n, rot = -Math.PI / 2) => pts(fitBox(ring(n, t => [Math.cos(t + rot), Math.sin(t + rot)])));
  function blob(seed) {                                 // hand-drawn pebble: a circle with a few slow waves
    const r = rnd(seed), k = [2, 3, 4, 5].map(f => [f, 0.05 + r() * 0.1, r() * 6.28]);
    return pts(fitBox(ring(72, t => { const d = 1 + k.reduce((s, [f, a, p]) => s + a * Math.sin(f * t + p), 0); return [Math.cos(t) * d, Math.sin(t) * d]; })));
  }
  function rough(seed, amp, step) {                     // torn paper / brush stroke: a rectangle with uneven edges
    const r = rnd(seed), out = [], j = () => (r() - 0.5) * 2 * amp;
    for (let x = 0; x <= 100; x += step) out.push([x, amp + j()]);
    for (let y = step; y <= 100; y += step) out.push([100 - amp + j(), y]);
    for (let x = 100 - step; x >= 0; x -= step) out.push([x, 100 - amp + j()]);
    for (let y = 100 - step; y > 0; y -= step) out.push([amp + j(), y]);
    return pts(out);
  }
  const SHAPES = {
    rect:     ["Rectangle", ""],
    circle:   ["Rond / ovale", "ellipse(50% 50% at 50% 50%)"],
    arch:     ["Arche", pts([[0, 100], [0, 42], ...ring(24, (_, i) => { const t = Math.PI + i / 23 * Math.PI; return [50 + 50 * Math.cos(t), 42 + 42 * Math.sin(t)]; }), [100, 42], [100, 100]])],
    hexagon:  ["Hexagone", regular(6, 0)],
    octagon:  ["Octogone", regular(8, Math.PI / 8)],
    diamond:  ["Losange", regular(4)],
    triangle: ["Triangle", pts([[50, 0], [100, 100], [0, 100]])],
    para:     ["Parallélogramme", pts([[14, 0], [100, 0], [86, 100], [0, 100]])],
    star:     ["Étoile", pts(fitBox(ring(10, (t, i) => { const d = i % 2 ? 0.46 : 1; return [Math.cos(t - Math.PI / 2) * d, Math.sin(t - Math.PI / 2) * d]; })))],
    heart:    ["Cœur", pts(fitBox(ring(64, t => [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))])))],
    drop:     ["Goutte", pts(fitBox(ring(64, t => [Math.sin(t) * Math.sin(t / 2) ** 1.6, -Math.cos(t)])))],
    flower:   ["Fleur", pts(fitBox(ring(96, t => { const d = 1 + 0.22 * Math.cos(6 * t); return [Math.cos(t) * d, Math.sin(t) * d]; })))],
    stamp:    ["Timbre", pts(fitBox(ring(120, t => { const sq = 1 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))); const d = sq * (1 - 0.035 * (1 + Math.cos(28 * t))); return [Math.cos(t) * d, Math.sin(t) * d]; })))],
    ticket:   ["Ticket", pts([[0, 0], [100, 0], [100, 36], ...ring(10, (_, i) => { const t = -Math.PI / 2 - i / 9 * Math.PI; return [100 + 7 * Math.cos(t), 50 + 14 * Math.sin(t)]; }), [100, 64], [100, 100], [0, 100], [0, 64],
                               ...ring(10, (_, i) => { const t = Math.PI / 2 - i / 9 * Math.PI; return [7 * Math.cos(t), 50 + 14 * Math.sin(t)]; }), [0, 36]])],
    wave:     ["Vague", pts([[0, 0], [100, 0], ...ring(40, (_, i) => [100 - i / 39 * 100, 90 + 9 * Math.sin(i / 39 * Math.PI * 4)])])],
    blob1:    ["Galet 1", blob(7)],
    blob2:    ["Galet 2", blob(23)],
    blob3:    ["Galet 3", blob(91)],
    torn:     ["Papier déchiré", rough(11, 2.2, 2.5)],
    brush:    ["Coup de pinceau", rough(5, 4.5, 7)],
  };

  const EFFECTS = {
    none: ["Aucun", ""], bw: ["Noir & blanc", "grayscale(1) contrast(1.06)"], sepia: ["Sépia", "sepia(.8) saturate(1.1)"],
    warm: ["Chaud", "sepia(.28) saturate(1.2)"], cool: ["Froid", "hue-rotate(-10deg) saturate(.92) brightness(1.03)"],
    fade: ["Délavé", "contrast(.84) brightness(1.08) saturate(.78)"], punch: ["Éclatant", "contrast(1.18) saturate(1.3)"],
    soft: ["Doux", "contrast(.92) brightness(1.05) saturate(1.05)"],
  };

  const A = {
    meta: null, album: null,
    photos: {}, order: [],
    cur: 0,
    sel: null,             // {k: "slot" | "note" | "extra" | "over", i}
    tray: "unused", side: "page", safe: false,
    history: [], hIndex: -1, saveTimer: null,
    pv: 0, pick: null, pickSize: 220,
    view: "single",        // "single" | "spread" (open book)
    bgScope: "all", fileFor: "extra",
  };
  try { if (localStorage.getItem("ps-album-view") === "spread") A.view = "spread"; } catch { /* private mode */ }

  // ── helpers ───────────────────────────────────────────
  const page = () => A.album.pages[A.cur];
  const uid = () => Math.random().toString(36).slice(2, 10);
  const clone = o => JSON.parse(JSON.stringify(o));
  const projQ = () => `project=${encodeURIComponent(A.album.project)}`;
  const thumb = pid => `/api/thumb/${pid}?${projQ()}&v=${(A.photos[pid] || {}).rev || 0}`;
  const render = (pid, max) => `/api/render/${pid}?${projQ()}&max=${max}&v=${(A.photos[pid] || {}).rev || 0}`;
  const asset = name => `/api/albums/${A.album.id}/assets/${name}`;
  const fmt = () => A.meta.formats[A.album.format] || A.meta.formats.square;
  const look = () => ({ ...(THEMES[A.album.theme] || THEMES.classique), ...(A.album.style || {}) });
  const isSel = (k, i) => A.sel && A.sel.k === k && A.sel.i === i;

  /** Geometry of a page: its own (after frames were moved) or the layout's */
  function geomOf(pg) {
    if (pg.free && pg.geom) return pg.geom;
    if (pg.type !== "photos") return { slots: [[0, 0, 1, 1]], texts: [] };
    if (pg.geom) return pg.geom;
    const L = A.meta.layouts[pg.layout] || A.meta.layouts["1"];
    return { slots: L.slots, texts: L.texts || [], bleed: L.bleed };
  }
  function ensureGeom(pg) {
    if (!pg.geom) { const g = geomOf(pg); pg.geom = { slots: clone(g.slots), texts: clone(g.texts || []) }; }
    return pg.geom;
  }
  function noteOf(pg, k) {
    pg.notes = pg.notes || [];
    while (pg.notes.length <= k) pg.notes.push({ h: "", t: "" });
    return pg.notes[k];
  }
  async function meta() {
    if (!A.meta) A.meta = await api("GET", "/api/albums/meta");
    return A.meta;
  }
  function usedSet() {
    const s = new Set();
    for (const pg of A.album.pages) for (const it of pg.items || []) if (it && it.pid) s.add(it.pid);
    return s;
  }
  // ── the open book ─────────────────────────────────────
  // Page 0 is the front cover, alone. The inside of the cover cannot be printed, so the
  // first content page is a right-hand page: spreads are [inside, 1], [2, 3], [4, 5]…
  const spreadOf = i => i === 0 ? 0 : (i >> 1) + 1;
  const spreadCount = () => spreadOf(A.album.pages.length - 1) + 1;
  /** [left, right]: a page index, "in" (blank inside of the cover) or null (nothing there) */
  function spreadPages(s) {
    if (s === 0) return [null, 0];
    const l = 2 * (s - 1), r = l + 1;
    return [l === 0 ? "in" : l, r < A.album.pages.length ? r : "in"];
  }
  function ghostEl(kind) {
    const el = document.createElement("div"), f = fmt();
    el.className = "al-page al-ghost" + (kind ? "" : " none");
    el.style.aspectRatio = `${f.w} / ${f.h}`;
    if (kind) el.innerHTML = `<div class="al-in"><span>Intérieur de la couverture<br><small>non imprimable : reste blanc</small></span></div>`;
    return el;
  }

  // ── backgrounds ───────────────────────────────────────
  /** The background of a page: its own, else the one of its side of the book, else the album's */
  function bgOf(pg, idx) {
    const G = A.album.bg || {};
    if (pg.bg) return pg.bg;
    if (idx > 0) { const side = idx % 2 ? G.right : G.left; if (side) return side; }
    return G.all || look().bgdef || null;
  }
  const iconSrc = x => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(x.svg.replace(/currentColor/g, x.color || "#222222"));

  // ── background library: everything is CSS (or a small SVG drawn by the browser) sized in em,
  //    1em = 1 % of the page width, so a background scales with the page and prints like the rest ──
  function rgb(hex) {
    let h = String(hex || "#000000").replace("#", "");
    if (h.length === 3) h = h.replace(/./g, "$&$&");
    const n = parseInt(h.slice(0, 6), 16) || 0;
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  const hexA = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`; };
  const luma = hex => { const [r, g, b] = rgb(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  /** paper grain, watercolour, marble…: SVG noise tinted with one colour; `alpha` is the alpha row of the colour matrix */
  function noise(hex, freq, oct, alpha, kind = "fractalNoise", seed = 7) {
    const [r, g, b] = rgb(hex).map(v => (v / 255).toFixed(3));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><filter id="n" x="0" y="0" width="100%" height="100%">` +
      `<feTurbulence type="${kind}" baseFrequency="${freq}" numOctaves="${oct}" seed="${seed}" stitchTiles="stitch"/>` +
      `<feColorMatrix values="0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} ${alpha}"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`;
    return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
  }
  const f2 = v => +v.toFixed(3);
  /** a small shape repeated in a half-drop grid (two per tile, the second one turned) */
  const MOTIFS = {
    coeur: 'M12 21s-7-4.4-9.3-8.6C1 9 2.6 5 6.3 5c2.1 0 3.7 1.2 4.7 2.8C12 6.2 13.6 5 15.7 5 19.4 5 21 9 19.3 12.4 17 16.6 12 21 12 21z',
    etoile: 'M12 2l2.9 6.6 7.1.7-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.3l7.1-.7z',
    paillette: 'M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z',
    feuille: 'M4 20C4 10 10 4 20 4c0 10-6 16-16 16zM4 20L14 10',
    fleur: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2a4 4 0 0 1 0 7 4 4 0 0 1 0-7zM12 15a4 4 0 0 1 0 7 4 4 0 0 1 0-7zM2 12a4 4 0 0 1 7 0 4 4 0 0 1-7 0zM15 12a4 4 0 0 1 7 0 4 4 0 0 1-7 0z',
    nuage: 'M7 18a5 5 0 0 1-.6-10 6 6 0 0 1 11.4 2.1A4 4 0 0 1 18 18z',
    flocon: 'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 5l-2-2M12 5l2-2M12 19l-2 2M12 19l2 2',
    ancre: 'M12 4a2 2 0 1 0 0 .1M12 6v15M8 9h8M4 14c1 4 4 7 8 7s7-3 8-7',
    palmier: 'M12 22c0-6 .5-10 1.5-13M13.5 9C11 5 6 5 3 8c4-1 7 0 10.5 1zM13.5 9c2-4 7-5 9-2-3 0-6 .5-9 2zM13.5 9c-1-4-4-6-7-6 3 2 5 4 7 6z',
    ballon: 'M12 2c4 0 6 3 6 7 0 4-3 7-6 7s-6-3-6-7c0-4 2-7 6-7zM12 16l-1 2h2zM12 18c-1 2 1 3 0 5',
  };
  const LINE_MOTIFS = new Set(["flocon", "ancre", "palmier", "ballon", "feuille"]);
  function motif(id, c, s, a) {
    const d = MOTIFS[id], [r, g, b] = rgb(c), col = `rgba(${r},${g},${b},${a})`;
    const paint = LINE_MOTIFS.has(id) && id !== "feuille" ? `fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round"` : `fill="${col}"`;
    const one = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot} 12 12) scale(.9)"><path d="${d}" ${paint}/>` +
      (id === "feuille" ? `<path d="M4 20L14 10" stroke="rgba(255,255,255,.6)" stroke-width="1"/>` : "") + `</g>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80">${one(8, 8, -12)}${one(48, 48, 18)}</svg>`;
    return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}") 0 0 / ${f2(9 * s)}em ${f2(9 * s)}em`;
  }
  /** id: [label, (colour, scale, intensity) → CSS background layers] */
  const PATTERNS = {
    grain:     ["Grain de papier", (c, s, a) => `${noise(c, .75, 3, `${f2(a * 1.2)} 0 0 0 ${f2(-a * .25)}`)} 0 0 / ${f2(36 * s)}em`],
    fibres:    ["Papier fibreux", (c, s, a) => `${noise(c, ".012 .35", 3, `${f2(a * 2.4)} 0 0 0 ${f2(-a * 1.05)}`)} 0 0 / ${f2(50 * s)}em`],
    mouchetis: ["Mouchetis (kraft)", (c, s, a) => `${noise(c, .55, 2, `${f2(a * 9)} 0 0 0 ${f2(-a * 5.2)}`, "fractalNoise", 3)} 0 0 / ${f2(40 * s)}em`],
    aquarelle: ["Aquarelle", (c, s, a) => `${noise(c, .0045, 4, `${f2(a * 4.2)} 0 0 0 ${f2(-a * 1.6)}`, "fractalNoise", 11)} 0 0 / ${f2(110 * s)}em`],
    nuages:    ["Nuages", (c, s, a) => `${noise(c, .007, 5, `${f2(a * 2.6)} 0 0 0 ${f2(-a * 1)}`, "fractalNoise", 4)} 0 0 / ${f2(100 * s)}em`],
    marbre:    ["Marbre", (c, s, a) => `${noise(c, ".0035 .012", 6, `${f2(-a * 3.2)} 0 0 0 ${f2(a)}`, "turbulence", 9)} 0 0 / ${f2(100 * s)}em`],
    lin:       ["Toile de lin", (c, s, a) => `repeating-linear-gradient(0deg, ${hexA(c, a * .7)} 0 .05em, #0000 .05em ${f2(.34 * s)}em), repeating-linear-gradient(90deg, ${hexA(c, a * .6)} 0 .05em, #0000 .05em ${f2(.41 * s)}em)`],
    dots:      ["Pois", (c, s, a) => `radial-gradient(circle, ${hexA(c, a)} 0 ${f2(.32 * s)}em, #0000 ${f2(.36 * s)}em) 0 0 / ${f2(2.6 * s)}em ${f2(2.6 * s)}em`],
    quinconce: ["Pois en quinconce", (c, s, a) => { const d = `radial-gradient(circle, ${hexA(c, a)} 0 ${f2(.5 * s)}em, #0000 ${f2(.55 * s)}em)`, u = f2(4 * s);
                 return `${d} 0 0 / ${u}em ${u}em, ${d} ${f2(2 * s)}em ${f2(2 * s)}em / ${u}em ${u}em`; }],
    grille:    ["Quadrillage", (c, s, a) => { const u = f2(4 * s); return `linear-gradient(${hexA(c, a)} 0 .07em, #0000 .07em) 0 0 / ${u}em ${u}em, linear-gradient(90deg, ${hexA(c, a)} 0 .07em, #0000 .07em) 0 0 / ${u}em ${u}em`; }],
    milli:     ["Papier millimétré", (c, s, a) => { const u = f2(5 * s), v = f2(1 * s);
                 return `linear-gradient(${hexA(c, a)} 0 .08em, #0000 .08em) 0 0 / ${u}em ${u}em, linear-gradient(90deg, ${hexA(c, a)} 0 .08em, #0000 .08em) 0 0 / ${u}em ${u}em, ` +
                        `linear-gradient(${hexA(c, a * .45)} 0 .04em, #0000 .04em) 0 0 / ${v}em ${v}em, linear-gradient(90deg, ${hexA(c, a * .45)} 0 .04em, #0000 .04em) 0 0 / ${v}em ${v}em`; }],
    lignes:    ["Lignes", (c, s, a) => `repeating-linear-gradient(180deg, #0000 0 ${f2(3 * s)}em, ${hexA(c, a)} ${f2(3 * s)}em ${f2(3 * s + .07)}em)`],
    cahier:    ["Cahier (marge)", (c, s, a) => `linear-gradient(90deg, #0000 9em, ${hexA("#d9534f", Math.min(1, a * 1.5))} 9em 9.12em, #0000 9.12em), repeating-linear-gradient(180deg, #0000 0 ${f2(3 * s)}em, ${hexA(c, a)} ${f2(3 * s)}em ${f2(3 * s + .07)}em)`],
    rayures:   ["Rayures en biais", (c, s, a) => `repeating-linear-gradient(45deg, ${hexA(c, a)} 0 ${f2(s)}em, #0000 ${f2(s)}em ${f2(2.6 * s)}em)`],
    mariniere: ["Marinière", (c, s, a) => `repeating-linear-gradient(180deg, ${hexA(c, a)} 0 ${f2(1.1 * s)}em, #0000 ${f2(1.1 * s)}em ${f2(3.3 * s)}em)`],
    vrayures:  ["Rayures verticales", (c, s, a) => `repeating-linear-gradient(90deg, ${hexA(c, a)} 0 ${f2(.6 * s)}em, #0000 ${f2(.6 * s)}em ${f2(2.4 * s)}em)`],
    vichy:     ["Vichy", (c, s, a) => { const u = f2(3 * s); return `linear-gradient(90deg, ${hexA(c, a)} 50%, #0000 50%) 0 0 / ${u}em ${u}em, linear-gradient(${hexA(c, a)} 50%, #0000 50%) 0 0 / ${u}em ${u}em`; }],
    damier:    ["Damier", (c, s, a) => `conic-gradient(${hexA(c, a)} 25%, #0000 0 50%, ${hexA(c, a)} 0 75%, #0000 0) 0 0 / ${f2(6 * s)}em ${f2(6 * s)}em`],
    chevrons:  ["Chevrons", (c, s, a) => { const z = f2(4 * s), h = f2(-2 * s), C = hexA(c, a);
                 return `linear-gradient(135deg, ${C} 25%, #0000 25%) ${h}em 0 / ${z}em ${z}em, linear-gradient(225deg, ${C} 25%, #0000 25%) ${h}em 0 / ${z}em ${z}em, ` +
                        `linear-gradient(315deg, ${C} 25%, #0000 25%) 0 0 / ${z}em ${z}em, linear-gradient(45deg, ${C} 25%, #0000 25%) 0 0 / ${z}em ${z}em`; }],
    treillis:  ["Treillis", (c, s, a) => { const u = f2(2.4 * s), C = hexA(c, a);
                 return `repeating-linear-gradient(60deg, #0000 0 ${u}em, ${C} ${u}em ${f2(u + .08)}em), repeating-linear-gradient(-60deg, #0000 0 ${u}em, ${C} ${u}em ${f2(u + .08)}em)`; }],
    croisillons: ["Croisillons", (c, s, a) => { const u = f2(1.4 * s), C = hexA(c, a);
                 return `repeating-linear-gradient(45deg, #0000 0 ${u}em, ${C} ${u}em ${f2(u + .06)}em), repeating-linear-gradient(-45deg, #0000 0 ${u}em, ${C} ${u}em ${f2(u + .06)}em)`; }],
    ecailles:  ["Écailles", (c, s, a) => { const r = f2(2 * s), C = hexA(c, a), d = `radial-gradient(circle at 50% 100%, #0000 ${f2(r * .88)}em, ${C} ${f2(r * .88)}em ${r}em, #0000 ${r}em)`;
                 return `${d} 0 0 / ${f2(2 * r)}em ${r}em, ${d} ${r}em ${f2(r / 2)}em / ${f2(2 * r)}em ${r}em`; }],
    ondes:     ["Ondes", (c, s, a) => `repeating-radial-gradient(circle at 50% 175%, #0000 0 ${f2(3.2 * s)}em, ${hexA(c, a)} ${f2(3.2 * s)}em ${f2(3.45 * s)}em)`],
    topo:      ["Courbes de niveau", (c, s, a) => `repeating-radial-gradient(ellipse at 15% 115%, #0000 0 ${f2(2.3 * s)}em, ${hexA(c, a)} ${f2(2.3 * s)}em ${f2(2.5 * s)}em), ` +
                 `repeating-radial-gradient(ellipse at 90% -15%, #0000 0 ${f2(2.8 * s)}em, ${hexA(c, a * .7)} ${f2(2.8 * s)}em ${f2(3 * s)}em)`],
    cercles:   ["Cercles", (c, s, a) => `repeating-radial-gradient(circle at 50% 50%, #0000 0 ${f2(2 * s)}em, ${hexA(c, a)} ${f2(2 * s)}em ${f2(2.12 * s)}em)`],
    rayons:    ["Rayons", (c, s, a) => `repeating-conic-gradient(from 0deg at 50% 115%, ${hexA(c, a)} 0 ${f2(3 * s)}deg, #0000 ${f2(3 * s)}deg ${f2(9 * s)}deg)`],
    etoiles:   ["Étoiles", (c, s, a) => `radial-gradient(circle, ${hexA(c, a)} 0 ${f2(.12 * s)}em, #0000 ${f2(.16 * s)}em) 0 0 / ${f2(7 * s)}em ${f2(7 * s)}em, ` +
                 `radial-gradient(circle, ${hexA(c, a * .6)} 0 ${f2(.09 * s)}em, #0000 ${f2(.12 * s)}em) ${f2(3.5 * s)}em ${f2(2 * s)}em / ${f2(9 * s)}em ${f2(9 * s)}em, ` +
                 `radial-gradient(circle, ${hexA(c, a * .8)} 0 ${f2(.18 * s)}em, #0000 ${f2(.22 * s)}em) ${f2(1 * s)}em ${f2(5 * s)}em / ${f2(13 * s)}em ${f2(11 * s)}em`],
    neige:     ["Flocons", (c, s, a) => `radial-gradient(circle, ${hexA(c, a)} 0 ${f2(.22 * s)}em, #0000 ${f2(.26 * s)}em) 0 0 / ${f2(6 * s)}em ${f2(6 * s)}em, ` +
                 `radial-gradient(circle, ${hexA(c, a * .8)} 0 ${f2(.15 * s)}em, #0000 ${f2(.19 * s)}em) ${f2(3 * s)}em ${f2(3.4 * s)}em / ${f2(8 * s)}em ${f2(8 * s)}em`],
    confettis: ["Confettis", (c, s, a) => [[c, 0, 0, 7, 6], ["#ff6b5c", 3, 2, 9, 8], ["#ffd66e", 5, 5, 8, 9], ["#2fb59a", 1, 4, 10, 7], ["#6c8fff", 6, 1, 11, 10]]
                 .map(([col, x, y, w, h]) => `radial-gradient(circle, ${hexA(col, a)} 0 ${f2(.3 * s)}em, #0000 ${f2(.34 * s)}em) ${f2(x * s)}em ${f2(y * s)}em / ${f2(w * s)}em ${f2(h * s)}em`).join(", ")],
    coeursmotif:    ["Cœurs", (c, s, a) => motif("coeur", c, s, a)],
    etoilesmotif:   ["Étoiles pleines", (c, s, a) => motif("etoile", c, s, a)],
    paillettes:     ["Paillettes", (c, s, a) => motif("paillette", c, s * .8, a)],
    feuillesmotif:  ["Feuilles", (c, s, a) => motif("feuille", c, s, a)],
    fleursmotif:    ["Fleurs", (c, s, a) => motif("fleur", c, s, a)],
    nuagesmotif:    ["Petits nuages", (c, s, a) => motif("nuage", c, s * 1.2, a)],
    floconsmotif:   ["Flocons", (c, s, a) => motif("flocon", c, s, a)],
    ancresmotif:    ["Ancres", (c, s, a) => motif("ancre", c, s, a)],
    palmiersmotif:  ["Palmiers", (c, s, a) => motif("palmier", c, s * 1.2, a)],
    ballonsmotif:   ["Ballons", (c, s, a) => motif("ballon", c, s, a)],
    terrazzo:  ["Terrazzo", (c, s, a) => [[c, 0, 0, 13, 11, .9], ["#c96f4a", 5, 3, 11, 14, .6], ["#7a9e8e", 9, 7, 15, 12, .7], ["#e2b85c", 2, 8, 12, 13, .45], [c, 7, 1, 9, 10, .35]]
                 .map(([col, x, y, w, h, r]) => `radial-gradient(ellipse ${f2(r * s)}em ${f2(r * .7 * s)}em, ${hexA(col, a)} 95%, #0000 100%) ${f2(x * s)}em ${f2(y * s)}em / ${f2(w * s)}em ${f2(h * s)}em`).join(", ")],
  };
  const GRADS = { none: "Couleur unie", linear: "Dégradé", radial: "Dégradé radial", vignette: "Vignette (bords foncés)", split: "Deux tons" };
  function gradCss(B) {
    const g = B.grad;
    if (!g || !g.type || g.type === "none") return "";
    const c1 = B.color || look().bg, c2 = g.c2 || "#000000", an = g.angle ?? 180;
    if (g.type === "linear") return `linear-gradient(${an}deg, ${c1}, ${c2})`;
    if (g.type === "radial") return `radial-gradient(ellipse at 50% 38%, ${c1} 0%, ${c2} 100%)`;
    if (g.type === "vignette") return `radial-gradient(ellipse at 50% 50%, #0000 42%, ${hexA(c2, g.a ?? .45)} 100%)`;
    return `linear-gradient(${an}deg, ${c1} 50%, ${c2} 50%)`;
  }
  const patCss = p => p && PATTERNS[p.id] ? PATTERNS[p.id][1](p.c || "#000000", p.s || 1, p.a ?? .3) : "";
  const DECOS = { none: "Aucun", line: "Filet", double: "Double filet", dashed: "Pointillés", corners: "Coins", thick: "Cadre épais", airmail: "Par avion" };
  function decoEl(d) {
    const e = document.createElement("div"), w = d.w ?? .25, c = d.c || "#333333";
    e.className = "al-deco";
    e.style.inset = `${d.inset ?? (d.style === "airmail" ? 0 : 3)}em`;
    if (d.style === "line") e.style.border = `${w}em solid ${c}`;
    else if (d.style === "double") e.style.border = `${f2(w * 3)}em double ${c}`;
    else if (d.style === "dashed") e.style.border = `${w}em dashed ${c}`;
    else if (d.style === "thick") e.style.border = `${f2(w * 5)}em solid ${c}`;
    else if (d.style === "corners") {
      const L = 7, g = `linear-gradient(${c}, ${c})`;
      e.style.background = [["0 0", "0 0"], ["100% 0", "100% 0"], ["0 100%", "0 100%"], ["100% 100%", "100% 100%"]]
        .map(([p]) => `${g} ${p} / ${L}em ${w}em no-repeat, ${g} ${p} / ${w}em ${L}em no-repeat`).join(", ");
    } else if (d.style === "airmail") {
      e.style.border = `${f2(w * 5)}em solid transparent`;
      e.style.borderImage = "repeating-linear-gradient(45deg, #c8102e 0 1.4em, #ffffff 1.4em 2.8em, #1f3f8f 2.8em 4.2em, #ffffff 4.2em 5.6em) 1";
    }
    return e;
  }
  /** ready-made backgrounds: one click, everything stays adjustable afterwards */
  const P = (n, cat, b) => ({ n, cat, b });
  const PRESETS = [
    P("Papier crème", "Papiers", { color: "#f6f0e2", pat: { id: "grain", c: "#7a5a30", a: .22 } }),
    P("Kraft", "Papiers", { color: "#c9a978", pat: { id: "mouchetis", c: "#4a3420", a: .5 }, fg: "#2e2216" }),
    P("Papier fibreux", "Papiers", { color: "#f3efe6", pat: { id: "fibres", c: "#8a7a60", a: .35 } }),
    P("Toile de lin", "Papiers", { color: "#efe9df", pat: { id: "lin", c: "#8a7a60", a: .5 } }),
    P("Cahier", "Papiers", { color: "#fdfcf7", pat: { id: "cahier", c: "#6c8fbf", a: .35 } }),
    P("Quadrillé", "Papiers", { color: "#fbfbf8", pat: { id: "grille", c: "#6c8fbf", a: .3 } }),
    P("Millimétré", "Papiers", { color: "#f8fbf8", pat: { id: "milli", c: "#2f9a6a", a: .3 } }),
    P("Bullet journal", "Papiers", { color: "#fbf8f1", pat: { id: "dots", c: "#555555", a: .35, s: .8 } }),
    P("Aquarelle bleue", "Artistique", { color: "#f7fafc", pat: { id: "aquarelle", c: "#6aa7d8", a: .45 } }),
    P("Aquarelle rose", "Artistique", { color: "#fdf8f7", pat: { id: "aquarelle", c: "#e79aa6", a: .42 } }),
    P("Aquarelle verte", "Artistique", { color: "#f8fbf6", pat: { id: "aquarelle", c: "#86bd99", a: .42 } }),
    P("Marbre", "Artistique", { color: "#f7f6f3", pat: { id: "marbre", c: "#7d838e", a: .55 } }),
    P("Ciel nuageux", "Artistique", { color: "#bfe0f7", grad: { type: "linear", angle: 180, c2: "#f2f9fe" }, pat: { id: "nuages", c: "#ffffff", a: .85 } }),
    P("Ciel étoilé", "Artistique", { color: "#0b1233", grad: { type: "linear", angle: 180, c2: "#2a3270" }, pat: { id: "etoiles", c: "#ffffff", a: .85 }, fg: "#eef0ff" }),
    P("Art déco", "Artistique", { color: "#14161c", pat: { id: "rayons", c: "#d4b26a", a: .16 }, deco: { style: "double", c: "#d4b26a", w: .2, inset: 2.5 }, fg: "#f1e6c8" }),
    P("Terrazzo", "Artistique", { color: "#f2efe9", pat: { id: "terrazzo", c: "#2d3a4a", a: .55 } }),
    P("Aube", "Dégradés", { color: "#ffe1c8", grad: { type: "linear", angle: 180, c2: "#f6b6c6" } }),
    P("Lagon", "Dégradés", { color: "#d9f6f1", grad: { type: "linear", angle: 165, c2: "#7cc6df" } }),
    P("Coucher de soleil", "Dégradés", { color: "#ffd27a", grad: { type: "linear", angle: 180, c2: "#e2557a" }, fg: "#3a1328" }),
    P("Menthe", "Dégradés", { color: "#f0faf4", grad: { type: "radial", c2: "#bfe6d3" } }),
    P("Brume", "Dégradés", { color: "#f4f6f8", grad: { type: "radial", c2: "#c9d3dd" } }),
    P("Aurore", "Dégradés", { color: "#123a4a", grad: { type: "linear", angle: 200, c2: "#3b1d5e" }, fg: "#eaf6ff" }),
    P("Sable", "Dégradés", { color: "#f6e8cc", grad: { type: "linear", angle: 170, c2: "#e3c08f" } }),
    P("Vignette ancienne", "Dégradés", { color: "#f6efe0", grad: { type: "vignette", c2: "#6b5a40", a: .4 }, pat: { id: "grain", c: "#6b5a40", a: .2 } }),
    P("Pois", "Motifs", { color: "#fff6f5", pat: { id: "dots", c: "#e57373", a: .45, s: 1.2 } }),
    P("Marinière", "Motifs", { color: "#ffffff", pat: { id: "mariniere", c: "#1f3f8f", a: .85 } }),
    P("Rayures", "Motifs", { color: "#fdf6ec", pat: { id: "rayures", c: "#e9b872", a: .4 } }),
    P("Vichy rouge", "Motifs", { color: "#ffffff", pat: { id: "vichy", c: "#d64545", a: .3 } }),
    P("Vichy bleu", "Motifs", { color: "#ffffff", pat: { id: "vichy", c: "#3d6fc9", a: .28 } }),
    P("Damier", "Motifs", { color: "#f4f4f2", pat: { id: "damier", c: "#222222", a: .06 } }),
    P("Chevrons", "Motifs", { color: "#f3f7fa", pat: { id: "chevrons", c: "#6aa0c8", a: .22 } }),
    P("Treillis", "Motifs", { color: "#fbfaf7", pat: { id: "treillis", c: "#b08a5a", a: .3 } }),
    P("Écailles", "Motifs", { color: "#eef8f7", pat: { id: "ecailles", c: "#2a9d8f", a: .3 } }),
    P("Ondes marines", "Voyage", { color: "#eaf6fa", pat: { id: "ondes", c: "#1899b4", a: .2 } }),
    P("Courbes de niveau", "Voyage", { color: "#eef1ee", pat: { id: "topo", c: "#3f6b52", a: .22 } }),
    P("Soleil", "Voyage", { color: "#fff4dc", pat: { id: "rayons", c: "#ffb347", a: .22 } }),
    P("Neige", "Voyage", { color: "#dfeaf4", grad: { type: "linear", angle: 180, c2: "#f6f9fc" }, pat: { id: "neige", c: "#ffffff", a: 1 } }),
    P("Fête", "Voyage", { color: "#ffffff", pat: { id: "confettis", c: "#6c8fff", a: .7 } }),
    P("Carte postale", "Voyage", { color: "#f6efdf", pat: { id: "lin", c: "#8a7a60", a: .4 }, deco: { style: "airmail", w: .3 } }),
    P("Vieil album", "Voyage", { color: "#2b2a28", pat: { id: "grain", c: "#000000", a: .35 }, deco: { style: "corners", c: "#c9b88a", w: .35, inset: 2.5 }, fg: "#efe8d8" }),
    P("Cadre doré", "Voyage", { color: "#fbf7ee", deco: { style: "double", c: "#b8924a", w: .2, inset: 3 } }),
    P("Palmiers", "Voyage", { color: "#fff8ec", pat: { id: "palmiersmotif", c: "#2a9d8f", a: .2, s: 1.3 } }),
    P("Ancres marines", "Voyage", { color: "#ffffff", pat: { id: "ancresmotif", c: "#1f3f8f", a: .18 } }),
    P("Confettis dorés", "Fêtes", { color: "#ffffff", pat: { id: "confettis", c: "#d4a017", a: .7 } }),
    P("Étoiles dorées", "Fêtes", { color: "#14213d", pat: { id: "paillettes", c: "#e9c46a", a: .55 }, fg: "#fdf6e3" }),
    P("Ballons", "Fêtes", { color: "#fff8f2", pat: { id: "ballonsmotif", c: "#ff5c8a", a: .3 } }),
    P("Cœurs", "Fêtes", { color: "#fff5f6", pat: { id: "coeursmotif", c: "#ef6f8a", a: .22 } }),
    P("Étoiles", "Fêtes", { color: "#fffbe9", pat: { id: "etoilesmotif", c: "#f2b134", a: .3 } }),
    P("Fête foraine", "Fêtes", { color: "#ffffff", pat: { id: "vrayures", c: "#ff5c8a", a: .25, s: 1.6 }, deco: { style: "dashed", c: "#ff5c8a", w: .3, inset: 2.5 } }),
    P("Ivoire et or", "Mariage", { color: "#fbf8f3", pat: { id: "grain", c: "#b8924a", a: .15 }, deco: { style: "double", c: "#b8924a", w: .14, inset: 2.6 } }),
    P("Blush", "Mariage", { color: "#fff1ef", grad: { type: "radial", c2: "#f4d3cf" } }),
    P("Eucalyptus", "Mariage", { color: "#f7f8f3", pat: { id: "feuillesmotif", c: "#7d9a83", a: .14, s: 1.3 } }),
    P("Dentelle", "Mariage", { color: "#fdfbf7", pat: { id: "fleursmotif", c: "#c9b89c", a: .12, s: .7 } }),
    P("Nuages", "Bébé et enfants", { color: "#eaf5fc", pat: { id: "nuagesmotif", c: "#ffffff", a: .95, s: 1.1 } }),
    P("Pois pastel", "Bébé et enfants", { color: "#fdf2f6", pat: { id: "quinconce", c: "#f2a0bd", a: .35, s: .8 } }),
    P("Étoiles douces", "Bébé et enfants", { color: "#eefaf5", pat: { id: "etoilesmotif", c: "#ffd56b", a: .4, s: .9 } }),
    P("Arc-en-ciel", "Bébé et enfants", { color: "#fffaf2", grad: { type: "linear", angle: 160, c2: "#fde2e4" }, pat: { id: "confettis", c: "#8cc3e6", a: .35 } }),
    P("Feuillage", "Nature", { color: "#f5f7f1", pat: { id: "feuillesmotif", c: "#4f7a5a", a: .12, s: 1.4 } }),
    P("Fleurs", "Nature", { color: "#fff6ef", pat: { id: "fleursmotif", c: "#e48a6a", a: .2 } }),
    P("Flocons", "Nature", { color: "#e8f1f9", pat: { id: "floconsmotif", c: "#7fa7cf", a: .3 } }),
    P("Sapin", "Nature", { color: "#16402f", pat: { id: "floconsmotif", c: "#ffffff", a: .1, s: 1.2 }, fg: "#fbf3e4" }),
    P("Deux tons", "Modernes", { color: "#fffaf0", grad: { type: "split", angle: 100, c2: "#ffd23f" } }),
    P("Diagonale", "Modernes", { color: "#ffffff", grad: { type: "split", angle: 135, c2: "#e9eef6" } }),
    P("Nuit", "Modernes", { color: "#111111", fg: "#ffffff" }),
    P("Sable doux", "Modernes", { color: "#efe7db" }),
  ];
  /** colour harmonies for the whole album (theme colours + the pattern's colour) */
  const PALETTES = [
    ["Océan", "#eef6f9", "#12324a", "#5d8296", "#1899b4"], ["Forêt", "#f1f4ee", "#1f3324", "#6a7d66", "#3f6b52"],
    ["Terracotta", "#f7ede4", "#3d2418", "#8c6a58", "#c8643b"], ["Lavande", "#f4f1f8", "#352d4a", "#807a95", "#8e6cc8"],
    ["Agrume", "#fffaf0", "#2d2a1e", "#857f66", "#f39a1e"], ["Nuit", "#0f1424", "#eef0ff", "#9aa3d1", "#ffd66e"],
    ["Rose poudré", "#fbf1f1", "#4a2b33", "#95737b", "#d97a8c"], ["Menthe", "#eefaf5", "#19332b", "#6a8c80", "#2fb59a"],
    ["Sable", "#f6ecd9", "#3b2f20", "#8a7a5f", "#b5853f"], ["Ardoise", "#e9ecef", "#1d2329", "#6b7681", "#3d6fc9"],
    ["Bordeaux", "#f8f1ee", "#2e1418", "#84626a", "#8c1c33"], ["Noir & or", "#121212", "#f2ead6", "#a59f8e", "#d4b26a"],
  ];
  /** the main colours of a photo (from its thumbnail): a small colour histogram, most frequent first */
  function photoColors(pid) {
    return new Promise(res => {
      const im = new Image();
      im.onload = () => {
        const cv = document.createElement("canvas"), N = 40;
        cv.width = N; cv.height = Math.max(1, Math.round(N * im.naturalHeight / im.naturalWidth));
        const ctx = cv.getContext("2d");
        ctx.drawImage(im, 0, 0, cv.width, cv.height);
        const d = ctx.getImageData(0, 0, cv.width, cv.height).data, bins = new Map();
        for (let i = 0; i < d.length; i += 4) {
          const k = (d[i] >> 5) << 6 | (d[i + 1] >> 5) << 3 | d[i + 2] >> 5;
          const b = bins.get(k) || [0, 0, 0, 0];
          b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++;
          bins.set(k, b);
        }
        const hex = b => "#" + [b[0], b[1], b[2]].map(v => Math.round(v / b[3]).toString(16).padStart(2, "0")).join("");
        const out = [];
        for (const b of [...bins.values()].sort((x, y) => y[3] - x[3])) {
          const h = hex(b), [r, g, bl] = rgb(h);
          if (out.every(o => { const [r2, g2, b2] = rgb(o); return Math.abs(r - r2) + Math.abs(g - g2) + Math.abs(bl - b2) > 70; })) out.push(h);
          if (out.length >= 6) break;
        }
        res(out);
      };
      im.onerror = () => res([]);
      im.src = thumb(pid);
    });
  }
  /** a pastel version of a colour (for a page background) */
  function soften(hex, k = .82) { const [r, g, b] = rgb(hex); return "#" + [r, g, b].map(v => Math.round(v + (255 - v) * k).toString(16).padStart(2, "0")).join(""); }
  function darken(hex, k = .7) { const [r, g, b] = rgb(hex); return "#" + [r, g, b].map(v => Math.round(v * (1 - k)).toString(16).padStart(2, "0")).join(""); }

  function applyLook(el) {
    const L = look(), set = (k, v) => el.style.setProperty(k, v);
    set("--pg-bg", L.bg); set("--pg-fg", L.fg); set("--pg-muted", L.muted);
    set("--pg-margin", L.margin); set("--pg-gap", L.gap); set("--pg-radius", L.radius);
    set("--pg-bw", L.bw); set("--pg-bc", L.bc); set("--pg-shadow", L.shadow ? 1 : 0); set("--pg-tilt", L.tilt);
    set("--pg-fs", L.fs); set("--pg-case", L.upper ? "uppercase" : "none"); set("--pg-weight", L.weight);
    set("--pg-title", FALLBACK(L.title)); set("--pg-text", FALLBACK(L.text));
    set("--pg-bgimg", L.bgimg || "none"); set("--pg-accent", L.accent || L.muted);
    set("--pg-accent2", L.accent2 || L.accent || L.muted); set("--pg-script", FALLBACK(L.script || "Segoe Script"));
    set("--pg-stretch", L.stretch || "normal");
    // small capital headings are unreadable in a handwriting font: they use the text font then
    const scriptTitle = (WEB[L.title] || {}).cat === "Manuscrites" || /Script|Print|Ink Free|Gabriola|Boli/.test(L.title);
    set("--pg-noteh", scriptTitle ? FALLBACK(L.text) : FALLBACK(L.title));
    set("--pg-ts", L.ts ?? 1); set("--pg-tls", (L.tls ?? 0) + "em"); set("--pg-tc", L.tcolor || "inherit");
    if (el._fg) {                                         // a background with its own text colour (dark pages…)
      const soft = /^#[0-9a-f]{6}$/i.test(el._fg) ? el._fg + "b3" : el._fg;
      set("--pg-fg", el._fg); set("--pg-muted", soft);
      if (!L.accent) set("--pg-accent", soft);
      if (!L.tcolor) set("--pg-tc", el._fg);
    }
  }
  const place = (d, r) => Object.assign(d.style, { left: r[0] * 100 + "%", top: r[1] * 100 + "%", width: r[2] * 100 + "%", height: r[3] * 100 + "%" });
  function styleItem(slot, frame, img, it) {
    slot.style.transform = it && it.rot ? `rotate(${it.rot}deg)` : "";
    const key = (it && it.shape) || look().shape, shape = key && SHAPES[key] ? SHAPES[key][1] : "";
    slot.classList.toggle("shaped", !!shape);
    if (frame) { frame.style.borderRadius = it && it.round && !shape ? `${it.round}%` : ""; frame.style.clipPath = shape; }
    if (!img || !it) return;
    img.style.objectPosition = `${it.x ?? 50}% ${it.y ?? 50}%`;
    img.style.transformOrigin = `${it.x ?? 50}% ${it.y ?? 50}%`;
    img.style.transform = (it.zoom || 1) !== 1 ? `scale(${it.zoom})` : "";
    img.style.filter = (EFFECTS[it.fx] || EFFECTS.none)[1];
  }
  function styleExtra(d, x) {
    place(d, x.r);
    d.style.transform = (x.rot ? `rotate(${x.rot}deg)` : "") + (x.flip ? " scaleX(-1)" : "") + (x.flipV ? " scaleY(-1)" : "");
    const c = d.firstChild;
    if (x.kind !== "text") c.style.opacity = x.opacity ?? 1;
    else Object.assign(c.style, textStyle(x), { fontSize: `calc(${x.size || 3}em * var(--pg-fs))` });
  }

  // ── the page ──────────────────────────────────────────
  /** opts: {edit, res: "thumb" | pixel width of the page, print} */
  function pageEl(pg, opts = {}) {
    const f = fmt(), g = geomOf(pg);
    const idx = A.album.pages.indexOf(pg);
    const mine = !!opts.edit && pg === page();          // the selection belongs to the current page only
    const el = document.createElement("div");
    el.className = `al-page type-${pg.type}` + (g.bleed ? " bleed" : "") + (pg.free ? " free" : "") + (opts.edit ? " editable" : "");
    el.style.aspectRatio = `${f.w} / ${f.h}`;
    el.dataset.p = idx;
    const B = bgOf(pg, idx);
    el._fg = B && B.fg;
    applyLook(el);
    if (B) el.appendChild(bgEl(B, opts));
    if (B && B.notheme) el.style.setProperty("--pg-bgimg", "none");
    const Lk = look();
    if (Lk.pagedeco && !(B && B.deco) && pg.type !== "blank") el.appendChild(bgEl({ deco: Lk.pagedeco }, opts));
    if (Lk.tstyle) el.classList.add("ts-" + Lk.tstyle);
    if (Lk.frame) el.classList.add("fr-" + Lk.frame);
    const inn = document.createElement("div");
    inn.className = "al-in";
    el.appendChild(inn);

    const ed = (cls, value, ph, bind) => {
      const d = document.createElement("div");
      d.className = cls;
      d.textContent = value || "";
      if (opts.edit) { d.contentEditable = "plaintext-only"; d.dataset.ph = ph; d.spellcheck = false; d._bind = bind; }
      return d;
    };

    if (pg.type !== "text" && pg.type !== "blank") {
      const box = document.createElement("div");
      box.className = "al-photos";
      g.slots.forEach((s, i) => {
        const slot = document.createElement("div");
        slot.className = "al-slot" + (mine && isSel("slot", i) ? " sel" : "");
        slot.dataset.i = i;
        place(slot, s);
        const frame = document.createElement("div");
        const it = (pg.items || [])[i];
        frame.className = "al-frame" + (it && it.pid ? "" : it && it.sample ? " sample" : " empty");
        let img = null;
        if (it && it.pid) {
          img = document.createElement("img");
          const px = opts.res === "thumb" ? 0 : (opts.res || 1400) * Math.max(s[2], s[3] * f.h / f.w) * (it.zoom || 1);
          img.src = opts.res === "thumb" ? thumb(it.pid) : render(it.pid, px > 3000 ? 0 : px > 1900 ? 2560 : px > 1000 ? 1600 : 1000);
          if (!opts.print) img.loading = "lazy";
          img.draggable = false;
          img.onerror = () => { frame.classList.add("empty"); frame.innerHTML = "<span>photo introuvable</span>"; };
          frame.appendChild(img);
        } else if (it && it.sample) {
          img = document.createElement("img");
          img.src = asset(it.sample); img.draggable = false;
          if (it.sir) Object.assign(img.style, { position: "absolute", left: it.sir[0] * 100 + "%", top: it.sir[1] * 100 + "%",
                                                 width: it.sir[2] * 100 + "%", height: it.sir[3] * 100 + "%", objectFit: "fill", maxWidth: "none" });
          if (!opts.print) img.loading = "lazy";
          frame.appendChild(img);
          if (opts.edit) frame.insertAdjacentHTML("beforeend", `<span class="al-sample-tag">photo d'exemple</span>`);
        } else if (opts.edit) frame.innerHTML = "<b>+</b><span>Choisir une photo</span>";
        slot.appendChild(frame);
        styleItem(slot, frame, img, it);
        box.appendChild(slot);
      });
      // note blocks sit beside the photos – never on or under them
      (g.texts || []).forEach((s, k) => {
        const note = (pg.notes || [])[k] || {};
        if (!opts.edit && !note.h && !note.t) return;
        const d = document.createElement("div");
        d.className = "al-note" + (mine && isSel("note", k) ? " sel" : "");
        d.dataset.k = k;
        place(d, s);
        d.appendChild(ed("al-note-h", note.h, "Titre de la note", v => { noteOf(pg, k).h = v; }));
        d.appendChild(ed("al-note-t", note.t, "Écrivez ici un souvenir, une anecdote…", v => { noteOf(pg, k).t = v; }));
        d.lastChild.dataset.multi = "1";
        box.appendChild(d);
      });
      inn.appendChild(box);
    }
    if (pg.type !== "photos" && pg.type !== "blank") {
      const t = document.createElement("div");
      t.className = "al-covertext";
      t.appendChild(ed("al-title", pg.title, "Titre", v => { pg.title = v; }));
      if (pg.type !== "text" && (opts.edit || pg.subtitle)) t.appendChild(ed("al-subtitle", pg.subtitle, "Sous-titre", v => { pg.subtitle = v; }));
      if (pg.type !== "cover" && (opts.edit || pg.text)) {
        t.appendChild(ed("al-text", pg.text, pg.type === "text" ? "Votre texte…" : "Quelques mots…", v => { pg.text = v; }));
        if (pg.type === "text") t.lastChild.dataset.multi = "1";
      }
      inn.appendChild(t);
    }
    for (const x of decorFor(pg)) {                     // the theme's stickers: drawn, not selectable
      const d = document.createElement("div");
      d.className = "al-extra icon decor";
      const im = document.createElement("img");
      im.src = iconSrc(x); im.draggable = false; d.appendChild(im);
      styleExtra(d, x);
      inn.appendChild(d);
    }
    // free elements: logos / texts of this page, and those repeated on every page
    const extras = [];
    if (pg.type !== "blank") (A.album.overlays || []).forEach((x, i) => { if (pg.type !== "cover" || x.cover) extras.push([x, "over", i]); });
    (pg.extras || []).forEach((x, i) => extras.push([x, "extra", i]));
    for (const [x, k, i] of extras) {
      const d = document.createElement("div");
      d.className = `al-extra ${x.kind}` + (x.under ? " under" : "") + (mine && isSel(k, i) ? " sel" : "");
      d.dataset.k = k; d.dataset.i = i;
      if (x.kind !== "text") {
        const im = document.createElement("img");
        im.src = x.kind === "icon" ? iconSrc(x) : asset(x.src);
        im.draggable = false; d.appendChild(im);
        if (x.ir) {                                       // where the picture sits in its box (crop from a template)
          d.classList.add("cropped");
          Object.assign(im.style, { left: x.ir[0] * 100 + "%", top: x.ir[1] * 100 + "%", width: x.ir[2] * 100 + "%", height: x.ir[3] * 100 + "%" });
        }
        if (x.clip === "ellipse") d.style.clipPath = "ellipse(50% 50% at 50% 50%)";
      } else {
        const t = ed("al-xtext", x.text, "Texte", v => { x.text = v; });
        t.dataset.multi = "1";
        d.appendChild(t);
      }
      styleExtra(d, x);
      if (x.under) inn.insertBefore(d, inn.firstChild);   // a template's decoration that sits behind its photos
      else inn.appendChild(d);
    }
    if (opts.edit && A.safe) {
      const s = document.createElement("div");
      s.className = "al-safe";
      const mx = A.meta.safe_mm / f.w * 100, my = A.meta.safe_mm / f.h * 100;
      s.style.inset = `${my}% ${mx}%`;
      inn.appendChild(s);
    }
    return el;
  }

  /** layers of a background, bottom to top: colour / gradient, photo, pattern, decorative frame */
  function bgEl(B, opts = {}) {
    const bg = document.createElement("div");
    bg.className = "al-bg";
    const grad = gradCss(B);
    if (grad || B.color) bg.style.background = (grad ? grad + ", " : "") + (B.color || "transparent");
    if (B.src || (B.pid && A.photos[B.pid])) {
      const px = opts.res === "thumb" ? 0 : (opts.res || 1400);
      const url = B.src ? asset(B.src) : opts.res === "thumb" ? thumb(B.pid) : render(B.pid, px > 3000 ? 0 : px > 1900 ? 2560 : 1600);
      const filter = [B.blur ? `blur(${B.blur}em)` : "", B.gray ? "grayscale(1)" : "", B.sepia ? "sepia(.7)" : ""].filter(Boolean).join(" ");
      if (B.fit === "tile") {
        const t = document.createElement("div");
        t.className = "al-bg-tile";
        Object.assign(t.style, { backgroundImage: `url("${url}")`, backgroundSize: `${B.tile || 25}em auto`, opacity: B.opacity ?? .35, filter });
        bg.appendChild(t);
      } else {
        const im = document.createElement("img");
        im.src = url;
        Object.assign(im.style, { opacity: B.opacity ?? .35, objectFit: B.fit === "contain" ? "contain" : "cover", filter,
                                  transform: B.blur ? "scale(1.06)" : "" });
        im.draggable = false;
        im.onerror = () => im.remove();
        bg.appendChild(im);
      }
    }
    const pat = patCss(B.pat);
    if (pat) {
      const p = document.createElement("div");
      p.className = "al-bg-pat";
      p.style.background = pat;
      bg.appendChild(p);
    }
    if (B.deco && B.deco.style && B.deco.style !== "none") bg.appendChild(decoEl(B.deco));
    return bg;
  }

  // ── travel decorations: stickers placed by the theme (stable: driven by the page's id) ──
  function seeded(str) { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; }
  const palette = L => ({ A: L.accent || L.muted, B: L.accent2 || L.accent || L.muted, C: L.accent3 || "#f2b134", D: L.fg, W: "#ffffff" });
  function tripInfo() {
    const d = A.order.map(pid => A.photos[pid].date).find(Boolean);
    return { year: d ? d.slice(0, 4) : "" };
  }
  /** a sticker as a page element: centre (x, y) and width w in page fractions */
  function stickerItem(id, x, y, w, rot, pal, word) {
    const S = window.Stickers[id];
    if (!S) return null;
    const f = fmt(), h = w * S.ar * f.w / f.h;
    return { kind: "icon", id, svg: S.svg(pal, { word, ...tripInfo() }), r: [x - w / 2, y - h / 2, w, h], rot, opacity: 1 };
  }
  function decorFor(pg) {
    const L = look(), D = L.decor;
    if (!D || L.decorOn === false || pg.nodecor || pg.type === "blank") return [];
    const f = fmt(), ar = f.w / f.h, rnd = seeded(pg.id || "p"), pal = palette(L), out = [];
    const pick = list => list[Math.floor(rnd() * list.length)];
    const g = geomOf(pg), m = g.bleed ? 0 : L.margin / 100;
    const bottom = pg.type === "cover" ? .32 : pg.type === "chapter" ? .42 : 0;
    const box = [m, m * ar, 1 - 2 * m, 1 - 2 * m * ar - bottom];
    const P = (sx, sy) => [box[0] + sx * box[2], box[1] + sy * box[3]];
    const add = it => { if (it) out.push(it); };
    const tapes = [pal.C, pal.B, pal.A];
    const filled = g.slots.map((sl, i) => [sl, (pg.items || [])[i]]).filter(([, it]) => it && it.pid && pg.type !== "text");
    if (pg.type === "photos" && !g.bleed) {
      filled.slice(0, 4).forEach(([sl], k) => {
        if (D.tape && rnd() < .8) {
          const col = { ...pal, A: tapes[(k + Math.floor(rnd() * 3)) % 3] };
          if (rnd() < .5) { const [x, y] = P(sl[0] + sl[2] / 2, sl[1]); add(stickerItem("tape", x, y, Math.min(.17, sl[2] * box[2] * .42), (rnd() - .5) * 12, col)); }
          else {
            const w = Math.min(.12, sl[2] * box[2] * .3), [x1, y1] = P(sl[0], sl[1]), [x2, y2] = P(sl[0] + sl[2], sl[1] + sl[3]);
            add(stickerItem("tape", x1 + w * .18, y1 + w * .18 * ar, w, -40, col));
            add(stickerItem("tape", x2 - w * .18, y2 - w * .18 * ar, w, -40, { ...col, A: tapes[(k + 1) % 3] }));
          }
        }
      });
      if (D.stickers && filled.length && rnd() < (D.rate ?? .5)) {
        const [sl] = filled.reduce((a, b) => (b[0][2] * b[0][3] > a[0][2] * a[0][3] ? b : a));
        const corner = pick([[1, 1], [0, 1], [1, 0]]), [x, y] = P(sl[0] + sl[2] * corner[0], sl[1] + sl[3] * corner[1]);
        const w = .12, dx = corner[0] ? -w * .25 : w * .25, dy = corner[1] ? -w * .2 * ar : w * .2 * ar;
        add(stickerItem(pick(D.stickers), x + dx, y + dy, w, (rnd() - .5) * 24, pal, D.word));
      }
    } else if (pg.type === "cover" && D.cover) {
      const w = D.cover === "postmark" ? .24 : .19;
      add(stickerItem(D.cover, 1 - m - w * .45, box[1] + box[3] - w * .35 * ar, w, -10 + rnd() * 6, pal, D.word));
    } else if (pg.type === "chapter") {
      if (D.chapter === "route") add(stickerItem("route", .77, .87, .32, 0, pal, D.word));
      else if (D.chapter) add(stickerItem(D.chapter, .84, .8, .16, -8, pal, D.word));
      if (D.stickers && filled.length && rnd() < .6) { const [x, y] = P(0, 0); add(stickerItem(pick(D.stickers), x + .03, y + .05, .1, -12, pal, D.word)); }
    } else if (pg.type === "text" && D.stickers) {
      add(stickerItem(pick(D.stickers), .86, .16, .13, 8, pal, D.word));
    }
    return out;
  }

  // ══════════ editor chrome: tool rail + drawers on the left, contextual bar above the page ══════════
  const ICONS = {
    modeles: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/></svg>',
    mises: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M11 4v16M11 12h10"/></svg>',
    photos: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/></svg>',
    texte: '<svg viewBox="0 0 24 24"><path d="M5 7V4h14v3M12 4v16M9 20h6"/></svg>',
    stickers: '<svg viewBox="0 0 24 24"><path d="M14 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h8l7-7V6a3 3 0 0 0-3-3z"/><path d="M14 21v-4a3 3 0 0 1 3-3h4"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="9" r="1"/><path d="M8.5 13.5c1 1 2 1.4 3.5 1.4"/></svg>',
    fonds: '<svg viewBox="0 0 24 24"><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/></svg>',
    styles: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0 0 18c1.6 0 2.2-1 2.2-2.1 0-1-.9-1.5-.9-2.5s.9-1.5 2-1.5h2.2A4.5 4.5 0 0 0 22 10.4C22 6.3 17.5 3 12 3z"/><circle cx="7.5" cy="11" r="1.3"/><circle cx="10.5" cy="7" r="1.3"/><circle cx="15.5" cy="7.5" r="1.3"/></svg>',
  };
  const TOOLS = [["modeles", "Modèles"], ["mises", "Mise en page"], ["photos", "Photos"], ["texte", "Texte"],
                 ["stickers", "Stickers"], ["fonds", "Fonds"], ["styles", "Styles"]];
  try { A.tool = localStorage.getItem("ps-album-tool") || "modeles"; } catch { A.tool = "modeles"; }
  A.drawer = true;

  (function buildRail() {
    const rail = $("al-rail");
    for (const [k, label] of TOOLS) {
      const b = document.createElement("button");
      b.dataset.tool = k;
      b.innerHTML = `${ICONS[k]}<span>${label}</span>`;
      b.addEventListener("click", () => setTool(k));
      rail.appendChild(b);
    }
  })();
  function setTool(t, toggle = true) {
    if (toggle && A.tool === t && A.drawer) A.drawer = false;
    else { A.tool = t; A.drawer = true; }
    try { localStorage.setItem("ps-album-tool", A.tool); } catch { /* private mode */ }
    drawTool();
  }
  function drawTool() {
    if (!A.album) return;
    document.querySelectorAll("#al-rail button").forEach(b => b.classList.toggle("active", A.drawer && b.dataset.tool === A.tool));
    $("al-drawer").classList.toggle("closed", !A.drawer);
    $("al-drawer-title").textContent = (TOOLS.find(t => t[0] === A.tool) || [])[1] || "";
    document.querySelectorAll(".al-tool").forEach(s => { s.style.display = s.dataset.tool === A.tool ? "" : "none"; });
    if (!A.drawer) return;
    ({ modeles: drawModeles, mises: drawLayouts, photos: drawTray, texte: drawTexts, stickers: drawStickersTool, fonds: drawBg, styles: drawStyles })[A.tool]();
  }
  const PAGE_TOOLS = ["mises", "fonds", "stickers"];          // their content depends on the page shown

  // ── Modèles: every theme shown on the album's own cover and first photo page ──
  function withTheme(key, style, bg, fn) {
    const keep = [A.album.theme, A.album.style, A.album.bg];
    A.album.theme = key; A.album.style = style || {}; A.album.bg = bg ? { all: bg } : {};
    try { return fn(); } finally { [A.album.theme, A.album.style, A.album.bg] = keep; }
  }
  function themePreview(key, style, bg) {
    const d = document.createElement("div");
    d.className = "al-tc-pages";
    const sample = A.album.pages.find((p, i) => i > 1 && p.type === "photos" && (p.items || []).filter(x => x && x.pid).length >= 2) || A.album.pages[1];
    withTheme(key, style, bg, () => { for (const pg of [A.album.pages[0], sample].filter(Boolean)) d.appendChild(pageEl(pg, { res: "thumb" })); });
    return d;
  }
  function drawModeles() {
    drawMyThemes();
    const host = $("al-themes");
    host.innerHTML = "";
    const groups = [];
    for (const [k, t] of Object.entries(THEMES)) {
      const g = t.group || (t.travel ? "Voyage" : "Classiques");
      let e = groups.find(x => x[0] === g); if (!e) groups.push(e = [g, []]);
      e[1].push([k, t]);
    }
    const ORDER = ["Voyage", "Fêtes et famille", "Élégants", "Modernes", "Classiques"];
    groups.sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]));
    for (const [title, list] of groups) {
      host.insertAdjacentHTML("beforeend", `<div class="section-label">${title}</div>`);
      const grid = document.createElement("div"); grid.className = "al-tcards";
      for (const [k, t] of list) {
        const c = document.createElement("button");
        c.className = "al-tcard" + (A.album.theme === k && !A.album.utheme ? " active" : "");
        c.appendChild(themePreview(k));
        const lab = document.createElement("span"); lab.textContent = t.label; c.appendChild(lab);
        // a model is a whole look: its own background replaces the album-wide ones (a page's own background stays)
        c.addEventListener("click", () => { A.album.theme = k; A.album.style = {}; A.album.utheme = null; A.album.bg = {}; commit(); toast(`Modèle « ${t.label} »`, "info", 1500); });
        grid.appendChild(c);
      }
      host.appendChild(grid);
    }
  }

  // ── Texte: ready-made text blocks, in the theme's fonts and colours ──
  const TOK = { accent: "var(--pg-accent)", accent2: "var(--pg-accent2)", fg: "var(--pg-fg)", muted: "var(--pg-muted)" };
  const tok = v => TOK[v] || v;
  /** a colour token as a real colour (icons are drawn as images: no CSS variables there) */
  const tokHex = v => { const L = look(); return ({ accent: L.accent || L.muted, accent2: L.accent2 || L.accent || L.muted, fg: L.fg, muted: L.muted })[v] || v; };
  const albumWord = () => A.album.name.replace(/_/g, " ");
  const TEXTS = () => [
    { n: "Titre", items: [{ text: "Votre titre", size: 7, bold: true, font: "title" }] },
    { n: "Sous-titre", items: [{ text: "Un sous-titre", size: 4, font: "title" }] },
    { n: "Petit texte", items: [{ text: "Écrivez ici un souvenir, une anecdote, ce que vous avez ressenti…", size: 2.3, font: "text", align: "left", w: .38 }] },
    { combo: 1, items: [{ text: "Bonjour de", ff: look().script || "Segoe Script", size: 4.2, color: "accent2", dy: -.075 },
                        { text: albumWord(), font: "title", size: 9, bold: true, upper: true, color: "accent", dy: .02 }] },
    { combo: 1, items: [{ text: "Carnet de route", size: 2.6, bold: true, upper: true, ls: .25, box: "fill", color: "#ffffff", boxc: "accent", w: .34 }] },
    { combo: 1, items: [{ text: (tripInfo().year ? `Été ${tripInfo().year}` : "Été"), size: 3.4, bold: true, upper: true, ls: .18, box: "outline", color: "accent", w: .3 }] },
    { combo: 1, items: [{ text: "Jour 1", font: "title", size: 8, bold: true, dy: -.05 },
                        { text: "Ce qu'on a vu, ce qui nous a fait rire…", size: 2.3, italic: true, color: "muted", dy: .06, w: .45 }] },
    { combo: 1, items: [{ text: "« Le plus beau voyage, c'est celui qu'on n'a pas encore fait. »", ff: look().script || "Segoe Script", size: 3.2, color: "accent", w: .6 }] },
    { combo: 1, items: [{ text: "📍 Nom du lieu", size: 3, bold: true }] },
    { combo: 1, items: [{ text: "Souvenirs", ff: look().script || "Segoe Script", size: 9.5, color: "accent" }] },
    { combo: 1, items: [{ text: "À retenir\n• \n• \n• ", size: 2.4, align: "left", w: .3, bold: false, font: "text" }] },
    { combo: 1, items: [{ text: "ROAD TRIP", font: "title", size: 6, bold: true, upper: true, box: "fill", color: "#ffffff", boxc: "accent2", w: .44, rot: -3 }] },
    { combo: 1, items: [{ text: "Notre mariage", ff: "Great Vibes", size: 8, color: "accent", dy: -.04 },
                        { text: "12 · 06 · 2026", ff: "Cormorant Garamond", size: 2.6, upper: true, ls: .3, color: "muted", dy: .07, w: .4 }] },
    { combo: 1, items: [{ text: "Bienvenue", ff: "Pacifico", size: 5.5, color: "accent", dy: -.05 }, { text: "petit cœur", ff: "Quicksand", size: 3, bold: true, color: "accent2", dy: .05 }] },
    { combo: 1, items: [{ text: "Joyeux", ff: "Pacifico", size: 4, color: "accent2", dy: -.07 }, { text: "anniversaire", ff: "Fredoka", size: 6.5, bold: true, upper: true, color: "accent", dy: .02, w: .6 }] },
    { combo: 1, items: [{ text: "Joyeux Noël", ff: "Dancing Script", size: 8, bold: true, color: "accent" }] },
    { combo: 1, items: [{ text: "Best of", ff: "Anton", size: 9, upper: true, dy: -.05 }, { text: (tripInfo().year || "2026"), ff: "Anton", size: 9, color: "accent", dy: .08 }] },
    { combo: 1, items: [{ text: "Famille", ff: "Caveat", size: 9, bold: true, color: "accent" }] },
    { combo: 1, items: [{ text: "SOUVENIRS", ff: "Cinzel", size: 4.5, bold: true, ls: .3, dy: -.04, w: .5 }, { text: "de vacances", ff: "Great Vibes", size: 4.5, color: "accent", dy: .05 }] },
    { combo: 1, items: [{ text: "Summer", ff: "Pacifico", size: 7.5, color: "accent", dy: -.03 }, { text: "VIBES", ff: "Bebas Neue", size: 4, ls: .5, color: "accent2", dy: .08, w: .3 }] },
    { combo: 1, items: [{ text: "Le temps d'un été", ff: "Playfair Display", size: 5, italic: true, w: .6 }] },
  ];
  function textStyle(x) {
    return {
      fontFamily: x.ff ? FALLBACK(x.ff) : `var(--pg-${x.font === "title" ? "title" : "text"})`, fontWeight: x.bold ? 700 : "",
      fontStyle: x.italic ? "italic" : "", textTransform: x.upper ? "uppercase" : "", letterSpacing: x.ls ? x.ls + "em" : "",
      color: x.color ? tok(x.color) : "", textAlign: x.align || "center",
      background: x.box === "fill" ? tok(x.boxc || "accent") : "", border: x.box === "outline" ? `.12em solid ${tok(x.color || "fg")}` : "",
      padding: x.box ? ".15em .5em" : "",
      justifyContent: { top: "flex-start", bottom: "flex-end" }[x.va] || "", lineHeight: x.lh ? Math.max(.75, x.lh) : "",
    };
  }
  function addTexts(items, cx = .5, cy = .5, pg = page()) {
    const f = fmt(), ar = f.w / f.h;
    pg.extras = pg.extras || [];
    for (const it of items) {
      const lines = String(it.text).split("\n").length, w = it.w || Math.min(.8, Math.max(.2, it.text.length * it.size * .0062 + .06));
      const h = Math.max(.05, lines * it.size * 1.45 / 100 * ar * (it.box ? 1.35 : 1));
      const { dy, w: _w, ...x } = it;
      pg.extras.push({ id: uid(), kind: "text", ...x, r: [cx - w / 2, cy + (dy || 0) - h / 2, w, h] });
    }
    A.sel = { k: "extra", i: pg.extras.length - 1 };
    commit();
    // straight into typing: select the new text
    requestAnimationFrame(() => {
      const el = [...document.querySelectorAll(`#al-canvas .al-page[data-p="${A.album.pages.indexOf(pg)}"] .al-extra.text .al-xtext`)].pop();
      if (el) { el.focus(); const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    });
  }
  function drawTexts() {
    const host = $("al-texts"), L = look();
    host.innerHTML = `<p class="al-tip">Cliquez pour ajouter le texte au milieu de la page, ou glissez-le où vous voulez. Ensuite, tapez simplement votre texte.</p>`;
    const fake = document.createElement("div");            // the theme's fonts and colours for the previews
    fake.className = "al-page al-text-host";
    applyLook(fake);
    const mk = (T, i) => {
      const b = document.createElement("button");
      b.className = T.combo ? "al-tcombo" : "al-tbasic";
      b.draggable = true;
      for (const it of T.items) {
        const d = document.createElement("div");
        d.textContent = it.text;
        Object.assign(d.style, textStyle(it), { fontSize: (T.combo ? it.size * 2.1 : it.size * 2.6) + "px", transform: it.rot ? `rotate(${it.rot}deg)` : "",
                                                 whiteSpace: "pre-wrap", display: it.box ? "inline-block" : "block" });
        b.appendChild(d);
      }
      b.addEventListener("click", () => addTexts(TEXTS()[i].items));
      b.addEventListener("dragstart", e => startDrag(e, { text: i }, b));
      b.addEventListener("dragend", endDrag);
      return b;
    };
    const list = TEXTS();
    list.filter(T => !T.combo).forEach(T => fake.appendChild(mk(T, list.indexOf(T))));
    fake.insertAdjacentHTML("beforeend", `<div class="section-label">Combinaisons</div>`);
    const g = document.createElement("div"); g.className = "al-tcombos";
    list.filter(T => T.combo).forEach(T => g.appendChild(mk(T, list.indexOf(T))));
    fake.appendChild(g);
    host.appendChild(fake);
  }

  // ── ready-made pages: a layout with its texts and stickers, positions in page fractions ──
  const T = (text, x, y, w, o = {}) => ({ t: "text", text, x, y, w, ...o });
  const K = (id, x, y, w, rot = 0) => ({ t: "sticker", id, x, y, w, rot });
  const DESIGNS = () => [
    { n: "Carte postale", layout: "1p", parts: [T("Bonjour de", .5, .12, .5, { ff: look().script || "Segoe Script", size: 4.2, color: "accent2" }),
                                                T(albumWord(), .5, .86, .8, { font: "title", size: 7, bold: true, upper: true, color: "accent" }), K("stamp", .9, .14, .09, 6)] },
    { n: "Polaroid et légende", layout: "1c", parts: [K("tape", .5, .15, .2, -3), T("Un moment à retenir…", .5, .93, .6, { ff: "Caveat", size: 3.4 })] },
    { n: "Trio scrapbook", layout: "3k", parts: [K("tape", .14, .08, .12, -35), K("tape", .8, .05, .12, 30), K("heart", .9, .9, .08, 10),
                                                 T("Nos meilleurs moments", .28, .93, .5, { ff: "Caveat", size: 3.6, bold: true, color: "accent" })] },
    { n: "Grand titre", layout: "tt1", parts: [T("Le grand jour", .5, .09, .8, { font: "title", size: 6.5, bold: true })] },
    { n: "Citation", layout: "q1", parts: [T("“", .1, .22, .1, { ff: "Playfair Display", size: 14, color: "accent" }),
                                           T("Le bonheur est la seule chose qui se double si on le partage.", .29, .5, .44, { ff: "Playfair Display", size: 3.2, italic: true }),
                                           T("Albert Schweitzer", .29, .72, .44, { size: 2, upper: true, ls: .25, color: "muted" })] },
    { n: "Journée de voyage", layout: "2tb", parts: [K("route", .74, .92, .3), T("Jour 1", .2, .9, .3, { font: "title", size: 5, bold: true, color: "accent" })] },
    { n: "Mosaïque", layout: "9", parts: [T("Best of", .5, .5, .3, { ff: "Anton", size: 6, upper: true, box: "fill", color: "#ffffff", boxc: "accent", rot: -4 })] },
    { n: "Anniversaire", layout: "1c", parts: [K("balloon", .1, .2, .1, -8), K("balloon", .9, .25, .09, 8), K("sparkle", .86, .86, .08),
                                               T("Joyeux anniversaire", .5, .93, .7, { ff: "Pacifico", size: 3.6, color: "accent" })] },
  ];
  function designExtras(D) {
    const L = look(), pal = palette(L), f = fmt(), ar = f.w / f.h;
    return D.parts.map(p => {
      if (p.t === "sticker") {
        const it = stickerItem(p.id, p.x, p.y, p.w, p.rot, pal, (L.decor && L.decor.word) || albumWord());
        return { id: uid(), kind: "icon", svg: it.svg, r: it.r, rot: p.rot, opacity: 1, name: "sticker:" + p.id };
      }
      const { t, x, y, w, ...o } = p, size = o.size || 3, lines = Math.ceil(p.text.length * size * .0062 / w) || 1;
      const h = Math.max(.05, lines * size * 1.45 / 100 * ar);
      return { id: uid(), kind: "text", text: p.text, size, font: "text", ...o, r: [x - w / 2, y - h / 2, w, h] };
    });
  }

  // ── Stickers ──
  function addSticker(id, cx = .5, cy = .5, pg = page()) {
    const L = look(), w = id === "route" ? .34 : id === "tape" ? .16 : .14;
    const it = stickerItem(id, cx, cy, w, 0, palette(L), (L.decor && L.decor.word) || albumWord());
    pg.extras = pg.extras || [];
    pg.extras.push({ id: uid(), kind: "icon", svg: it.svg, r: it.r, rot: 0, opacity: 1, name: "sticker:" + id });
    A.cur = A.album.pages.indexOf(pg);
    A.sel = { k: "extra", i: pg.extras.length - 1 };
    commit();
  }
  function drawStickersTool() {
    drawDecor();
    const L = look(), pal = palette(L), grid = $("al-stk-grid"), word = (L.decor && L.decor.word) || albumWord();
    grid.innerHTML = "";
    const cats = ["Voyage", "Fête", "Nature"];
    for (const [id, S] of Object.entries(window.Stickers).sort((a, b) => cats.indexOf(a[1].cat) - cats.indexOf(b[1].cat))) {
      if (grid.lastElementChild?.dataset.cat !== S.cat && !grid.querySelector(`[data-head="${S.cat}"]`)) {
        const h = document.createElement("div"); h.className = "al-stk-head"; h.dataset.head = S.cat; h.textContent = { Voyage: "Voyage", Fête: "Fêtes et famille", Nature: "Nature et saisons" }[S.cat] || S.cat;
        grid.appendChild(h);
      }
      const b = document.createElement("button");
      b.className = "al-stk-cell"; b.title = S.n; b.draggable = true; b.dataset.cat = S.cat;
      const im = document.createElement("img"); im.alt = ""; im.draggable = false;
      im.src = iconSrc({ svg: S.svg(pal, { word, ...tripInfo() }) });
      b.appendChild(im);
      b.addEventListener("click", () => addSticker(id));
      b.addEventListener("dragstart", e => startDrag(e, { sticker: id }, b));
      b.addEventListener("dragend", endDrag);
      grid.appendChild(b);
    }
  }

  // ── Styles: colours, fonts, title look, photo frames ──
  const FONTPAIRS = [
    ["Classique", { title: "Georgia", text: "Georgia", weight: 400, stretch: "normal", upper: false, tls: 0 }],
    ["Moderne", { title: "Bahnschrift", text: "Segoe UI", weight: 700, stretch: "condensed", upper: true, tls: .02 }],
    ["Manuscrit", { title: "Ink Free", text: "Candara", weight: 700, stretch: "normal", upper: false, tls: 0 }],
    ["Élégant", { title: "Palatino Linotype", text: "Constantia", weight: 400, stretch: "normal", upper: false, tls: .04 }],
    ["Rétro", { title: "Franklin Gothic Medium", text: "Trebuchet MS", weight: 400, stretch: "normal", upper: true, tls: .03 }],
    ["Script", { title: "Segoe Script", text: "Bahnschrift", weight: 400, stretch: "normal", upper: false, tls: 0 }],
    ["Affiche", { title: "Impact", text: "Segoe UI", weight: 400, stretch: "normal", upper: true, tls: .02 }],
    ["Léger", { title: "Segoe UI Light", text: "Segoe UI", weight: 300, stretch: "normal", upper: true, tls: .18 }],
    ["Magazine", { title: "Playfair Display", text: "Montserrat", weight: 900, stretch: "normal", upper: false, tls: 0 }],
    ["Romantique", { title: "Great Vibes", text: "Cormorant Garamond", weight: 400, stretch: "normal", upper: false, tls: 0, script: "Great Vibes" }],
    ["Chic", { title: "Cinzel", text: "Raleway", weight: 700, stretch: "normal", upper: true, tls: .12 }],
    ["Poster", { title: "Bebas Neue", text: "Montserrat", weight: 400, stretch: "normal", upper: true, tls: .03 }],
    ["Doux", { title: "Fredoka", text: "Quicksand", weight: 700, stretch: "normal", upper: false, tls: 0 }],
    ["Carnet", { title: "Caveat", text: "Kalam", weight: 700, stretch: "normal", upper: false, tls: 0 }],
    ["Plage", { title: "Pacifico", text: "Nunito", weight: 400, stretch: "normal", upper: false, tls: 0 }],
    ["Vintage", { title: "Special Elite", text: "Libre Baskerville", weight: 400, stretch: "normal", upper: false, tls: 0 }],
    ["Néo-rétro", { title: "Righteous", text: "Poppins", weight: 400, stretch: "normal", upper: false, tls: 0 }],
    ["Élégant 2", { title: "DM Serif Display", text: "Lora", weight: 400, stretch: "normal", upper: false, tls: 0 }],
    ["Gras", { title: "Anton", text: "Poppins", weight: 400, stretch: "normal", upper: true, tls: .02 }],
    ["Bohème", { title: "Cormorant Garamond", text: "Josefin Sans", weight: 600, stretch: "normal", upper: true, tls: .14 }],
  ];
  const TSTYLES = [["", "Simple"], ["banner", "Bandeau"], ["label", "Étiquette"], ["stamp", "Tampon"], ["script", "Manuscrit"], ["postcard", "Carte postale"]];
  function setStyle(o) {
    A.album.style = { ...(A.album.style || {}), ...o };
    A.album.utheme = null;
    commit();
  }
  function drawStyles() {
    const host = $("al-styles"), L = look();
    host.innerHTML = "";
    const sec = (t, tip) => host.insertAdjacentHTML("beforeend", `<div class="section-label">${t}</div>` + (tip ? `<p class="al-tip">${tip}</p>` : ""));
    sec("Couleurs", "Recolore tout l'album : fond, textes, titres et stickers.");
    const pals = document.createElement("div"); pals.className = "al-pals big";
    for (const [n, bgc, fg, muted, accent] of PALETTES) {
      const b = document.createElement("button"); b.className = "al-pal"; b.title = n;
      b.innerHTML = [bgc, accent, fg, muted].map(c => `<i style="background:${c}"></i>`).join("");
      b.addEventListener("click", () => {
        const all = (A.album.bg || {}).all;
        if (all) { if (all.color) all.color = bgc; if (all.pat) all.pat.c = accent; if (all.deco && all.deco.c) all.deco.c = accent; delete all.fg; }
        setStyle({ bg: bgc, fg, muted, accent, accent2: muted, tcolor: undefined });
      });
      pals.appendChild(b);
    }
    host.appendChild(pals);
    sec("Polices");
    const fp = document.createElement("div"); fp.className = "al-fpairs";
    for (const [n, o] of FONTPAIRS) {
      const b = document.createElement("button");
      b.className = "al-fpair" + (L.title === o.title && L.text === o.text ? " active" : "");
      b.innerHTML = `<b style="font-family:${FALLBACK(o.title).replace(/"/g, "'")};font-weight:${o.weight};font-stretch:${o.stretch};${o.upper ? "text-transform:uppercase;" : ""}letter-spacing:${o.tls}em">${n}</b>` +
                    `<span style="font-family:${FALLBACK(o.text).replace(/"/g, "'")}">Le texte de vos pages</span>`;
      b.addEventListener("click", () => setStyle(o));
      fp.appendChild(b);
    }
    host.appendChild(fp);
    sec("Titres");
    const ts = document.createElement("div"); ts.className = "al-tstyles";
    for (const [k, n] of TSTYLES) {
      const b = document.createElement("button");
      b.className = "al-tsbtn" + ((L.tstyle || "") === k ? " active" : "");
      const s = document.createElement("div");
      s.className = "al-page al-tsample" + (k ? " ts-" + k : "");
      applyLook(s);
      s.innerHTML = `<div class="al-title">${n}</div>`;
      b.appendChild(s);
      b.addEventListener("click", () => setStyle({ tstyle: k }));
      ts.appendChild(b);
    }
    host.appendChild(ts);
    sec("Photos et décor");
    const tg = document.createElement("div"); tg.className = "al-toggles";
    const toggle = (label, on, fn, hint) => {
      const b = document.createElement("button");
      b.className = "al-toggle" + (on ? " on" : ""); b.title = hint || "";
      b.innerHTML = `<i></i><span>${label}</span>`;
      b.addEventListener("click", fn);
      tg.appendChild(b);
    };
    toggle("Photos façon polaroid", L.frame === "polaroid", () => setStyle({ frame: L.frame === "polaroid" ? "" : "polaroid" }));
    toggle("Photos légèrement penchées", (L.tilt || 0) > 0, () => setStyle({ tilt: (L.tilt || 0) > 0 ? 0 : 1.8, shadow: true }));
    toggle("Ombre sous les photos", !!L.shadow, () => setStyle({ shadow: !L.shadow }));
    toggle("Coins arrondis", (L.radius || 0) > 0, () => setStyle({ radius: (L.radius || 0) > 0 ? 0 : 1.4 }));
    toggle("Stickers automatiques", !!L.decor && L.decorOn !== false, () => {
      const on = !!L.decor && L.decorOn !== false;
      setStyle(on ? { decorOn: false } : { decorOn: true, ...(L.decor ? {} : { decor: THEMES.roadtrip.decor }) });
    }, "Le modèle pose du washi tape, des tampons et des stickers sur les pages");
    host.appendChild(tg);
    drawCustom();
  }

  // ── contextual bar: what can be done with the selected thing, as buttons ──
  let popEl = null;
  const closePop = () => { if (popEl) { popEl.remove(); popEl = null; } };
  document.addEventListener("pointerdown", e => { if (popEl && !popEl.contains(e.target) && !e.target.closest(".al-cbtn")) closePop(); });
  function pop(btn, build) {
    const was = popEl && popEl._btn === btn;
    closePop();
    if (was) return;
    popEl = document.createElement("div");
    popEl.className = "al-pop"; popEl._btn = btn;
    build(popEl);
    $("al-ctx").appendChild(popEl);
    const bar = $("al-ctx").getBoundingClientRect(), r = btn.getBoundingClientRect();
    popEl.style.left = Math.max(4, Math.min(r.left - bar.left, bar.width - popEl.offsetWidth - 4)) + "px";
  }
  function drawProps() {
    const bar = $("al-ctx");
    if (!bar || !A.album || !page()) return;
    closePop();
    bar.innerHTML = "";
    const pg = page(), cur = selected();
    const B = (ico, label, fn, o = {}) => {
      const b = document.createElement("button");
      b.className = "al-cbtn" + (o.cls ? " " + o.cls : "") + (o.active ? " active" : "");
      b.innerHTML = (ico ? `<span class="i">${ico}</span>` : "") + (label ? `<span>${label}</span>` : "");
      b.title = o.title || label || "";
      b.addEventListener("click", e => { e.stopPropagation(); fn(b, e); });
      bar.appendChild(b); return b;
    };
    const sep = () => bar.appendChild(Object.assign(document.createElement("i"), { className: "al-csep" }));
    const tip = t => bar.appendChild(Object.assign(document.createElement("span"), { className: "al-ctip", textContent: t }));
    const name = t => bar.appendChild(Object.assign(document.createElement("span"), { className: "al-cname", textContent: t }));
    const live = () => { drawCanvas(); scheduleSave(); };
    const done = () => { pushHistory(); scheduleSave(); drawCanvas(); drawStrip(); };
    const slider = (btn, label, get, set, min, max, step, show) => pop(btn, p => {
      p.innerHTML = `<div class="al-pop-row"><span>${label}</span><b></b></div>`;
      const r = document.createElement("input"); r.type = "range"; r.min = min; r.max = max; r.step = step; r.value = get();
      const out = p.querySelector("b"), upd = () => { out.textContent = show ? show(+r.value) : r.value; };
      upd();
      r.addEventListener("input", () => { set(+r.value); upd(); live(); });
      r.addEventListener("change", done);
      p.appendChild(r);
    });
    const colors = (btn, get, set) => pop(btn, p => {
      const L = look(), list = [["accent", L.accent || L.muted], ["accent2", L.accent2 || L.muted], ["fg", L.fg], ["muted", L.muted], ["#ffffff", "#ffffff"], ["#000000", "#000000"]];
      p.innerHTML = `<div class="al-pop-row"><span>Couleurs du modèle</span></div>`;
      const g = document.createElement("div"); g.className = "al-pop-cols";
      for (const [v, c] of list) {
        const s = document.createElement("button"); s.style.background = c; s.className = get() === v ? "active" : "";
        s.addEventListener("click", () => { set(v); done(); drawProps(); });
        g.appendChild(s);
      }
      const pick = document.createElement("input"); pick.type = "color";
      const cur = get(); pick.value = /^#/.test(cur || "") ? cur : "#333333"; pick.title = "Autre couleur";
      pick.addEventListener("input", () => { set(pick.value); live(); });
      pick.addEventListener("change", () => { done(); drawProps(); });
      g.appendChild(pick);
      p.appendChild(g);
    });

    if (!cur) {
      const kinds = { cover: "Couverture", chapter: "Page de chapitre", text: "Page de texte", photos: "Page de photos", blank: "Page blanche" };
      name(`Page ${A.cur + 1} · ${kinds[pg.type] || ""}`);
      if (pg.type === "photos") B("▦", "Changer la mise en page", () => setTool("mises", false));
      B("◐", "Fond", () => setTool("fonds", false));
      if (look().decor && look().decorOn !== false && !pg.nodecor) B("✿", "Autres stickers", () => { pg.id = uid(); commit(); }, { title: "Tire d'autres stickers pour cette page" });
      sep();
      B("⧉", "Dupliquer", () => duplicatePage(A.cur), { title: "Dupliquer cette page" });
      B("▢", "Zone sûre", () => { A.safe = !A.safe; drawCanvas(); drawProps(); }, { active: A.safe, title: "Montre la marge à respecter pour l'impression (textes et logos à l'intérieur)" });
      if (pg.type !== "cover") B("🗑", "", () => deletePage(A.cur), { cls: "danger", title: "Supprimer cette page (les photos restent disponibles)" });
      tip("Cliquez sur une photo, un texte ou un sticker pour le modifier");
      return;
    }
    if (cur.kind === "slot") {
      const i = A.sel.i, it = cur.it;
      if (!it || !it.pid) {
        name(it && it.sample ? "Photo d'exemple du modèle" : "Cadre vide");
        B("＋", it && it.sample ? "Mettre ma photo" : "Choisir une photo", () => openPicker(i), { cls: "primary" });
        if (it && it.sample) B("⌫", "Retirer l'exemple", () => { delete it.sample; commit(); }, { title: "Laisse le cadre vide" });
        if (pg.type === "photos" || pg.free) B("🗑", "Supprimer le cadre", () => { const g = ensureGeom(pg); g.slots.splice(i, 1); (pg.items || []).splice(i, 1); A.sel = null; commit(); }, { cls: "danger" });
        tip("…ou glissez une photo depuis le panneau Photos");
        return;
      }
      name("Photo");
      B("⇄", "Remplacer", () => openPicker(i));
      B("🔍", "Zoom", b => slider(b, "Zoom", () => it.zoom || 1, v => { it.zoom = v; }, 1, 4, .02, v => Math.round(v * 100) + " %"));
      B("✨", "Filtres", b => pop(b, p => {
        p.innerHTML = `<div class="al-pop-row"><span>Filtres</span></div>`;
        const g = document.createElement("div"); g.className = "al-pop-fx";
        for (const [k, [label, css]] of Object.entries(EFFECTS)) {
          const c = document.createElement("button"); c.className = (it.fx || "none") === k ? "active" : "";
          c.innerHTML = `<img src="${thumb(it.pid)}" style="filter:${css}"/><span>${label}</span>`;
          c.addEventListener("click", () => { it.fx = k; done(); drawProps(); });
          g.appendChild(c);
        }
        p.appendChild(g);
      }));
      B("⬠", "Forme", b => pop(b, p => {
        p.innerHTML = `<div class="al-pop-row"><span>Forme du cadre</span></div>`;
        const g = document.createElement("div"); g.className = "al-shapes";
        for (const [k, [label, clip]] of Object.entries(SHAPES)) {
          const s = document.createElement("button"); s.className = "al-shape" + ((it.shape || look().shape || "rect") === k ? " active" : ""); s.title = label;
          s.innerHTML = "<i></i>"; s.firstChild.style.clipPath = clip;
          s.addEventListener("click", () => { it.shape = k; done(); drawProps(); });
          g.appendChild(s);
        }
        p.appendChild(g);
      }));
      B("◜", "Coins", b => slider(b, "Coins arrondis", () => it.round || 0, v => { it.round = v; }, 0, 50, 1, v => v + " %"));
      B("⟳", "Pivoter", b => slider(b, "Rotation", () => it.rot || 0, v => { it.rot = v; }, -20, 20, .5, v => v + "°"));
      sep();
      B("↺", "", () => { Object.assign(it, { x: 50, y: 50, zoom: 1, rot: 0 }); commit(); }, { title: "Recentrer la photo" });
      B("⌫", "", () => { pg.items[i] = null; commit(); }, { title: "Retirer la photo (le cadre reste)" });
      if (pg.type === "photos" || pg.free) B("🗑", "", () => { const g = ensureGeom(pg); g.slots.splice(i, 1); (pg.items || []).splice(i, 1); A.sel = null; commit(); }, { cls: "danger", title: "Supprimer le cadre" });
      tip("Glissez dans la photo pour la recadrer · molette : zoom · coins : taille");
      return;
    }
    if (cur.kind === "note") {
      name("Bloc de texte");
      B("🗑", "Supprimer le bloc", () => { const g = ensureGeom(pg); g.texts.splice(A.sel.i, 1); (pg.notes || []).splice(A.sel.i, 1); A.sel = null; commit(); }, { cls: "danger" });
      tip("Cliquez dans le texte pour l'écrire · tirez les coins pour le redimensionner");
      return;
    }
    const x = cur.x, over = A.sel.k === "over", list = over ? A.album.overlays : pg.extras;
    if (x.kind === "text") {
      name("Texte");
      B("Aa", x.ff || (x.font === "title" ? "Police des titres" : "Police du texte"), b => pop(b, p => {
        p.classList.add("al-pop-fonts");
        const opt = (label, family, set) => { const c = document.createElement("button"); c.textContent = label; c.style.fontFamily = family;
          c.addEventListener("click", () => { set(); done(); drawProps(); }); p.appendChild(c); };
        opt("Police des titres du modèle", "var(--pg-title)", () => { delete x.ff; x.font = "title"; });
        opt("Police du texte du modèle", "var(--pg-text)", () => { delete x.ff; x.font = "text"; });
        for (const [g, list] of FONT_GROUPS()) {
          p.insertAdjacentHTML("beforeend", `<div class="al-pop-head">${g}</div>`);
          for (const f of list) opt(f, FALLBACK(f), () => { x.ff = f; });
        }
        p.querySelectorAll("button").forEach(c => { if (c.style.fontFamily === "var(--pg-title)" || c.style.fontFamily === "var(--pg-text)") c.style.fontFamily = ""; });
      }), { cls: "wide" });
      B("−", "", () => { x.size = Math.max(1, +(x.size / 1.12).toFixed(2)); done(); }, { title: "Plus petit" });
      B("", String(Math.round((x.size || 3) * 10) / 10), b => slider(b, "Taille", () => x.size || 3, v => { x.size = v; }, 1, 16, .1), { cls: "num", title: "Taille" });
      B("+", "", () => { x.size = Math.min(16, +((x.size || 3) * 1.12).toFixed(2)); done(); }, { title: "Plus grand" });
      B(`<i class="al-colordot" style="background:${tok(x.color || "fg")}"></i>`, "", b => colors(b, () => x.color || "fg", v => { x.color = v; }), { title: "Couleur" });
      B("<b>B</b>", "", () => { x.bold = !x.bold; done(); drawProps(); }, { active: x.bold, title: "Gras" });
      B("<i>I</i>", "", () => { x.italic = !x.italic; done(); drawProps(); }, { active: x.italic, title: "Italique" });
      B("AA", "", () => { x.upper = !x.upper; done(); drawProps(); }, { active: x.upper, title: "Majuscules" });
      const AL = { left: "⇤", center: "↔", right: "⇥" };
      B(AL[x.align || "center"], "", () => { x.align = { left: "center", center: "right", right: "left" }[x.align || "center"]; done(); drawProps(); }, { title: "Alignement" });
      B("▭", "Fond", b => pop(b, p => {
        p.innerHTML = `<div class="al-pop-row"><span>Fond du texte</span></div>`;
        const g = document.createElement("div"); g.className = "al-pop-list";
        for (const [k, label] of [["", "Aucun"], ["fill", "Étiquette pleine"], ["outline", "Encadré"]]) {
          const c = document.createElement("button"); c.textContent = label; c.className = (x.box || "") === k ? "active" : "";
          c.addEventListener("click", () => { if (k) x.box = k; else delete x.box; if (k === "fill" && !x.boxc) { x.boxc = "accent"; x.color = "#ffffff"; } done(); drawProps(); });
          g.appendChild(c);
        }
        p.appendChild(g);
        if (x.box === "fill") { const c = document.createElement("button"); c.className = "btn btn-ghost"; c.textContent = "Couleur de l'étiquette…";
          c.addEventListener("click", () => colors(b, () => x.boxc || "accent", v => { x.boxc = v; })); p.appendChild(c); }
      }));
      B("⟳", "", b => slider(b, "Rotation", () => x.rot || 0, v => { x.rot = v; }, -45, 45, .5, v => v + "°"), { title: "Pivoter" });
    } else {
      name(x.kind === "image" ? "Image" : (x.name || "").startsWith("sticker:") ? "Sticker" : "Icône");
      if (x.kind === "icon" && x.svg.includes("currentColor"))
        B(`<i class="al-colordot" style="background:${x.color || "#222"}"></i>`, "Couleur", b => colors(b, () => x.color || "#222222", v => { x.color = tokHex(v); }));
      B("◐", "Transparence", b => slider(b, "Opacité", () => x.opacity ?? 1, v => { x.opacity = v; }, .05, 1, .01, v => Math.round(v * 100) + " %"));
      B("⟳", "Pivoter", b => slider(b, "Rotation", () => x.rot || 0, v => { x.rot = v; }, -180, 180, 1, v => v + "°"));
      B("⇋", "", () => { x.flip = !x.flip; done(); drawProps(); }, { active: x.flip, title: "Miroir" });
      if (x.kind === "image" && pg.free && !over) B("▣", "En cadre photo", () => {
        pg.geom.slots.push([...x.r]); pg.items = pg.items || [];
        while (pg.items.length < pg.geom.slots.length - 1) pg.items.push(null);
        pg.items.push(x.rot ? { rot: x.rot } : null);
        pg.extras.splice(A.sel.i, 1);
        A.sel = { k: "slot", i: pg.geom.slots.length - 1 }; commit();
      }, { title: "Cette image du modèle devient un cadre où placer vos photos" });
    }
    sep();
    B("⧉", "", () => { const c = { ...clone(x), id: uid(), r: [x.r[0] + .03, x.r[1] + .03, x.r[2], x.r[3]] }; list.push(c); A.sel = { k: A.sel.k, i: list.length - 1 }; commit(); }, { title: "Dupliquer (Ctrl+D)" });
    B("⬆", "", () => { list.push(...list.splice(A.sel.i, 1)); A.sel = { k: A.sel.k, i: list.length - 1 }; commit(); }, { title: "Mettre au premier plan" });
    B("📌", "", () => {
      const from = over ? A.album.overlays : pg.extras, [el] = from.splice(A.sel.i, 1);
      const to = over ? (pg.extras = pg.extras || []) : A.album.overlays;
      to.push(el); A.sel = { k: over ? "extra" : "over", i: to.length - 1 }; commit();
      toast(over ? "Uniquement sur cette page" : "Répété sur toutes les pages (sauf la couverture)", "info", 2200);
    }, { active: over, title: "Sur toutes les pages" });
    B("🗑", "", () => { list.splice(A.sel.i, 1); A.sel = null; commit(); }, { cls: "danger", title: "Supprimer (Suppr)" });
  }

  // ── pages ──
  function duplicatePage(i) {
    const c = clone(A.album.pages[i]);
    c.id = uid();
    if (c.type === "cover") c.type = "chapter";
    A.album.pages.splice(i + 1, 0, c);
    A.cur = i + 1; A.sel = null; commit();
  }
  function deletePage(i) {
    if (A.album.pages[i].type === "cover") return;
    A.album.pages.splice(i, 1);
    A.cur = Math.min(i, A.album.pages.length - 1); A.sel = null; commit();
    toast("Page supprimée (Ctrl+Z pour annuler)", "info", 2500);
  }

  // ── first visit: a short guide ──
  function coach() {
    let seen = false;
    try { seen = !!localStorage.getItem("ps-album-coach"); } catch { /* private mode */ }
    if (seen) return;
    const c = $("al-coach");
    c.innerHTML = `<h4>Bienvenue dans votre album 👋</h4>
      <ol><li><b>Modèles</b> (à gauche) : changez tout le style en un clic.</li>
      <li><b>Photos</b> : glissez une photo sur un cadre pour la placer.</li>
      <li><b>Cliquez</b> sur une photo, un texte ou un sticker : ses réglages apparaissent au-dessus de la page.</li>
      <li>Les pages sont en bas : glissez-les pour changer l'ordre, ＋ pour en ajouter.</li></ol>
      <button class="btn btn-primary">C'est parti</button>`;
    c.style.display = "";
    c.querySelector("button").addEventListener("click", () => { c.style.display = "none"; try { localStorage.setItem("ps-album-coach", "1"); } catch { /* private mode */ } });
  }

  // ── albums list ───────────────────────────────────────
  async function showHome() {
    $("al-editor").classList.remove("active");
    $("al-home").classList.add("active");
    A.album = null;
    await meta();
    const list = await api("GET", "/api/albums");
    const grid = $("al-grid");
    grid.innerHTML = "";
    $("al-empty").style.display = list.length ? "none" : "block";
    $("al-count").textContent = list.length ? `${list.length} album${list.length > 1 ? "s" : ""}` : "";
    for (const a of list) {
      const card = document.createElement("div");
      card.className = "proj-card al-card";
      const cover = a.cover ? `<img src="/api/thumb/${a.cover}?project=${encodeURIComponent(a.project)}" alt=""/>` : `<div class="ph">📖</div>`;
      card.innerHTML = `<div class="stack"><div class="ph"></div><div class="ph"></div>${cover}</div>
        <div class="pc-name">${a.name.replace(/_/g, " ")}</div>
        <div class="pc-meta">${a.pages} pages · ${(THEMES[a.theme] || {}).label || a.theme} · ${a.project.replace(/_/g, " ")}</div>
        <button class="al-card-del">Supprimer</button>`;
      card.addEventListener("click", async e => {
        if (e.target.classList.contains("al-card-del")) {
          if (!confirm(`Supprimer l'album « ${a.name} » ? (les photos ne sont pas touchées)`)) return;
          await api("DELETE", `/api/albums/${a.id}`);
          showHome();
          return;
        }
        openAlbum(a.id);
      });
      grid.appendChild(card);
    }
  }

  // ── new album / regenerate dialog ─────────────────────
  let dlgMode = "new";
  async function openDialog(mode, project) {
    dlgMode = mode;
    await meta();
    const projects = await api("GET", "/api/projects");
    if (!projects.length) { toast("Créez d'abord un projet dans PhotoChooser", "info", 4000); return; }
    const sel = (id, opts, val) => { $(id).innerHTML = opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join(""); if (val) $(id).value = val; };
    sel("al-f-project", projects.map(p => [p.name, `${p.name.replace(/_/g, " ")} (♥ ${p.liked_count} / ${p.photo_count})`]), project || (A.album && A.album.project));
    sel("al-f-format", Object.entries(A.meta.formats).map(([k, f]) => [k, f.label]), A.album ? A.album.format : "square");
    sel("al-f-theme", Object.entries(THEMES).map(([k, t]) => [k, t.label]), A.album ? A.album.theme : "roadtrip");
    const regen = mode === "regen";
    $("al-dlg-title").textContent = regen ? "Refaire la mise en page automatiquement" : "Nouvel album";
    $("al-dlg-ok").textContent = regen ? "✦ Refaire la mise en page" : "✦ Créer mon album";
    $("al-f-project").disabled = regen;
    $("al-f-name").parentElement.style.display = regen ? "none" : "";
    drawDialogCards(regen);
    $("al-f-mode").style.display = regen ? "none" : "";
    setDlgMode("auto");
    $("al-f-name").value = regen ? A.album.name : $("al-f-project").value.replace(/_/g, " ");
    $("al-f-deep").parentElement.style.display = A.meta.ai ? "" : "none";
    $("al-form").style.display = ""; $("al-dlg-actions").style.display = ""; $("al-progress").style.display = "none";
    $("al-dialog").style.display = "flex";
  }

  function setDlgMode(v) {
    document.querySelectorAll("#al-f-mode button").forEach(b => b.classList.toggle("active", b.dataset.v === v));
    $("al-f-pages-row").style.display = v === "empty" ? "" : "none";
    $("al-f-autoopts").style.display = v === "empty" ? "none" : "";
    if (dlgMode === "new") $("al-dlg-ok").textContent = v === "empty" ? "Créer l'album vide" : v === "template" ? "⬆ Importer le modèle" : "✦ Créer mon album";
    $("al-f-tplrow").style.display = v === "template" ? "" : "none";
    $("al-f-themewrap").style.display = v === "template" ? "none" : "";
    if (v === "template" && !$("al-f-tplfile").files.length) $("al-f-tplfile").click();
  }
  $("al-f-mode").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setDlgMode(b.dataset.v); });
  $("al-f-tplfile").addEventListener("change", () => { const f = $("al-f-tplfile").files[0]; $("al-f-tplname").textContent = f ? f.name : "Aucun fichier choisi";
    if (f && !$("al-f-name").dataset.touched) $("al-f-name").value = f.name.replace(/\.[^.]+$/, ""); });
  $("al-f-tplpick").addEventListener("click", () => $("al-f-tplfile").click());
  $("al-f-name").addEventListener("input", () => { $("al-f-name").dataset.touched = "1"; });

  /** the fonts carried by an imported template, for the editor and thumbnails */
  function loadAlbumFonts() {
    let st = document.getElementById("al-album-fonts");
    if (!st) { st = document.createElement("style"); st.id = "al-album-fonts"; document.head.appendChild(st); }
    st.textContent = (A.album.fonts || []).map(f => `@font-face { font-family: "${f.family.replace(/"/g, "")}"; font-weight: ${f.weight || 400}; font-style: ${f.style || "normal"}; src: url(${asset(f.src)}); }`).join("\n");
  }
  function mergeFonts(list) {
    A.album.fonts = A.album.fonts || [];
    for (const f of list || []) if (!A.album.fonts.some(x => x.family === f.family && x.weight === f.weight && x.style === f.style)) A.album.fonts.push(f);
    loadAlbumFonts();
  }

  // ── templates: import (PowerPoint from Canva…, SVG, Photo Studio model) and export ──
  async function sendTemplate(aid, file) {
    const fd = new FormData();
    fd.append("file", file);
    const r = await fetch(`/api/albums/${aid}/import-template`, { method: "POST", body: fd });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
    return j;
  }
  async function importPages(file, withLook) {
    try {
      toast("Lecture du modèle…", "info", 20000);
      const res = await sendTemplate(A.album.id, file);
      const pages = res.pages.map(p => ({ ...p, type: p.type === "cover" ? "photos" : p.type }));
      if (withLook && res.theme) { A.album.theme = res.theme; A.album.style = res.style || {}; A.album.bg = res.bg || {}; A.album.utheme = null; }
      mergeFonts(res.fonts);
      A.album.pages.splice(A.cur + 1, 0, ...pages);
      A.cur += 1; A.sel = null; commit();
      toast(`${pages.length} page(s) importée(s) depuis le modèle ${res.source}. Glissez vos photos dans les cadres.`, "success", 6000);
    } catch (e) { toast("Import impossible : " + e.message, "error", 7000); }
  }
  /** The album's look and pages as one file to share (photos are not included: the frames stay empty) */
  async function exportModel() {
    const assets = {}, b64 = async name => {
      if (assets[name]) return;
      const blob = await (await fetch(asset(name))).blob();
      assets[name] = await new Promise(res => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.readAsDataURL(blob); });
    };
    const strip = o => { if (o && typeof o === "object") { delete o.pid; for (const v of Object.values(o)) strip(v); } return o; };
    const pages = clone(A.album.pages).map(p => {
      p.items = (p.items || []).map(it => { if (!it) return null; const { pid, x, y, zoom, ...rest } = it; return Object.keys(rest).length ? rest : null; });
      if (p.bg) strip(p.bg);
      return p;
    });
    const bg = strip(clone(A.album.bg || {}));
    const srcs = new Set();
    const find = o => { if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if ((k === "src" || k === "sample") && typeof v === "string") srcs.add(v); else find(v); } };
    find(pages); find(bg); find(A.album.style || {});
    toast("Préparation du modèle…", "info", 20000);
    const f = fmt();
    for (const f of A.album.fonts || []) srcs.add(f.src);
    for (const s of srcs) { try { await b64(s); } catch { /* missing file: skipped */ } }
    const model = { kind: "photostudio-model", version: 1, name: A.album.name, theme: A.album.theme, style: A.album.style || {}, bg, fonts: A.album.fonts || [],
                    format: A.album.format, aspect: f.w / f.h, pages, assets };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(model)], { type: "application/json" }));
    a.download = `${A.album.name.replace(/[\\/:*?"<>|]+/g, "_")}.psmodele`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast("Modèle enregistré dans vos Téléchargements : envoyez ce fichier .psmodele, il s'importe depuis « Nouvel album › Depuis un modèle ».", "success", 8000);
  }
  let tplWithLook = false;
  $("al-tpl-file").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (f) importPages(f, tplWithLook); });
  function drawDialogCards(regen) {
    const tc = $("al-f-themecards"), fc = $("al-f-formatcards");
    $("al-f-themewrap").style.display = regen ? "none" : "";
    tc.innerHTML = "";
    for (const [k, t] of Object.entries(THEMES)) {
      const c = document.createElement("button");
      c.type = "button";
      c.className = "al-ftheme" + ($("al-f-theme").value === k ? " active" : "");
      c.style.background = (t.bgimg ? t.bgimg.replace(/(\d*\.?\d+)em/g, (_, n) => n * 1.1 + "px") + ", " : "") + t.bg;
      c.style.color = t.fg;
      const tt = { banner: `background:${t.accent};color:#fff;padding:0 6px`, label: `background:${t.fg};color:${t.accent};padding:0 6px`,
                   stamp: `border:2px solid ${t.accent};color:${t.accent};padding:0 4px`, script: `color:${t.accent}`, postcard: `color:${t.accent};text-shadow:1px 1px 0 ${t.accent2}` }[t.tstyle] || "";
      c.innerHTML = `<b style="font-family:${FALLBACK(t.tstyle === "script" ? t.script || t.title : t.title).replace(/"/g, "'")};font-weight:${t.weight};font-stretch:${t.stretch || "normal"};${t.upper ? "text-transform:uppercase;" : ""}${tt}">Vacances</b><span>${t.label}</span>`;
      if (t.decor && window.Stickers[t.decor.cover || t.decor.stickers[0]]) {
        const st = window.Stickers[t.decor.cover || t.decor.stickers[0]], im = document.createElement("img");
        im.alt = ""; im.src = iconSrc({ svg: st.svg(palette(t), { word: t.decor.word, year: "" }) });
        c.appendChild(im);
      }
      c.addEventListener("click", () => { $("al-f-theme").value = k; tc.querySelectorAll(".active").forEach(x => x.classList.remove("active")); c.classList.add("active"); });
      tc.appendChild(c);
    }
    fc.innerHTML = "";
    for (const [k, f] of Object.entries(A.meta.formats)) {
      const c = document.createElement("button");
      c.type = "button";
      c.className = "al-fformat" + ($("al-f-format").value === k ? " active" : "");
      const s = 34 / Math.max(f.w, f.h);
      c.innerHTML = `<i style="width:${Math.round(f.w * s)}px;height:${Math.round(f.h * s)}px"></i><span>${f.label.replace(/ \(.*\)/, "")}</span>`;
      c.title = f.label;
      c.addEventListener("click", () => { $("al-f-format").value = k; fc.querySelectorAll(".active").forEach(x => x.classList.remove("active")); c.classList.add("active"); });
      fc.appendChild(c);
    }
  }

  /** An album to fill by hand: a cover, then pages of empty frames with varied layouts and a chapter now and then */
  function emptyPages(n, name) {
    const LAY = ["1t", "3l", "2h", "4", "2t", "3t", "1", "4t", "3c", "2v", "3x", "5a"];
    const pages = [{ id: uid(), type: "cover", title: name, subtitle: "Sous-titre ou dates", items: [null] }];
    for (let i = 1, k = 0; i < n; i++) {
      if (i % 7 === 1) { pages.push({ id: uid(), type: "chapter", title: `Chapitre ${Math.ceil(i / 7)}`, subtitle: "Date ou lieu", text: "Quelques mots sur cette étape.", items: [null] }); continue; }
      const layout = LAY[k++ % LAY.length], L = A.meta.layouts[layout];
      pages.push({ id: uid(), type: "photos", layout, items: L.slots.map(() => null),
                   notes: (L.texts || []).map(() => ({ h: "Note", t: "Écrivez ici un souvenir de ce moment." })) });
    }
    return pages;
  }
  async function runDialog() {
    const body = { source: $("al-f-source").value, density: $("al-f-density").value, deep: $("al-f-deep").checked && A.meta.ai };
    const mode = dlgMode === "new" ? document.querySelector('#al-f-mode .active')?.dataset.v : "auto", empty = mode === "empty";
    if (mode === "template") {
      const file = $("al-f-tplfile").files[0];
      if (!file) { toast("Choisissez d'abord le fichier du modèle (PowerPoint, SVG ou .psmodele)", "info", 4000); return; }
      try {
        const name = $("al-f-name").value.trim() || $("al-f-project").value;
        const a = await api("POST", "/api/albums", { project: $("al-f-project").value, name, format: $("al-f-format").value, theme: "classique" });
        $("al-dlg-actions").style.display = "none"; $("al-progress").style.display = ""; $("al-progress-text").textContent = "Lecture du modèle…";
        const res = await sendTemplate(a.id, file);
        const pages = res.pages;
        if (pages[0] && pages[0].type !== "cover") pages[0].type = "cover";
        await api("PUT", `/api/albums/${a.id}`, { pages, fonts: res.fonts || [], format: res.format || $("al-f-format").value, theme: res.theme || "classique",
                                                   style: res.style || { fs: 1 }, bg: res.bg || {} });
        $("al-dialog").style.display = "none";
        await openAlbum(a.id);
        A.tool = "photos"; A.drawer = true; drawTool();
        toast(`Modèle ${res.source} importé : ${pages.length} page(s). Glissez vos photos dans les cadres, cliquez sur les textes pour les écrire.`, "success", 7000);
      } catch (e) { $("al-dialog").style.display = "none"; toast("Import impossible : " + e.message, "error", 7000); }
      return;
    }
    if (empty) {
      try {
        const name = $("al-f-name").value.trim() || $("al-f-project").value;
        const a = await api("POST", "/api/albums", { project: $("al-f-project").value, name, format: $("al-f-format").value, theme: $("al-f-theme").value });
        await api("PUT", `/api/albums/${a.id}`, { pages: emptyPages(+$("al-f-pages").value, name.replace(/_/g, " ")) });
        $("al-dialog").style.display = "none";
        await openAlbum(a.id);
        A.tool = "photos"; A.drawer = true; drawTool();
        toast("Album vide créé : glissez vos photos dans les cadres, ou choisissez d'autres mises en page.", "success", 6000);
      } catch (e) { $("al-dialog").style.display = "none"; toast("Erreur : " + e.message, "error", 5000); }
      return;
    }
    try {
      let aid;
      if (dlgMode === "regen") {
        aid = A.album.id;
        await flushSave();
        await api("PUT", `/api/albums/${aid}`, { format: $("al-f-format").value });
      } else {
        const a = await api("POST", "/api/albums", { project: $("al-f-project").value, name: $("al-f-name").value.trim() || $("al-f-project").value,
                                                    format: $("al-f-format").value, theme: $("al-f-theme").value });
        aid = a.id;
      }
      $("al-form").style.display = "none"; $("al-dlg-actions").style.display = "none"; $("al-progress").style.display = "";
      let job = await api("POST", `/api/albums/${aid}/generate`, body);
      while (job.state === "running") {
        $("al-progress-text").textContent = job.total ? `Analyse des photos… ${job.done} / ${job.total}` : "Préparation…";
        $("al-progress-bar").value = job.total ? job.done / job.total * 100 : 0;
        await new Promise(r => setTimeout(r, 600));
        job = await api("GET", `/api/albums/jobs/${job.id}`);
      }
      $("al-dialog").style.display = "none";
      if (job.state === "error") { toast(job.error, "error", 6000); if (dlgMode === "new") await api("DELETE", `/api/albums/${aid}`); return; }
      await openAlbum(aid);
      toast(`✦ Album mis en page : ${A.album.pages.length} pages. Les textes sont des premiers jets : cliquez dessus pour les réécrire.`, "success", 6000);
    } catch (e) {
      $("al-dialog").style.display = "none";
      toast("Erreur : " + e.message, "error", 5000);
    }
  }

  // ── editor ────────────────────────────────────────────
  async function openAlbum(aid) {
    await meta();
    A.album = await api("GET", `/api/albums/${aid}`);
    A.album.overlays = A.album.overlays || [];
    A.album.bg = A.album.bg || {};
    A.album.fonts = A.album.fonts || [];
    loadAlbumFonts();
    const list = await api("GET", `/api/albums/${aid}/photos`);
    A.photos = {}; A.order = [];
    for (const p of list) { A.photos[p.id] = p; A.order.push(p.id); }
    A.cur = 0; A.sel = null;
    A.history = [snap()]; A.hIndex = 0;
    $("al-home").classList.remove("active");
    $("al-editor").classList.add("active");
    $("al-name").value = A.album.name.replace(/_/g, " ");
    $("al-format").innerHTML = Object.entries(A.meta.formats).map(([k, f]) => `<option value="${k}">${f.label}</option>`).join("");
    $("al-format").value = A.album.format;
    setSaved("");
    drawAll();
    coach();
  }

  function drawAll() { drawStrip(); drawCanvas(); drawNav(); drawProps(); drawTool(); }
  function drawPage() { drawCanvas(); drawNav(); drawProps(); if (PAGE_TOOLS.includes(A.tool)) drawTool(); scrollStrip(); }

  function fitPage(el, host) {
    const f = fmt(), r = host.getBoundingClientRect();
    const w = Math.max(60, Math.min(r.width, r.height * f.w / f.h));
    el.style.width = w + "px";
    return w;
  }

  /** (Re)draw only the big page(s) – keeps the side panel as it is (sliders being dragged) */
  function drawCanvas() {
    const host = $("al-canvas");
    host.innerHTML = "";
    if (!page()) return;
    const spread = A.view === "spread";
    host.classList.toggle("spread", spread);
    const f = fmt(), r = host.getBoundingClientRect();
    const list = spread ? spreadPages(spreadOf(A.cur)) : [A.cur];
    const w = Math.max(60, Math.min(r.width / list.length, r.height * f.w / f.h));
    for (const p of list) {
      let el;
      if (typeof p === "number") {
        const pg = A.album.pages[p];
        el = pageEl(pg, { edit: true, res: w * (window.devicePixelRatio || 1) });
        bindPage(el, pg);
        el.classList.toggle("cur", p === A.cur);
      } else el = ghostEl(p);
      el.style.width = w + "px";
      host.appendChild(el);
    }
  }

  /** In the open book both pages are live: touching the other one makes it the current page */
  function focusPage(i) {
    if (A.cur === i) return;
    A.cur = i; A.sel = null;
    document.querySelectorAll("#al-canvas .sel").forEach(x => x.classList.remove("sel"));
    document.querySelectorAll("#al-canvas .al-h").forEach(x => x.remove());
    document.querySelectorAll("#al-canvas .al-page").forEach(x => x.classList.toggle("cur", +x.dataset.p === i));
    drawNav(); drawProps(); if (PAGE_TOOLS.includes(A.tool)) drawTool();
  }

  function drawNav() {
    const n = A.album.pages.length, spread = A.view === "spread";
    if (spread) {
      const s = spreadOf(A.cur), nums = spreadPages(s).filter(p => typeof p === "number").map(p => p + 1);
      $("al-pos").textContent = `Page${nums.length > 1 ? "s" : ""} ${nums.join(" – ")} / ${n}`;
      $("al-prev").disabled = s === 0; $("al-next").disabled = s >= spreadCount() - 1;
    } else {
      $("al-pos").textContent = `Page ${A.cur + 1} / ${n}`;
      $("al-prev").disabled = A.cur === 0; $("al-next").disabled = A.cur >= n - 1;
    }
    document.querySelectorAll("#al-view button").forEach(x => x.classList.toggle("active", x.dataset.v === A.view));
    document.querySelectorAll("#al-pages .al-thumb").forEach((t, i) => t.classList.toggle("active", i === A.cur));
  }

  function newPage(kind) {
    const pg = { id: uid(), type: kind, items: [] };
    if (kind === "photos") { pg.layout = "2t"; pg.items = [null, null]; pg.notes = [{ h: "Note", t: "Écrivez ici un souvenir de ce moment." }]; }
    else { pg.title = kind === "chapter" ? "Nouveau chapitre" : "Titre"; pg.subtitle = kind === "chapter" ? "Date ou lieu" : ""; pg.text = kind === "text" ? "Votre texte ici." : "Quelques mots sur cette étape."; }
    return pg;
  }
  function addPage(kind, at) {
    A.album.pages.splice(at, 0, newPage(kind));
    A.cur = at; A.sel = null; commit();
  }

  function drawStrip() {
    const host = $("al-pages"), left = host.scrollLeft, f = fmt(), tw = Math.round(78 * f.w / f.h);
    host.innerHTML = "";
    host.classList.toggle("spread", A.view === "spread");
    A.album.pages.forEach((pg, i) => {
      const t = document.createElement("div");
      t.className = "al-thumb" + (i === A.cur ? " active" : "") + (A.view === "spread" && i > 1 && i % 2 === 0 ? " spread-start" : "");
      t.style.width = tw + "px";
      const el = pageEl(pg, { res: "thumb" });
      el.style.width = "100%";
      t.appendChild(el);
      t.insertAdjacentHTML("beforeend", `<span class="n">${i === 0 ? "Couverture" : i + 1}</span>`);
      t.title = i === 0 ? "Couverture" : `Page ${i + 1} : glissez pour la déplacer`;
      t.addEventListener("click", () => { A.cur = i; A.sel = null; drawPage(); });
      if (i > 0) {                                        // the cover stays first
        t.draggable = true;
        t.addEventListener("dragstart", e => startDrag(e, { move: i }, t));
        t.addEventListener("dragend", endDrag);
        const acts = document.createElement("div");
        acts.className = "al-thumb-acts";
        acts.innerHTML = `<button title="Dupliquer">⧉</button><button title="Supprimer">🗑</button>`;
        acts.children[0].addEventListener("click", e => { e.stopPropagation(); duplicatePage(i); });
        acts.children[1].addEventListener("click", e => { e.stopPropagation(); deletePage(i); });
        t.appendChild(acts);
      }
      // between two pages: a line with a + to add a page right there
      const ins = document.createElement("div");
      ins.className = "al-ins";
      ins.title = "Ajouter une page ici";
      ins.innerHTML = "<b>+</b>";
      ins.addEventListener("click", e => { e.stopPropagation(); addPage("photos", i + 1); });
      t.appendChild(ins);
      host.appendChild(t);
      if (i === 0 && A.view === "spread") {              // the blank inside of the cover, left of page 2
        const g = document.createElement("div");
        g.className = "al-thumb-in spread-start"; g.title = "Intérieur de la couverture : non imprimable";
        g.style.width = tw + "px";
        host.appendChild(g);
      }
    });
    host.scrollLeft = left;
  }
  function scrollStrip() {
    const t = document.querySelector("#al-pages .al-thumb.active");
    if (t) t.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function drawDecor() {
    const box = $("al-decor-panel");
    if (!box || A.tool !== "stickers" || !A.drawer) return;
    const L = look(), pg = page();
    box.innerHTML = "";
    if (!L.decor || pg.type === "blank") { box.style.display = "none"; return; }
    box.style.display = "";
    const on = L.decorOn !== false;
    box.innerHTML = `<div class="section-label">Stickers posés par le modèle</div>`;
    const row = document.createElement("div"); row.className = "al-btnrow";
    const b = (label, fn, cls, title) => { const x = document.createElement("button"); x.className = "btn " + (cls || "btn-outline"); x.textContent = label; if (title) x.title = title; x.addEventListener("click", fn); row.appendChild(x); };
    if (!on) b("Activer", () => { A.album.style = { ...(A.album.style || {}), decorOn: true }; commit(); }, "btn-primary", "Le thème place des stickers sur les pages");
    else if (pg.nodecor) b("Remettre sur cette page", () => { delete pg.nodecor; commit(); });
    else {
      b("Autres stickers", () => { pg.id = uid(); commit(); }, "btn-outline", "Tire d'autres stickers et emplacements pour cette page");
      b("Masquer ici", () => { pg.nodecor = true; commit(); }, "btn-ghost");
    }
    box.appendChild(row);
    if (on && !pg.nodecor && decorFor(pg).length) {
      const r2 = document.createElement("div"); r2.className = "al-btnrow";
      const x = document.createElement("button"); x.className = "btn btn-ghost"; x.textContent = "✥ Les rendre déplaçables";
      x.title = "Transforme les stickers de cette page en éléments à déplacer, redimensionner ou supprimer";
      x.addEventListener("click", () => {
        pg.extras = pg.extras || [];
        for (const d of decorFor(pg)) pg.extras.push({ id: uid(), kind: "icon", svg: d.svg, r: d.r, rot: d.rot, opacity: 1, name: "sticker:" + d.id });
        pg.nodecor = true; A.sel = null; commit();
        toast("Les stickers de cette page sont maintenant des éléments : cliquez dessus pour les déplacer.", "success", 4000);
      });
      r2.appendChild(x); box.appendChild(r2);
    }
  }

  function drawLayouts() {
    if (A.tool !== "mises" || !A.drawer) return;
    const host = $("al-layouts"), pg = page();
    host.innerHTML = `<div class="section-label">Ajouter une page après celle-ci</div>`;
    if (pg.free) host.insertAdjacentHTML("afterbegin", `<p class="al-tip">Cette page vient d'un modèle importé. Choisir une mise en page ci-dessous remplace sa disposition (photos gardées).</p>`);
    const add = document.createElement("div"); add.className = "al-addpages";
    for (const [k, label, ico] of [["photos", "Photos", "🖼"], ["chapter", "Chapitre", "📑"], ["text", "Texte", "✎"]]) {
      const b = document.createElement("button");
      b.innerHTML = `<span>${ico}</span>${label}`;
      b.addEventListener("click", () => addPage(k, A.cur + 1));
      add.appendChild(b);
    }
    host.appendChild(add);
    const imp = document.createElement("button");
    imp.className = "btn btn-outline w-full"; imp.style.marginTop = "8px";
    imp.textContent = "⬆ Importer des pages d'un modèle (Canva, PowerPoint, SVG…)";
    imp.title = "Canva : Partager › Télécharger › Microsoft PowerPoint, puis choisissez ce fichier ici";
    imp.addEventListener("click", () => { tplWithLook = false; $("al-tpl-file").click(); });
    host.appendChild(imp);
    if (pg.type !== "photos") {
      host.insertAdjacentHTML("beforeend", `<p class="al-tip" style="margin-top:16px">Cette page est une page de titre : écrivez directement sur la page. Son allure se règle dans <b>Styles › Titres</b>.</p>`);
      return;
    }
    const filled = (pg.items || []).filter(it => it && it.pid), n = filled.length;
    host.insertAdjacentHTML("beforeend", `<div class="section-label">Pages toutes faites</div><p class="al-tip">Mise en page, textes et stickers ensemble : remplace cette page, vos photos sont gardées.</p>`);
    const dg = document.createElement("div"); dg.className = "al-lay-grid";
    for (const D of DESIGNS()) {
      const k = A.meta.layouts[D.layout].slots.length, items = filled.slice(0, k);
      while (items.length < k) items.push(null);
      const tmp = { ...pg, layout: D.layout, geom: null, items, notes: [], extras: designExtras(D), nodecor: true };
      const b = document.createElement("button"); b.className = "al-laycard"; b.title = D.n;
      b.appendChild(pageEl(tmp, { res: "thumb" }));
      b.addEventListener("click", () => {
        const its = (pg.items || []).filter(it => it && it.pid).slice(0, k);
        while (its.length < k) its.push(null);
        Object.assign(pg, { layout: D.layout, geom: null, items: its, notes: [], extras: designExtras(D), nodecor: true });
        delete pg.free;
        A.sel = null; commit();
        toast(`« ${D.n} » : cliquez sur les textes pour les écrire`, "info", 2500);
      });
      dg.appendChild(b);
    }
    host.appendChild(dg);
    const groups = new Map();
    for (const [name, lay] of Object.entries(A.meta.layouts)) {
      const k = lay.slots.length, nt = (lay.texts || []).length;
      const g = nt ? "Avec du texte" : `${k} photo${k > 1 ? "s" : ""}`;
      if (!groups.has(g)) groups.set(g, { k: nt ? 99 : k, list: [] });
      groups.get(g).list.push([name, lay]);
    }
    const mine = n ? `${n} photo${n > 1 ? "s" : ""}` : null;
    // the page's own number of photos first, then 1, 2, 3… photos, then the layouts with text
    const order = [...groups.keys()].sort((a, b) => (b === mine) - (a === mine) || groups.get(a).k - groups.get(b).k);
    host.insertAdjacentHTML("beforeend", `<p class="al-tip" style="margin-top:16px">Aperçu avec les photos de cette page. Cliquez pour l'appliquer.</p>`);
    for (const g of order) {
      host.insertAdjacentHTML("beforeend", `<div class="section-label">${g === mine ? (n === 1 ? "Pour votre photo" : `Pour vos ${g}`) : g}</div>`);
      const grid = document.createElement("div"); grid.className = "al-lay-grid";
      for (const [name, lay] of groups.get(g).list) {
        const k = lay.slots.length, items = filled.slice(0, k);
        while (items.length < k) items.push(null);
        const notes = (lay.texts || []).map((_, j) => { const o = (pg.notes || [])[j]; return o && (o.h || o.t) ? o : { h: "Titre", t: "Quelques mots sur ce moment." }; });
        const tmp = { ...pg, layout: name, geom: null, items, notes };
        const b = document.createElement("button");
        b.className = "al-laycard" + (pg.layout === name && !pg.geom ? " active" : "");
        b.title = lay.bleed ? "Pleine page" : `${k} photo${k > 1 ? "s" : ""}` + ((lay.texts || []).length ? " et du texte" : "");
        b.appendChild(pageEl(tmp, { res: "thumb" }));
        b.addEventListener("click", () => {
          const its = (pg.items || []).filter(it => it && it.pid).slice(0, k);
          while (its.length < k) its.push(null);
          pg.layout = name; pg.items = its; pg.geom = null; delete pg.free; A.sel = null;
          (lay.texts || []).forEach((_, j) => { const nte = noteOf(pg, j); if (!nte.h && !nte.t) { nte.h = "Note"; nte.t = "Écrivez ici un souvenir de ce moment."; } });
          commit();
        });
        grid.appendChild(b);
      }
      host.appendChild(grid);
    }
  }

  // ── properties of the selected element ────────────────
  function selected() {
    const pg = page(), s = A.sel;
    if (!s) return null;
    if (s.k === "slot") { const it = (pg.items || [])[s.i]; return it ? { kind: "slot", it } : { kind: "slot", it: null }; }
    if (s.k === "note") return { kind: "note" };
    const x = s.k === "over" ? A.album.overlays[s.i] : (pg.extras || [])[s.i];
    return x ? { kind: x.kind, x } : null;
  }

  // ── tray ──────────────────────────────────────────────
  function filtered(mode) {
    const used = usedSet();
    return A.order.filter(pid => {
      const p = A.photos[pid];
      return mode === "all" ? true : mode === "liked" ? p.liked : (p.liked && !used.has(pid));
    });
  }
  function drawTray() {
    if (A.tool !== "photos" || !A.drawer) return;
    const used = usedSet(), host = $("al-tray-list"), list = filtered(A.tray), pg = page();
    host.innerHTML = "";
    for (const pid of list) {
      const c = document.createElement("div");
      c.className = "al-ph" + (used.has(pid) ? " used" : "");
      c.draggable = true; c.title = A.photos[pid].filename + " : cliquez pour la placer, ou glissez-la sur un cadre";
      c.innerHTML = `<img loading="lazy" draggable="false" src="${thumb(pid)}" alt=""/>` + (used.has(pid) ? `<span>dans l'album</span>` : "");
      c.addEventListener("dragstart", e => startDrag(e, { pid }, c));
      c.addEventListener("dragend", endDrag);
      c.addEventListener("click", () => putPhoto(pid));
      host.appendChild(c);
    }
    const acts = $("al-photo-actions"); acts.innerHTML = "";
    const empty = (pg.type === "photos" || pg.free) ? geomOf(pg).slots.filter((_, i) => !((pg.items || [])[i] || {}).pid).length : 0;
    if (empty && filtered("unused").length) {
      const b = document.createElement("button"); b.className = "btn btn-primary w-full";
      b.textContent = `✦ Remplir les ${empty} cadre${empty > 1 ? "s" : ""} vide${empty > 1 ? "s" : ""} de la page`;
      b.addEventListener("click", () => {
        const free = filtered("unused"); pg.items = pg.items || [];
        geomOf(pg).slots.forEach((_, i) => { if (!(pg.items[i] || {}).pid && free.length) pg.items[i] = { pid: free.shift(), x: 50, y: 50, zoom: 1 }; });
        commit();
      });
      acts.appendChild(b);
    }
    if (pg.type === "photos" || pg.free) {
      const b = document.createElement("button"); b.className = "btn btn-outline w-full"; b.textContent = "＋ Ajouter un cadre photo sur la page";
      b.addEventListener("click", () => addElement("frame"));
      acts.appendChild(b);
    }
    const liked = A.order.filter(pid => A.photos[pid].liked).length;
    $("al-tray-info").textContent = list.length ? `Glissez une photo sur un cadre, ou cliquez dessus pour la mettre dans le cadre sélectionné (ou le premier vide). ${used.size} photo(s) dans l'album, ${liked} likée(s).`
      : A.tray === "unused" ? "Toutes vos photos likées sont déjà dans l'album 🎉 Voir « Likées » ou « Tout le projet »." : "Rien à afficher ici.";
    document.querySelectorAll("#al-tray-seg button").forEach(b => b.classList.toggle("active", b.dataset.v === A.tray));
  }
    /** Put a photo in a frame: the given one, the selected one, else the first empty one */
  function putPhoto(pid, slotIndex) {
    const pg = page(), n = pg.type === "text" ? 0 : geomOf(pg).slots.length;
    pg.items = pg.items || [];
    let i = slotIndex ?? (A.sel && A.sel.k === "slot" ? A.sel.i : [...Array(n).keys()].find(k => !(pg.items[k] && pg.items[k].pid)));
    if (i == null) { toast("Aucun cadre libre sur cette page : cliquez d'abord sur la photo à remplacer, ou ajoutez un cadre", "info", 4000); return; }
    const old = pg.items[i] || {};
    pg.items[i] = { pid, x: 50, y: 50, zoom: 1, fx: old.fx, round: old.round, rot: old.rot, shape: old.shape };
    commit();
  }

  // ── photo picker: big thumbnails, grouped by day ──────
  const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
  const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  function openPicker(slotIndex, cb) {
    A.pick = { filter: filtered("unused").length ? "unused" : "liked", slot: slotIndex, cb };
    $("al-picker").style.display = "flex";
    drawPicker();
  }
  function drawPicker() {
    const used = usedSet(), grid = $("al-pick-grid"), list = filtered(A.pick.filter), H = A.pickSize;
    document.querySelectorAll("#al-pick-seg button").forEach(b => b.classList.toggle("active", b.dataset.v === A.pick.filter));
    document.querySelectorAll("#al-pick-size button").forEach(b => b.classList.toggle("active", +b.dataset.v === H));
    grid.innerHTML = list.length ? "" : `<p class="al-hint" style="padding:40px;text-align:center">Aucune photo ici. Essayez « Toutes les likées » ou « Tout le projet ».</p>`;
    const groups = new Map();
    for (const pid of list) {
      const day = (A.photos[pid].date || "").slice(0, 10) || "Sans date";
      if (!groups.has(day)) groups.set(day, []);
      groups.get(day).push(pid);
    }
    for (const [day, pids] of groups) {
      const h = document.createElement("div");
      h.className = "al-pick-day";
      const d = new Date(day);
      h.innerHTML = isNaN(d) ? day : `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} <span>${pids.length} photo${pids.length > 1 ? "s" : ""}</span>`;
      grid.appendChild(h);
      const row = document.createElement("div");
      row.className = "al-pick-row";
      row.style.gridTemplateColumns = `repeat(auto-fill, minmax(${H}px, 1fr))`;      // regular grid, size chosen by the user
      for (const pid of pids) {
        const p = A.photos[pid];
        const t = document.createElement("div");
        t.className = "al-pick" + (used.has(pid) ? " used" : "");
        t.innerHTML = `<img loading="lazy" src="${H > 300 ? render(pid, 1000) : thumb(pid)}" alt=""/><span class="t">${(p.date || "").slice(11, 16)}</span>`;
        t.title = p.filename;
        t.addEventListener("click", () => { const P = A.pick; closePicker(); if (P.cb) P.cb(pid); else putPhoto(pid, P.slot); });
        row.appendChild(t);
      }
      grid.appendChild(row);
    }
  }
  const closePicker = () => { $("al-picker").style.display = "none"; A.pick = null; };

  // ── drag and drop (tray → page, frame ↔ frame) ────────
  let drag = null;
  function startDrag(e, payload, el) {
    drag = payload;
    e.dataTransfer.effectAllowed = "copyMove";
    e.dataTransfer.setData("text/plain", "");        // nothing a browser could open as a URL
    document.body.classList.add("al-dragging");
    if (el) el.classList.add("dragging");
  }
  function endDrag() {
    drag = null;
    document.body.classList.remove("al-dragging");
    document.querySelectorAll(".dragging, .al-slot.over, .drop-b, .drop-a").forEach(x => x.classList.remove("dragging", "over", "drop-b", "drop-a"));
  }
  /** Where a dragged page would land: before or after the thumbnail under the pointer (never before the cover) */
  function dropPlace(e) {
    const th = drag && drag.move != null && e.target.closest && e.target.closest("#al-pages .al-thumb");
    if (!th) return null;
    const i = [...document.querySelectorAll("#al-pages .al-thumb")].indexOf(th), r = th.getBoundingClientRect();
    const before = e.clientX < r.left + r.width / 2;
    return { th, before: before && i > 0, pos: Math.max(1, before ? i : i + 1) };
  }
  function nearestSlot(x, y, root) {
    let best = null, bd = Infinity;
    (root || $("al-canvas")).querySelectorAll(".al-page.editable .al-slot").forEach(s => {
      const r = s.getBoundingClientRect();
      const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
      if (d < bd) { bd = d; best = s; }
    });
    return best;
  }
  window.addEventListener("dragover", e => {
    if (window.Shell.current !== "album") return;
    e.preventDefault();                               // never let the browser navigate to a dropped image
    document.querySelectorAll("#al-pages .drop-b, #al-pages .drop-a").forEach(x => x.classList.remove("drop-b", "drop-a"));
    const place = dropPlace(e);
    if (place) { e.dataTransfer.dropEffect = "move"; place.th.classList.add(place.before ? "drop-b" : "drop-a"); return; }
    const inPage = drag && drag.move == null && e.target.closest && e.target.closest("#al-stage");
    e.dataTransfer.dropEffect = inPage ? "copy" : "none";
    document.querySelectorAll("#al-canvas .al-slot.over").forEach(x => x.classList.remove("over"));
    if (inPage && (drag.pid || drag.slot != null)) { const s = nearestSlot(e.clientX, e.clientY); if (s) s.classList.add("over"); }
  });
  window.addEventListener("drop", e => {
    if (window.Shell.current !== "album") return;
    e.preventDefault();
    const d = drag, inPage = e.target.closest && e.target.closest("#al-stage"), place = dropPlace(e);
    endDrag();
    if (d && place && A.album) {
      const to = place.pos > d.move ? place.pos - 1 : place.pos;
      if (to !== d.move) { const [pg] = A.album.pages.splice(d.move, 1); A.album.pages.splice(to, 0, pg); A.cur = to; A.sel = null; commit(); }
      return;
    }
    if (!d || d.move != null || !inPage || !A.album) return;
    if (d.sticker || d.text != null) {                // dropped where the pointer is
      const pe = e.target.closest(".al-page.editable") || $("al-canvas").querySelector(".al-page.editable");
      if (!pe) return;
      const r = pe.getBoundingClientRect(), x = Math.min(.95, Math.max(.05, (e.clientX - r.left) / r.width)), y = Math.min(.95, Math.max(.05, (e.clientY - r.top) / r.height));
      const pg = A.album.pages[+pe.dataset.p];
      A.cur = +pe.dataset.p;
      if (d.sticker) addSticker(d.sticker, x, y, pg); else addTexts(TEXTS()[d.text].items, x, y, pg);
      return;
    }
    const s = nearestSlot(e.clientX, e.clientY);
    if (!s) return;
    const tp = +s.closest(".al-page").dataset.p, i = +s.dataset.i;
    if (d.pid) { A.cur = tp; A.sel = null; putPhoto(d.pid, i); return; }
    if (d.slot != null) moveItem(d.page, d.slot, tp, i);
  });
  /** Move a photo to another frame, on the same page or the other one (swaps if the frame is taken) */
  function moveItem(sp, si, tp, ti) {
    if (sp === tp && si === ti) return;
    const a = A.album.pages[sp], b = A.album.pages[tp];
    a.items = a.items || []; b.items = b.items || [];
    const moved = a.items[si] || null;
    a.items[si] = b.items[ti] || null;
    b.items[ti] = moved;
    A.cur = tp; A.sel = null;
    commit();
  }

  // ── move / resize handles ─────────────────────────────
  /** rect: [x, y, w, h] in fractions of `box`; others: rects to snap to */
  let rotMode = false;                                  // the move grip turns into a rotation grip (double-click)
  function addHandles(node, rect, box, others, done, cross, rot) {
    const h = document.createElement("div");
    h.className = "al-h" + (rot && rotMode ? " rotmode" : "");
    h.innerHTML = `<b class="grip"></b>` + ["nw", "n", "ne", "e", "se", "s", "sw", "w"].map(d => `<i data-h="${d}"></i>`).join("");
    node.appendChild(h);
    const grip = h.querySelector(".grip");
    const label = () => {
      const r = h.classList.contains("rotmode");
      grip.textContent = r ? "⟳" : "✥";
      grip.title = r ? "Faire pivoter (double-clic : revenir au déplacement)" : "Déplacer" + (rot ? " (double-clic : faire pivoter)" : "");
    };
    label();
    if (rot) grip.addEventListener("dblclick", e => { e.stopPropagation(); rotMode = !h.classList.contains("rotmode"); h.classList.toggle("rotmode", rotMode); label(); });
    // a grip that would fall outside the visible area goes in the middle of the element
    requestAnimationFrame(() => {
      const st = $("al-stage").getBoundingClientRect(), g = grip.getBoundingClientRect();
      if (g.top >= st.top + 2 && g.left >= st.left + 2 && g.right <= st.right - 2 && g.bottom <= st.bottom - 2) return;
      // middle of the visible part of the element (in the element's own, maybe rotated, frame)
      const nb = node.getBoundingClientRect(), m = 16;
      const vx = (Math.max(nb.left, st.left + m) + Math.min(nb.right, st.right - m)) / 2;
      const vy = (Math.max(nb.top, st.top + m) + Math.min(nb.bottom, st.bottom - m)) / 2;
      const a = -(parseFloat((node.style.transform.match(/rotate\((-?[\d.]+)deg\)/) || [])[1]) || 0) * Math.PI / 180;
      const dx = vx - (nb.left + nb.width / 2), dy = vy - (nb.top + nb.height / 2);
      grip.classList.add("center");
      Object.assign(grip.style, { left: h.offsetWidth / 2 + dx * Math.cos(a) - dy * Math.sin(a) + "px",
                                  top: h.offsetHeight / 2 + dx * Math.sin(a) + dy * Math.cos(a) + "px" });
    });
    const snapTo = [0, 0.5, 1];
    const xs = [...snapTo], ys = [...snapTo];
    for (const o of others) { xs.push(o[0], o[0] + o[2]); ys.push(o[1], o[1] + o[3]); }
    const snap = (v, list) => { for (const s of list) if (Math.abs(v - s) < 0.012) return s; return v; };
    let d = null;
    h.addEventListener("pointerdown", e => {
      const t = e.target;
      if (!(t.dataset.h || t.classList.contains("grip"))) return;
      e.preventDefault(); e.stopPropagation();
      d = { h: t.dataset.h || (h.classList.contains("rotmode") ? "rot" : "move"), x: e.clientX, y: e.clientY, r: [...rect], b: box.getBoundingClientRect(), moved: false };
      if (d.h === "rot") {
        const nb = node.getBoundingClientRect();
        Object.assign(d, { cx: nb.left + nb.width / 2, cy: nb.top + nb.height / 2, r0: rot.get() });
        d.a0 = Math.atan2(e.clientY - d.cy, e.clientX - d.cx);
      }
      t.setPointerCapture(e.pointerId);
    });
    h.addEventListener("pointermove", e => {
      if (!d) return;
      d.moved = true;
      if (d.h === "rot") {
        let v = d.r0 + (Math.atan2(e.clientY - d.cy, e.clientX - d.cx) - d.a0) * 180 / Math.PI;
        v = ((v + 180) % 360 + 360) % 360 - 180;
        for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(v - s) < 4) v = s;     // straight angles snap
        rot.set(Math.round(v * 10) / 10);
        grip.dataset.deg = Math.round(v) + "°";
        return;
      }
      const dx = (e.clientX - d.x) / d.b.width, dy = (e.clientY - d.y) / d.b.height, MIN = 0.05;
      let [x, y, w, hh] = d.r, R = x + w, B = y + hh;
      if (d.h === "move") {
        x = snap(x + dx, xs); if (x === d.r[0] + dx) { const r2 = snap(x + w, xs); x = r2 - w; }
        y = snap(y + dy, ys); if (y === d.r[1] + dy) { const b2 = snap(y + hh, ys); y = b2 - hh; }
      } else {
        if (d.h.includes("w")) x = Math.min(R - MIN, snap(x + dx, xs));
        if (d.h.includes("e")) R = Math.max(x + MIN, snap(R + dx, xs));
        if (d.h.includes("n")) y = Math.min(B - MIN, snap(y + dy, ys));
        if (d.h.includes("s")) B = Math.max(y + MIN, snap(B + dy, ys));
        w = R - x; hh = B - y;
      }
      rect[0] = x; rect[1] = y; rect[2] = w; rect[3] = hh;
      place(node, rect);
      if (cross && d.h === "move") cross(e, false);
    });
    const end = e => {
      if (!d) return;
      const dd = d; d = null;
      delete grip.dataset.deg;
      if (!dd.moved) return;
      if (cross && dd.h === "move") {
        const now = [...rect];
        rect.splice(0, 4, ...dd.r);                    // if the photo leaves for the other page, the frame stays put
        if (cross(e, true)) return;
        rect.splice(0, 4, ...now);
      }
      done();
    };
    h.addEventListener("pointerup", end);
    h.addEventListener("pointercancel", end);
    h.addEventListener("click", e => e.stopPropagation());
  }

  function select(k, i) {
    if (!isSel(k, i)) rotMode = false;
    if (isSel(k, i)) return;
    A.sel = { k, i };
    drawCanvas(); drawProps();
  }

  function bindPage(el, pg) {
    const photos = el.querySelector(".al-photos"), inn = el.querySelector(".al-in");
    const idx = A.album.pages.indexOf(pg), mine = pg === page();
    el.addEventListener("pointerdown", () => focusPage(idx), true);
    el.addEventListener("focusin", () => focusPage(idx));
    el.addEventListener("click", e => { if (e.target === el || e.target === inn || e.target === photos) { if (A.sel) { A.sel = null; drawCanvas(); drawProps(); } } });
    // text
    el.querySelectorAll("[contenteditable]").forEach(d => {
      d.addEventListener("input", () => { d._bind(d.textContent); scheduleSave(); });
      d.addEventListener("blur", () => { pushHistory(); drawStrip(); });
      d.addEventListener("keydown", e => {
        if (e.key === "Enter" && !d.dataset.multi) { e.preventDefault(); d.blur(); }
        if (e.key === "Escape") d.blur();
        e.stopPropagation();
      });
    });
    const finish = () => { pushHistory(); scheduleSave(); drawStrip(); drawLayouts(); };

    // photo frames
    el.querySelectorAll(".al-slot").forEach(slot => {
      const i = +slot.dataset.i, it = (pg.items || [])[i], filled = !!(it && it.pid), sel = mine && isSel("slot", i);
      slot.addEventListener("click", e => {
        e.stopPropagation();
        if (!filled && !sel) { A.sel = { k: "slot", i }; drawCanvas(); drawProps(); openPicker(i); return; }
        select("slot", i);
      });
      slot.addEventListener("dblclick", e => { e.stopPropagation(); openPicker(i); });
      slot.draggable = filled && !sel;
      slot.addEventListener("dragstart", e => startDrag(e, { slot: i, page: idx }, slot));
      slot.addEventListener("dragend", endDrag);
      if (!sel) return;
      if (pg.type === "photos" || pg.free) {
        const g = ensureGeom(pg);
        const slotRot = { get: () => ((pg.items || [])[i] || {}).rot || 0,
                          set: v => { pg.items = pg.items || []; pg.items[i] = pg.items[i] || {}; pg.items[i].rot = v; slot.style.transform = v ? `rotate(${v}deg)` : ""; } };
        addHandles(slot, g.slots[i], photos, g.slots.filter((_, k) => k !== i).concat(g.texts), finish, (e, final) => {
          document.querySelectorAll("#al-canvas .al-slot.over").forEach(x => x.classList.remove("over"));
          if (!filled || e.clientX == null) return false;
          const other = [...document.querySelectorAll("#al-canvas .al-page.editable")].find(p => {
            const r = p.getBoundingClientRect();
            return p !== el && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
          });
          const t = other && nearestSlot(e.clientX, e.clientY, other);
          if (!t) return false;
          if (!final) { t.classList.add("over"); return false; }
          moveItem(idx, i, +other.dataset.p, +t.dataset.i);
          return true;
        }, slotRot);
      }
      const img = slot.querySelector("img");
      if (!img) return;
      // inside a selected photo: drag = crop (re-centre), wheel = zoom
      let d = null;
      img.addEventListener("pointerdown", e => {
        e.preventDefault(); e.stopPropagation();
        d = { x: e.clientX, y: e.clientY, ix: it.x ?? 50, iy: it.y ?? 50, moved: false };
        img.setPointerCapture(e.pointerId);
      });
      img.addEventListener("pointermove", e => {
        if (!d) return;
        const r = slot.getBoundingClientRect();
        d.moved = true;
        it.x = Math.min(100, Math.max(0, d.ix - (e.clientX - d.x) / r.width * 120 / (it.zoom || 1)));
        it.y = Math.min(100, Math.max(0, d.iy - (e.clientY - d.y) / r.height * 120 / (it.zoom || 1)));
        styleItem(slot, null, img, it);
      });
      img.addEventListener("pointerup", () => { if (d && d.moved) finish(); d = null; });
      slot.addEventListener("wheel", e => {
        e.preventDefault();
        it.zoom = Math.min(4, Math.max(1, (it.zoom || 1) * Math.exp(-e.deltaY * 0.0015)));
        styleItem(slot, null, img, it);
        clearTimeout(slot._wz); slot._wz = setTimeout(() => { finish(); drawProps(); }, 350);
      }, { passive: false });
    });

    // note blocks
    el.querySelectorAll(".al-note").forEach(note => {
      const k = +note.dataset.k;
      note.addEventListener("click", e => { e.stopPropagation(); select("note", k); });
      if (mine && isSel("note", k)) { const g = ensureGeom(pg); addHandles(note, g.texts[k], photos, g.slots.concat(g.texts.filter((_, j) => j !== k)), finish); }
    });

    // free elements
    el.querySelectorAll(".al-extra").forEach(d => {
      const k = d.dataset.k, i = +d.dataset.i;
      d.addEventListener("click", e => { e.stopPropagation(); select(k, i); });
      if (mine && isSel(k, i)) {
        const x = k === "over" ? A.album.overlays[i] : pg.extras[i];
        addHandles(d, x.r, inn, [], finish, null, { get: () => x.rot || 0, set: v => { x.rot = v; styleExtra(d, x); } });
      }
    });
  }

  // ── adding elements ───────────────────────────────────
  function addElement(kind) {
    const pg = page();
    if (kind === "frame") {
      if (pg.type !== "photos" && !pg.free) { toast("Ajoutez un cadre sur une page de photos", "info"); return; }
      const g = ensureGeom(pg);
      g.slots.push([0.3, 0.3, 0.4, 0.4]); pg.items = pg.items || [];
      while (pg.items.length < g.slots.length) pg.items.push(null);
      A.sel = { k: "slot", i: g.slots.length - 1 };
      commit();
    } else if (kind === "text") addTexts(TEXTS()[0].items);
    else if (kind === "icon") openIcons();
    else if (kind === "sticker") setTool("stickers", false);
    else { A.fileFor = "extra"; $("al-file").click(); }
  }
  async function uploadAsset(file) {
    const fd = new FormData();
    fd.append("file", file);
    const r = await fetch(`/api/albums/${A.album.id}/assets`, { method: "POST", body: fd });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
    return j;
  }
  async function addImage(file) {
    try {
      const j = await uploadAsset(file);
      if (A.fileFor === "bg") { bgEdit(B => { B.src = j.name; delete B.pid; B.opacity = B.opacity ?? 0.35; }); commit(); setTool("fonds", false); return; }
      const im = new Image();
      im.onload = () => {
        const f = fmt(), w = 0.22, h = w * (im.naturalHeight / im.naturalWidth) * f.w / f.h;
        const pg = page();
        pg.extras = pg.extras || [];
        pg.extras.push({ id: uid(), kind: "image", r: [0.5 - w / 2, 0.5 - h / 2, w, h], src: j.name, opacity: 1 });
        A.sel = { k: "extra", i: pg.extras.length - 1 };
        commit();
        toast("Image ajoutée. Cochez « Sur toutes les pages » pour en faire un logo répété.", "success", 4500);
      };
      im.src = asset(j.name);
    } catch (e) { toast("Erreur : " + e.message, "error"); }
  }

  // ── pictograms and logos: free libraries through the public Iconify API ──
  const SUGG = [["Voyage", "travel"], ["Montagne", "mountain"], ["Plage", "beach"], ["Soleil", "sun"], ["Avion", "airplane"],
                ["Randonnée", "hiking"], ["Appareil photo", "camera"], ["Carte", "map"], ["Boussole", "compass"], ["Lieu", "map-marker"],
                ["Cœur", "heart"], ["Étoile", "star"], ["Vélo", "bicycle"], ["Bateau", "sailboat"], ["Voiture", "car"], ["Maison", "home"],
                ["Fête", "party"], ["Fleur", "flower"], ["Arbre", "tree"], ["Flèche", "arrow"]];
  const IC = { kind: "icons", q: "", color: "#222222", seq: 0 };
  const ICON_API = "https://api.iconify.design";
  function openIcons() {
    IC.color = look().fg;
    $("al-ic-color").value = IC.color;
    $("al-ic-sugg").innerHTML = "";
    for (const [label, q] of SUGG) {
      const b = document.createElement("button");
      b.className = "chip-btn"; b.textContent = label;
      b.addEventListener("click", () => { $("al-ic-q").value = q; IC.q = q; searchIcons(); });
      $("al-ic-sugg").appendChild(b);
    }
    $("al-icons").style.display = "flex";
    if (!IC.q) { IC.q = "travel"; $("al-ic-q").value = IC.q; }
    if ((IC.items || []).length) drawIcons(); else searchIcons();
    $("al-ic-q").focus();
  }
  const closeIcons = () => { $("al-icons").style.display = "none"; };
  /** One request for the search, then one per icon library for the drawings (never one per icon:
      the service limits the number of requests). Results are kept, so recolouring costs nothing. */
  async function searchIcons() {
    const my = ++IC.seq;
    document.querySelectorAll("#al-ic-kind button").forEach(b => b.classList.toggle("active", b.dataset.v === IC.kind));
    if (!IC.q.trim()) { iconMsg("Tapez un mot (en anglais) ou choisissez une suggestion."); return; }
    iconMsg("Recherche…");
    try {
      const url = `${ICON_API}/search?query=${encodeURIComponent(IC.q.trim())}&limit=64` + (IC.kind === "brands" ? "&prefixes=simple-icons,logos,cib" : "");
      const j = await (await fetch(url)).json();
      const byPrefix = new Map();
      for (const id of j.icons || []) {
        if (!/^[a-z0-9-]+:[a-z0-9-]+$/.test(id)) continue;
        const [prefix, name] = id.split(":");
        if (!byPrefix.has(prefix)) byPrefix.set(prefix, []);
        byPrefix.get(prefix).push(name);
      }
      const sets = await Promise.all([...byPrefix].map(([prefix, names]) =>
        fetch(`${ICON_API}/${prefix}.json?icons=${names.join(",")}`).then(r => r.ok ? r.json() : null).catch(() => null)));
      if (my !== IC.seq) return;
      IC.items = [];
      [...byPrefix].forEach(([prefix, names], k) => {
        const set = sets[k];
        if (!set || !set.icons) return;
        for (const name of names) {
          const ic = set.icons[name] || set.icons[(set.aliases && set.aliases[name] || {}).parent];
          if (!ic || !ic.body || /<script|<foreignObject|\son\w+\s*=/i.test(ic.body)) continue;
          const w = ic.width || set.width || 16, h = ic.height || set.height || 16;
          IC.items.push({ id: `${prefix}:${name}`, label: name.replace(/-/g, " ") + " — " + (((j.collections || {})[prefix] || {}).name || prefix),
                          svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ic.left || 0} ${ic.top || 0} ${w} ${h}">${ic.body}</svg>` });
        }
      });
      drawIcons();
    } catch { if (my === IC.seq) iconMsg("Recherche indisponible : une connexion Internet est nécessaire."); }
  }
  const iconMsg = t => { $("al-ic-grid").innerHTML = `<p class="al-hint" style="padding:30px;text-align:center;grid-column:1/-1">${t}</p>`; };
  function drawIcons() {
    const grid = $("al-ic-grid");
    if (!(IC.items || []).length) { iconMsg("Aucun résultat. Essayez un autre mot, en anglais (« lighthouse », « tent », « wave »…)."); return; }
    grid.innerHTML = "";
    for (const it of IC.items) {
      const b = document.createElement("button");
      b.className = "al-ic"; b.title = it.label;
      const im = document.createElement("img");          // through <img>: a drawing, never live markup
      im.alt = ""; im.src = iconSrc({ svg: it.svg, color: IC.color });
      b.appendChild(im);
      b.addEventListener("click", () => addIcon(it));
      grid.appendChild(b);
    }
  }
  function addIcon(it) {
    const f = fmt(), w = 0.14, h = w * f.w / f.h, pg = page();
    pg.extras = pg.extras || [];
    pg.extras.push({ id: uid(), kind: "icon", r: [0.5 - w / 2, 0.5 - h / 2, w, h], svg: it.svg, color: IC.color, name: it.id, opacity: 1 });
    A.sel = { k: "extra", i: pg.extras.length - 1 };
    closeIcons();
    commit();
  }

  // ── background panel ──────────────────────────────────
  const BG_SCOPES = [["all", "Toutes les pages"], ["left", "Pages de gauche"], ["right", "Pages de droite"], ["page", "Cette page seulement"]];
  const bgGet = () => A.bgScope === "page" ? page().bg : (A.album.bg || {})[A.bgScope];
  function bgEdit(fn) {
    let B;
    if (A.bgScope === "page") B = page().bg = page().bg || {};
    else { A.album.bg = A.album.bg || {}; B = A.album.bg[A.bgScope] = A.album.bg[A.bgScope] || {}; }
    fn(B);
  }
  function bgClear() {
    if (A.bgScope === "page") delete page().bg; else if (A.album.bg) delete A.album.bg[A.bgScope];
  }
  /** a small swatch drawn exactly like a page background (1em = 1 % of its width) */
  function swatch(B, w = 64) {
    const sw = document.createElement("div");
    sw.className = "al-sw";
    sw.style.width = w + "px"; sw.style.fontSize = w / 100 + "px";
    sw.style.background = look().bg;
    sw.appendChild(bgEl(B, { res: "thumb" }));
    return sw;
  }
  let bgCat = "Papiers";
  function drawBg() {
    const box = $("al-bg");
    if (!box || !A.album || !page() || A.tool !== "fonds" || !A.drawer) return;
    box.innerHTML = "";
    const B = bgGet() || {}, L = look();
    const panel = (title, hint) => {
      const p = document.createElement("div"); p.className = "al-panel";
      p.innerHTML = `<div class="section-label">${title}</div>` + (hint ? `<p class="al-hint" style="margin:-4px 0 8px">${hint}</p>` : "");
      box.appendChild(p); return p;
    };
    const btnRow = (host, list) => {
      const r = document.createElement("div"); r.className = "al-btnrow";
      for (const [label, fn, cls, title] of list) { const b = document.createElement("button"); b.className = "btn " + (cls || "btn-outline"); b.textContent = label; if (title) b.title = title; b.addEventListener("click", fn); r.appendChild(b); }
      host.appendChild(r); return r;
    };
    const apply = (fn, final = true) => { bgEdit(fn); if (final) commit(); else { drawCanvas(); scheduleSave(); } };

    // where
    const pw = panel("S'applique à");
    const sel = document.createElement("select");
    sel.className = "filter-input"; sel.style.width = "100%";
    sel.innerHTML = BG_SCOPES.map(([v, l]) => `<option value="${v}">${l}${v !== "page" && (A.album.bg || {})[v] ? " ●" : v === "page" && page().bg ? " ●" : ""}</option>`).join("");
    sel.value = A.bgScope;
    sel.addEventListener("change", () => { A.bgScope = sel.value; drawBg(); });
    pw.appendChild(sel);
    const eff = page().bg ? "son propre fond" : A.cur > 0 && (A.album.bg || {})[A.cur % 2 ? "right" : "left"] ? `le fond des pages de ${A.cur % 2 ? "droite" : "gauche"}`
              : (A.album.bg || {}).all ? "le fond de toutes les pages" : "le fond du thème";
    const hint = document.createElement("p"); hint.className = "al-hint"; hint.style.marginTop = "6px";
    hint.textContent = `La page ${A.cur + 1} utilise ${eff}. Le plus précis l'emporte : cette page, puis gauche / droite, puis toutes.`;
    pw.appendChild(hint);

    // ready-made backgrounds
    const pr = panel("Fonds tout faits", "Un clic pour l'appliquer, puis tout reste réglable plus bas.");
    const cats = [...new Set(PRESETS.map(p => p.cat))];
    const tabs = document.createElement("div"); tabs.className = "al-bg-cats";
    for (const c of cats) { const t = document.createElement("button"); t.textContent = c; t.className = c === bgCat ? "active" : ""; t.addEventListener("click", () => { bgCat = c; drawBg(); }); tabs.appendChild(t); }
    pr.appendChild(tabs);
    const grid = document.createElement("div"); grid.className = "al-bg-grid";
    for (const p of PRESETS.filter(p => p.cat === bgCat)) {
      const cell = document.createElement("button");
      cell.className = "al-bg-cell"; cell.title = p.n;
      cell.appendChild(swatch(p.b, 66));
      const lab = document.createElement("span"); lab.textContent = p.n; cell.appendChild(lab);
      cell.addEventListener("click", () => apply(x => { const keep = { pid: x.pid, src: x.src, opacity: x.opacity, fit: x.fit };
        for (const k of Object.keys(x)) delete x[k];
        Object.assign(x, clone(p.b));
        if (keep.pid || keep.src) Object.assign(x, keep); }));
      grid.appendChild(cell);
    }
    pr.appendChild(grid);
    btnRow(pr, [["✦ Au hasard", () => { const p = PRESETS[Math.floor(Math.random() * PRESETS.length)]; bgCat = p.cat; apply(x => { for (const k of Object.keys(x)) delete x[k]; Object.assign(x, clone(p.b)); }); toast(`Fond « ${p.n} »`, "info", 1800); }, "btn-ghost"]]);

    // colours
    const pc = panel("Harmonies de couleurs", "Change les couleurs de tout l'album : fond, textes, accent et motif.");
    const pal = document.createElement("div"); pal.className = "al-pals";
    for (const [n, bgc, fg, muted, accent] of PALETTES) {
      const b = document.createElement("button"); b.className = "al-pal"; b.title = n;
      b.innerHTML = [bgc, fg, muted, accent].map(c => `<i style="background:${c}"></i>`).join("");
      b.addEventListener("click", () => {
        A.album.style = { ...(A.album.style || {}), bg: bgc, fg, muted, accent, tcolor: undefined };
        const all = (A.album.bg || {}).all;
        if (all) {
          if (all.color) all.color = bgc;
          if (all.grad && all.grad.c2) all.grad.c2 = all.grad.type === "vignette" ? darken(bgc, .6) : luma(bgc) > .5 ? soften(accent, .55) : darken(accent, .55);
          if (all.pat) all.pat.c = accent;
          if (all.deco && all.deco.c) all.deco.c = accent;
          delete all.fg;
        }
        commit();
      });
      pal.appendChild(b);
    }
    pc.appendChild(pal);
    const ph = document.createElement("div"); ph.className = "al-photo-cols";
    pc.appendChild(ph);
    const pid = ((page().items || []).find(it => it && it.pid) || {}).pid || (A.album.pages[0].items || []).find(it => it && it.pid)?.pid;
    if (pid) {
      ph.innerHTML = `<span class="al-hint">Couleurs de la photo de cette page :</span>`;
      photoColors(pid).then(cols => {
        for (const c of cols) {
          const b = document.createElement("button"); b.className = "al-col"; b.style.background = c; b.title = "Fond pastel de cette couleur";
          b.addEventListener("click", () => apply(x => { x.color = soften(c); x.fg = darken(c, .78); if (x.pat) x.pat.c = c; }));
          ph.appendChild(b);
        }
        if (cols.length) {
          const h = document.createElement("button"); h.className = "btn btn-ghost"; h.textContent = "Harmoniser tout l'album";
          h.title = "Fond, textes et accent tirés de cette photo";
          h.addEventListener("click", () => {
            const sat = c => { const [r, g, b] = rgb(c); return Math.max(r, g, b) - Math.min(r, g, b); };
            const acc = [...cols].sort((x, y) => sat(y) - sat(x))[0], base = cols[0];
            A.album.style = { ...(A.album.style || {}), bg: soften(base, .88), fg: darken(base, .8), muted: darken(base, .45), accent: acc };
            commit();
          });
          ph.appendChild(h);
        }
      });
    }

    // fine settings
    const pf = panel("Réglages du fond");
    const wrap = document.createElement("div"); wrap.className = "al-custom"; pf.appendChild(wrap);
    const ctl = (label, kind, value, set, o = {}) => {
      const row = document.createElement("label");
      row.textContent = label;
      let inp;
      if (kind === "select") {
        inp = document.createElement("select"); inp.className = "filter-input";
        inp.innerHTML = o.options.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
        inp.value = value;
      } else {
        inp = document.createElement("input"); inp.type = kind === "check" ? "checkbox" : kind;
        if (kind === "range") { inp.min = o.min; inp.max = o.max; inp.step = o.step; }
        if (kind === "check") inp.checked = !!value; else inp.value = value;
      }
      const read = () => kind === "check" ? inp.checked : kind === "range" ? parseFloat(inp.value) : inp.value;
      if (kind !== "select" && kind !== "check") inp.addEventListener("input", () => apply(b => set(b, read()), false));
      inp.addEventListener("change", () => apply(b => set(b, read())));
      row.appendChild(inp); wrap.appendChild(row);
    };
    const sub = t => { const d = document.createElement("div"); d.className = "al-sublabel"; d.textContent = t; wrap.appendChild(d); };
    ctl("Couleur", "color", B.color || L.bg, (b, v) => { b.color = v; });
    const g = B.grad || {};
    ctl("Type", "select", g.type || "none", (b, v) => { b.grad = { ...(b.grad || {}), type: v }; if (v !== "none" && !b.grad.c2) b.grad.c2 = darken(b.color || L.bg, .25); },
        { options: Object.entries(GRADS) });
    if (g.type && g.type !== "none") {
      ctl("2ᵉ couleur", "color", g.c2 || "#000000", (b, v) => { b.grad.c2 = v; });
      if (g.type === "linear" || g.type === "split") ctl("Angle", "range", g.angle ?? 180, (b, v) => { b.grad.angle = v; }, { min: 0, max: 360, step: 5 });
      if (g.type === "vignette") ctl("Intensité", "range", g.a ?? .45, (b, v) => { b.grad.a = v; }, { min: .05, max: 1, step: .01 });
    }
    sub("Motif");
    const pt = B.pat || {};
    ctl("Motif", "select", pt.id || "", (b, v) => { if (!v) delete b.pat; else b.pat = { c: (b.pat || {}).c || darken(b.color || L.bg, .5), a: (b.pat || {}).a ?? .3, s: (b.pat || {}).s || 1, id: v }; },
        { options: [["", "Aucun"], ...Object.entries(PATTERNS).map(([k, p]) => [k, p[0]])] });
    if (pt.id) {
      ctl("Couleur du motif", "color", pt.c || "#000000", (b, v) => { b.pat.c = v; });
      ctl("Intensité", "range", pt.a ?? .3, (b, v) => { b.pat.a = v; }, { min: .02, max: 1, step: .01 });
      ctl("Taille", "range", pt.s || 1, (b, v) => { b.pat.s = v; }, { min: .3, max: 3, step: .05 });
    }
    sub("Image");
    if (B.pid || B.src) {
      ctl("Opacité", "range", B.opacity ?? .35, (b, v) => { b.opacity = v; }, { min: .03, max: 1, step: .01 });
      ctl("Ajustement", "select", B.fit || "cover", (b, v) => { b.fit = v; }, { options: [["cover", "Remplir la page"], ["contain", "Image entière"], ["tile", "Mosaïque"]] });
      if (B.fit === "tile") ctl("Taille des tuiles", "range", B.tile || 25, (b, v) => { b.tile = v; }, { min: 5, max: 100, step: 1 });
      ctl("Flou", "range", B.blur || 0, (b, v) => { b.blur = v; }, { min: 0, max: 3, step: .05 });
      ctl("Noir & blanc", "check", B.gray, (b, v) => { b.gray = v; });
      ctl("Sépia", "check", B.sepia, (b, v) => { b.sepia = v; });
    }
    btnRow(pf, [["Photo du projet…", () => openPicker(null, pid => apply(b => { b.pid = pid; delete b.src; b.opacity = b.opacity ?? .35; }))],
                ["Image…", () => { A.fileFor = "bg"; $("al-file").click(); }]]);
    if (B.pid || B.src) btnRow(pf, [["Retirer l'image", () => apply(b => { for (const k of ["pid", "src", "opacity", "fit", "tile", "blur", "gray", "sepia"]) delete b[k]; }), "btn-ghost"]]);
    const d = B.deco || {};
    sub("Cadre de page");
    ctl("Style", "select", d.style || "none", (b, v) => { b.deco = { ...(b.deco || {}), style: v }; if (v !== "none" && !b.deco.c) b.deco.c = L.fg; }, { options: Object.entries(DECOS) });
    if (d.style && d.style !== "none") {
      if (d.style !== "airmail") ctl("Couleur", "color", d.c || L.fg, (b, v) => { b.deco.c = v; });
      ctl("Épaisseur", "range", d.w ?? .25, (b, v) => { b.deco.w = v; }, { min: .05, max: 1.5, step: .01 });
      ctl("Distance au bord", "range", d.inset ?? (d.style === "airmail" ? 0 : 3), (b, v) => { b.deco.inset = v; }, { min: 0, max: 12, step: .1 });
    }
    sub("Textes et thème");
    ctl("Couleur du texte", "color", B.fg || L.fg, (b, v) => { b.fg = v; });
    if (L.bgimg) ctl("Motif du thème", "check", !B.notheme, (b, v) => { b.notheme = !v; });

    // copy / clear
    const pa = panel("Copier ou retirer");
    const copyTo = to => { const src = clone(bgGet() || {}); A.album.bg = A.album.bg || {};
      if (to === "page") page().bg = src; else A.album.bg[to] = src; commit(); toast("Fond copié", "success", 1500); };
    btnRow(pa, BG_SCOPES.filter(([v]) => v !== A.bgScope).map(([v, l]) => [l.replace("Pages de ", "").replace(" seulement", "").replace("Toutes les pages", "Toutes"), () => copyTo(v), "btn-ghost", `Copier ce fond vers : ${l}`]));
    if (bgGet()) btnRow(pa, [["Retirer ce fond", () => { bgClear(); commit(); }, "btn-ghost"]]);
    if (A.bgScope === "all") btnRow(pa, [["Retirer les fonds de chaque page", () => { A.album.pages.forEach(p => delete p.bg); commit(); }, "btn-ghost",
                                          "Les pages qui ont leur propre fond reprennent celui de l'album"]]);
  }

  // ── style panel ───────────────────────────────────────
  const CUSTOM = [
    ["bg", "Fond de page", "color"], ["fg", "Texte", "color"], ["muted", "Texte discret", "color"], ["accent", "Couleur d'accent", "color"],
    ["accent2", "2ᵉ couleur d'accent", "color"],
    ["tstyle", "Style des titres", "select", { "": "Simple", banner: "Bandeau", label: "Étiquette", stamp: "Tampon", script: "Manuscrit", postcard: "Carte postale" }],
    ["frame", "Cadres photo", "select", { "": "Selon le thème", polaroid: "Polaroid" }],
    ["decorOn", "Stickers automatiques", "check"],
    ["title", "Police des titres", "font"], ["text", "Police du texte", "font"], ["script", "Police manuscrite", "font"],
    ["tcolor", "Couleur des titres", "color"], ["ts", "Taille des titres", "range", 0.5, 2, 0.05],
    ["weight", "Graisse des titres", "range", 100, 900, 100], ["tls", "Espacement des lettres", "range", -0.1, 0.8, 0.01],
    ["fs", "Taille du texte", "range", 0.6, 1.8, 0.05], ["upper", "Titres en majuscules", "check"],
    ["margin", "Marge de la page", "range", 0, 12, 0.2], ["gap", "Espace entre photos", "range", 0, 6, 0.1],
    ["radius", "Coins arrondis", "range", 0, 5, 0.1],
    ["bw", "Bordure des photos", "range", 0, 3, 0.1], ["bc", "Couleur de bordure", "color"],
    ["shadow", "Ombre", "check"], ["tilt", "Inclinaison", "range", 0, 5, 0.1],
  ];
  // ── my themes: a theme, its adjustments and the album's background, saved for every album ──
  let myThemes = null;
  async function loadMyThemes() {
    try { myThemes = await api("GET", "/api/albums/user-themes"); } catch { myThemes = []; }
    drawMyThemes();
  }
  function drawMyThemes() {
    const host = $("al-mythemes");
    if (!host) return;
    if (myThemes === null) { loadMyThemes(); return; }
    host.innerHTML = "";
    for (const t of myThemes) {
      const b = document.createElement("div");
      b.className = "al-mytheme" + (A.album.utheme === t.id ? " active" : "");
      b.title = t.name;
      const look0 = { ...(THEMES[t.base] || THEMES.classique), ...(t.style || {}) };
      const sw = document.createElement("div"); sw.className = "al-sw"; sw.style.width = "100%"; sw.style.fontSize = ".7px";
      sw.style.background = look0.bg;
      if (t.bg) sw.appendChild(bgEl(t.bg, { res: "thumb" }));
      const lab = document.createElement("span");
      lab.innerHTML = `<b style="font-family:${FALLBACK(look0.title).replace(/"/g, "'")};color:${t.bg && t.bg.fg || look0.fg}">Aa</b>`;
      lab.appendChild(document.createTextNode(t.name));
      sw.appendChild(lab);
      b.appendChild(sw);
      const x = document.createElement("i"); x.textContent = "×"; x.title = "Supprimer ce thème";
      x.addEventListener("click", async e => {
        e.stopPropagation();
        if (!confirm(`Supprimer le thème « ${t.name} » ? (les albums qui l'utilisent gardent leur style)`)) return;
        await api("DELETE", `/api/albums/user-themes/${t.id}`); loadMyThemes();
      });
      b.appendChild(x);
      b.addEventListener("click", () => {
        A.album.theme = t.base; A.album.style = clone(t.style || {}); A.album.utheme = t.id;
        A.album.bg = A.album.bg || {};
        if (t.bg) A.album.bg.all = clone(t.bg); else delete A.album.bg.all;
        commit();
      });
      host.appendChild(b);
    }
    const add = document.createElement("button");
    add.className = "al-mytheme add"; add.textContent = "＋ Enregistrer mon style";
    add.title = "Garde le thème, ses réglages et le fond « toutes les pages » pour vos autres albums";
    add.addEventListener("click", async () => {
      const name = prompt("Nom de ce thème :", (THEMES[A.album.theme] || {}).label + " perso");
      if (!name) return;
      const t = await api("POST", "/api/albums/user-themes", { name: name.trim().slice(0, 40), base: A.album.theme, style: A.album.style || {},
                                                                bg: (A.album.bg || {}).all || null });
      A.album.utheme = t.id; scheduleSave(); loadMyThemes();
      toast(`Thème « ${t.name} » enregistré : il est proposé dans tous vos albums.`, "success", 4000);
    });
    host.appendChild(add);
  }

  function drawCustom() {
    const L = look(), box = $("al-custom");
    box.innerHTML = "";
    for (const [key, label, kind, min, max, step] of CUSTOM) {
      const row = document.createElement("label");
      row.textContent = label;
      let inp;
      if (kind === "font") {
        inp = document.createElement("select");
        inp.className = "filter-input";
        inp.innerHTML = FONT_GROUPS().map(([g, list]) => `<optgroup label="${g}">` + list.map(f => `<option style="font-family:${FALLBACK(f).replace(/"/g, "'")}">${f}</option>`).join("") + `</optgroup>`).join("");
        inp.value = L[key] || (key === "script" ? "Segoe Script" : "");
      } else if (kind === "select") {
        inp = document.createElement("select");
        inp.className = "filter-input";
        inp.innerHTML = Object.entries(min).map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
        inp.value = L[key] || "";
      } else {
        inp = document.createElement("input");
        inp.type = kind === "check" ? "checkbox" : kind;
        if (kind === "range") { inp.min = min; inp.max = max; inp.step = step; }
        if (kind === "check") inp.checked = key === "decorOn" ? L.decorOn !== false && !!L.decor : !!L[key];
        else inp.value = L[key] ?? { accent: L.muted, tcolor: L.fg, ts: 1, tls: 0, weight: 400 }[key] ?? "";
      }
      const read = () => kind === "check" ? inp.checked : kind === "range" ? parseFloat(inp.value) : inp.value;
      const live = () => {
        A.album.style = { ...(A.album.style || {}), [key]: read() };
        if (key === "decorOn" && read() && !look().decor)  // a theme without stickers: lend it the road-trip set
          A.album.style.decor = THEMES.roadtrip.decor;
        if (A.album.utheme) A.album.utheme = null;          // no longer exactly the saved theme
        if (["tstyle", "frame", "decorOn", "accent", "accent2", "accent3", "fg", "margin"].includes(key)) { drawCanvas(); drawStrip(); drawDecor(); }
        else document.querySelectorAll("#al-canvas .al-page, #al-pages .al-page").forEach(applyLook);
        scheduleSave();
      };
      inp.addEventListener("input", live);
      inp.addEventListener("change", () => { live(); pushHistory(); });
      row.appendChild(inp);
      box.appendChild(row);
    }
  }

  // ── history / saving ──────────────────────────────────
  const snap = () => JSON.stringify({ pages: A.album.pages, theme: A.album.theme, format: A.album.format,
                                      style: A.album.style || {}, overlays: A.album.overlays || [], bg: A.album.bg || {},
                                      utheme: A.album.utheme || null });
  function pushHistory() {
    const s = snap();
    if (A.history[A.hIndex] === s) return;
    A.history = A.history.slice(0, A.hIndex + 1);
    A.history.push(s);
    if (A.history.length > 80) A.history.shift();
    A.hIndex = A.history.length - 1;
  }
  function commit() { pushHistory(); scheduleSave(); drawAll(); }
  function restore(i) {
    if (i < 0 || i >= A.history.length) return;
    A.hIndex = i;
    Object.assign(A.album, JSON.parse(A.history[i]));
    A.cur = Math.min(A.cur, A.album.pages.length - 1); A.sel = null;
    $("al-format").value = A.album.format;
    scheduleSave(); drawAll();
  }
  function setSaved(t) { $("al-save").textContent = t; }
  function scheduleSave() { setSaved("Enregistrement…"); clearTimeout(A.saveTimer); A.saveTimer = setTimeout(saveNow, 700); }
  async function saveNow() {
    clearTimeout(A.saveTimer); A.saveTimer = null;
    if (!A.album) return;
    try {
      await api("PUT", `/api/albums/${A.album.id}`, { name: A.album.name, theme: A.album.theme, format: A.album.format,
                                                      pages: A.album.pages, style: A.album.style || {}, overlays: A.album.overlays || [], fonts: A.album.fonts || [],
                                                      bg: A.album.bg || {}, utheme: A.album.utheme || null });
      setSaved("Enregistré automatiquement");
    } catch (e) { setSaved("⚠ Non enregistré"); toast("Erreur d'enregistrement : " + e.message, "error"); }
  }
  async function flushSave() { if (A.saveTimer) await saveNow(); }

  // ── preview ───────────────────────────────────────────
  function showPreview(i) {
    const spread = A.view === "spread", n = A.album.pages.length;
    A.pv = Math.min(Math.max(i, 0), (spread ? spreadCount() : n) - 1);
    const host = $("al-pv-stage");
    $("al-previewer").style.display = "flex";
    host.innerHTML = "";
    const list = spread ? spreadPages(A.pv) : [A.pv];
    const f = fmt(), r = host.getBoundingClientRect();
    const w = Math.max(60, Math.min(r.width / list.length, r.height * f.w / f.h));
    for (const p of list) {
      const el = typeof p === "number" ? pageEl(A.album.pages[p], { res: 1800 / list.length }) : ghostEl(p);
      el.style.width = w + "px";
      host.appendChild(el);
    }
    const nums = list.filter(p => typeof p === "number").map(p => p + 1);
    $("al-pv-pos").textContent = `${nums.join(" – ")} / ${n}`;
  }
  const closePreview = () => { $("al-previewer").style.display = "none"; $("al-pv-stage").innerHTML = ""; };

  // ── export : print files ──────────────────────────────
  /** Pages as a print service wants them: cover first, back cover last, even count, minimum */
  function printPages(fix, book) {
    const pages = [...A.album.pages];
    if (!fix) return pages;
    const B = A.meta.books[book];
    const back = { id: "back", type: "blank" };
    let n = pages.length + 1;
    while (n < B.min || n % 2) { pages.push({ id: "blank" + n, type: "blank" }); n++; }
    pages.push(back);
    return pages;
  }
  function drawChecks() {
    const B = A.meta.books[$("al-ex-book").value], f = fmt(), n = A.album.pages.length, fix = $("al-ex-fix").checked;
    const total = printPages(fix, $("al-ex-book").value).length;
    const px = Math.round(f.w / 25.4 * A.meta.dpi), py = Math.round(f.h / 25.4 * A.meta.dpi);
    const rows = [
      [true, `Format des pages : ${f.label} — ${f.w} × ${f.h} mm, soit ${px} × ${py} px à ${A.meta.dpi} dpi`],
      [true, `Couverture en première page`],
      [fix, fix ? `4ᵉ de couverture ajoutée en dernière page` : `Pas de 4ᵉ de couverture : la dernière page de l'album servira de dos`],
      [total % 2 === 0, `${total} pages au total` + (total % 2 ? " — il faut un nombre pair" : "") + (fix && total !== n + 1 ? ` (${total - n - 1} page(s) blanche(s) ajoutée(s))` : "")],
      [total >= B.min, total >= B.min ? `Minimum de ${B.min} pages atteint` : `Minimum ${B.min} pages pour ce type de livre`],
      [total <= B.max, total <= B.max ? `Maximum de ${B.max} pages respecté` : `Trop de pages : maximum ${B.max} pour ce type de livre`],
      [null, `Gardez textes et logos à plus de ${A.meta.safe_mm} mm du bord : bouton « ▢ Zone sûre » sous la page`],
    ];
    const samples = A.album.pages.reduce((n, p) => n + (p.items || []).filter(it => it && !it.pid && it.sample).length, 0);
    if (samples) rows.push([false, `${samples} photo(s) d'exemple du modèle sont encore là : elles seront imprimées telles quelles (remplacez-les par les vôtres)`]);
    $("al-ex-checks").innerHTML = rows.map(([ok, t]) => `<div class="${ok === null ? "info" : ok ? "ok" : "bad"}">${ok === null ? "ℹ" : ok ? "✓" : "✕"} ${t}</div>`).join("");
  }
  function openExport() {
    $("al-ex-book").innerHTML = Object.entries(A.meta.books).map(([k, b]) => `<option value="${k}">${b.label} (${b.min} à ${b.max} pages)</option>`).join("");
    $("al-ex-form").style.display = ""; $("al-ex-progress").style.display = "none";
    $("al-export-dlg").style.display = "flex";
    drawChecks();
  }

  let cssText = null, fontFaces = null;
  const fontCache = new Map();
  /** @font-face rules (as data: URLs) for the bundled fonts named in the page */
  async function pageFonts(xml) {
    if (!fontFaces) {
      const css = await (await fetch("/static/css/fonts.css")).text();
      fontFaces = [...css.matchAll(/@font-face \{[^}]*font-family: "([^"]+)";[^}]*font-weight: (\d+);[^}]*url\(([^)]+)\)[^}]*\}/g)].map(m => ({ fam: m[1], w: m[2], url: m[3] }));
    }
    const out = [];
    for (const f of [...fontFaces, ...(A.album.fonts || []).map(x => ({ fam: x.family, w: x.weight, url: asset(x.src), style: x.style }))]) {
      if (!xml.includes(f.fam)) continue;
      if (!fontCache.has(f.url)) {
        const blob = await (await fetch(f.url)).blob();
        fontCache.set(f.url, await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); }));
      }
      out.push(`@font-face { font-family: "${f.fam}"; font-weight: ${f.w}; font-style: ${f.style || "normal"}; src: url(${fontCache.get(f.url)}); }`);
    }
    return out.join("\n");
  }
  const dataCache = new Map();
  async function dataUrl(url) {
    if (dataCache.has(url)) return dataCache.get(url);
    const blob = await (await fetch(url)).blob();
    const d = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
    dataCache.set(url, d);
    return d;
  }
  /** Draw one page at W × H pixels: the real DOM page, serialised into an SVG image */
  async function rasterPage(pg, W, H) {
    if (!cssText) cssText = await (await fetch("/static/css/album.css")).text();
    const el = pageEl(pg, { res: W, print: true });
    Object.assign(el.style, { width: W + "px", height: H + "px", aspectRatio: "auto" });
    for (const img of el.querySelectorAll("img")) img.setAttribute("src", await dataUrl(img.src));
    const xml = new XMLSerializer().serializeToString(el);
    const fonts = await pageFonts(xml);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="${W}" height="${H}">` +
      `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px"><style><![CDATA[${fonts}\n${cssText}]]></style>${xml}</div></foreignObject></svg>`;
    // a data: URL (not blob:) – otherwise Chrome marks the canvas as tainted and refuses to export it
    const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    try {
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("rendu de page impossible")); i.src = url; });
      const cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = look().bg; ctx.fillRect(0, 0, W, H);
      ctx.drawImage(im, 0, 0, W, H);
      return await new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error("export de page impossible")), "image/jpeg", 0.92));
    } finally { dataCache.clear(); }
  }

  async function exportFiles() {
    await flushSave();
    const f = fmt(), pages = printPages($("al-ex-fix").checked, $("al-ex-book").value);
    const W = Math.round(f.w / 25.4 * A.meta.dpi), H = Math.round(f.h / 25.4 * A.meta.dpi);
    $("al-ex-form").style.display = "none"; $("al-ex-progress").style.display = "";
    const base = `/api/albums/${A.album.id}/export`;
    try {
      await api("POST", `${base}/start`);
      for (let i = 0; i < pages.length; i++) {
        $("al-ex-text").textContent = `Création des pages… ${i + 1} / ${pages.length}`;
        $("al-ex-bar").value = i / pages.length * 100;
        const blob = await rasterPage(pages[i], W, H);
        const r = await fetch(`${base}/page/${i + 1}`, { method: "POST", body: blob });
        if (!r.ok) throw new Error("envoi de la page " + (i + 1));
      }
      $("al-ex-text").textContent = "Assemblage du PDF…"; $("al-ex-bar").value = 100;
      const res = await api("POST", `${base}/finish`);
      $("al-ex-text").innerHTML = `✓ <b>${res.pages} pages</b> créées.<br>PDF : ${res.size_mb} Mo, plus une image JPEG par page.<br><span class="al-hint">${res.dir}</span>`;
      const b = document.createElement("button");
      b.className = "btn btn-primary"; b.textContent = "📂 Ouvrir le dossier"; b.style.marginTop = "12px";
      b.addEventListener("click", () => api("POST", `${base}/open`).catch(e => toast(e.message, "error")));
      $("al-ex-text").appendChild(document.createElement("br")); $("al-ex-text").appendChild(b);
    } catch (e) {
      $("al-ex-text").textContent = "Erreur : " + e.message;
    }
  }

  /** Quick PDF through the browser's print dialog (vector text, lighter file) */
  async function exportQuick() {
    await flushSave();
    $("al-export-dlg").style.display = "none";
    const f = fmt();
    let rootEl = $("al-print-root");
    if (!rootEl) { rootEl = document.createElement("div"); rootEl.id = "al-print-root"; document.body.appendChild(rootEl); }
    rootEl.innerHTML = `<style>@page { size: ${f.w}mm ${f.h}mm; margin: 0; }</style>`;
    for (const pg of printPages($("al-ex-fix").checked, $("al-ex-book").value)) {
      const el = pageEl(pg, { res: 2400, print: true });
      el.style.width = f.w + "mm"; el.style.height = f.h + "mm";
      rootEl.appendChild(el);
    }
    const imgs = [...rootEl.querySelectorAll("img")];
    let done = 0;
    toast(`Préparation du PDF… 0 / ${imgs.length} photos`, "info", 600000);
    await Promise.all(imgs.map(img => new Promise(res => {
      const ok = () => { done++; if (done % 5 === 0 || done === imgs.length) toast(`Préparation du PDF… ${done} / ${imgs.length} photos`, "info", 600000); res(); };
      if (img.complete) ok(); else { img.onload = ok; img.onerror = ok; }
    })));
    toast("Dans la fenêtre qui s'ouvre, choisissez « Enregistrer au format PDF »", "success", 9000);
    const prev = document.title;
    document.title = A.album.name.replace(/_/g, " ");
    const cleanup = () => { document.title = prev; rootEl.innerHTML = ""; window.removeEventListener("afterprint", cleanup); };
    window.addEventListener("afterprint", cleanup);
    setTimeout(() => window.print(), 300);
  }

  // ── events ────────────────────────────────────────────
  $("al-new").addEventListener("click", () => openDialog("new"));
  $("al-new2").addEventListener("click", () => openDialog("new"));
  $("al-dlg-cancel").addEventListener("click", () => { $("al-dialog").style.display = "none"; });
  $("al-dlg-ok").addEventListener("click", runDialog);
  $("al-f-project").addEventListener("change", () => { if (dlgMode === "new") $("al-f-name").value = $("al-f-project").value.replace(/_/g, " "); });
  $("al-back").addEventListener("click", async () => { await flushSave(); showHome(); });
  $("al-name").addEventListener("change", () => { A.album.name = $("al-name").value.trim() || A.album.name; scheduleSave(); });
  $("al-format").addEventListener("change", e => { A.album.format = e.target.value; commit(); });
  $("al-undo").addEventListener("click", () => restore(A.hIndex - 1));
  $("al-redo").addEventListener("click", () => restore(A.hIndex + 1));
  $("al-regen").addEventListener("click", () => openDialog("regen"));
  $("al-preview").addEventListener("click", () => showPreview(A.view === "spread" ? spreadOf(A.cur) : A.cur));
  $("al-export").addEventListener("click", openExport);
  $("al-ex-close").addEventListener("click", () => { $("al-export-dlg").style.display = "none"; });
  $("al-ex-book").addEventListener("change", drawChecks);
  $("al-ex-fix").addEventListener("change", drawChecks);
  $("al-ex-go").addEventListener("click", exportFiles);
  $("al-ex-quick").addEventListener("click", exportQuick);
  $("al-prev").addEventListener("click", () => go(-1));
  $("al-next").addEventListener("click", () => go(1));
  function go(d) {
    let i = A.cur + d;
    if (A.view === "spread") {                        // one whole spread at a time
      const s = spreadOf(A.cur) + d;
      if (s < 0 || s >= spreadCount()) return;
      i = s === 0 ? 0 : s === 1 ? 1 : 2 * (s - 1);
    }
    if (i < 0 || i >= A.album.pages.length) return;
    A.cur = i; A.sel = null; drawPage();
  }
  $("al-view").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    A.view = b.dataset.v;
    try { localStorage.setItem("ps-album-view", A.view); } catch { /* private mode */ }
    drawStrip(); drawPage();
  });
  $("al-ic-close").addEventListener("click", closeIcons);
  $("al-icons").addEventListener("click", e => { if (e.target === $("al-icons")) closeIcons(); });
  let icTimer = null;
  $("al-ic-q").addEventListener("input", e => { IC.q = e.target.value; clearTimeout(icTimer); icTimer = setTimeout(searchIcons, 350); });
  $("al-ic-q").addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") closeIcons(); });
  $("al-ic-kind").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { IC.kind = b.dataset.v; searchIcons(); } });
  $("al-ic-color").addEventListener("input", e => { IC.color = e.target.value; drawIcons(); });
  $("al-drawer-close").addEventListener("click", () => { A.drawer = false; drawTool(); });
  $("al-tpl-export").addEventListener("click", exportModel);
  $("al-tpl-import").addEventListener("click", () => { tplWithLook = true; $("al-tpl-file").click(); });
  $("al-more-icons").addEventListener("click", openIcons);
  $("al-import-img").addEventListener("click", () => addElement("image"));
  for (const id of ["al-add"]) $(id).addEventListener("click", e => {
    e.stopPropagation();
    const m = $(id).parentElement, open = m.classList.contains("open");
    document.querySelectorAll("#app-album .menu").forEach(x => x.classList.remove("open"));
    m.classList.toggle("open", !open);
  });
  document.addEventListener("click", () => document.querySelectorAll("#app-album .menu").forEach(x => x.classList.remove("open")));
  $("al-add-menu").addEventListener("click", e => {
    const kind = e.target.dataset.add; if (!kind) return;
    addPage(kind, A.cur + 1);
  });
  $("al-file").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (f) addImage(f); });
  $("al-tray-seg").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { A.tray = b.dataset.v; drawTray(); } });
  $("al-style-reset").addEventListener("click", () => { A.album.style = {}; commit(); });
  $("al-pick-seg").addEventListener("click", e => { const b = e.target.closest("button"); if (b && A.pick) { A.pick.filter = b.dataset.v; drawPicker(); } });
  $("al-pick-size").addEventListener("click", e => { const b = e.target.closest("button"); if (b && A.pick) { A.pickSize = +b.dataset.v; drawPicker(); } });
  $("al-pick-close").addEventListener("click", closePicker);
  $("al-picker").addEventListener("click", e => { if (e.target === $("al-picker")) closePicker(); });
  $("al-pv-close").addEventListener("click", closePreview);
  $("al-pv-prev").addEventListener("click", () => showPreview(A.pv - 1));
  $("al-pv-next").addEventListener("click", () => showPreview(A.pv + 1));
  new ResizeObserver(() => { if (A.album && window.Shell.current === "album") drawCanvas(); }).observe($("al-stage"));

  function deleteSelected() {
    const pg = page(), s = A.sel;
    if (!s) return;
    if (s.k === "slot") { if ((pg.items || [])[s.i]) pg.items[s.i] = null; else return; }
    else if (s.k === "extra") pg.extras.splice(s.i, 1);
    else if (s.k === "over") A.album.overlays.splice(s.i, 1);
    else return;
    A.sel = null; commit();
  }
  document.addEventListener("keydown", e => {
    if (window.Shell.current !== "album" || !A.album) return;
    if (A.pick) { if (e.key === "Escape") closePicker(); return; }
    if ($("al-icons").style.display !== "none") { if (e.key === "Escape") closeIcons(); return; }
    if ($("al-export-dlg").style.display !== "none") { if (e.key === "Escape") $("al-export-dlg").style.display = "none"; return; }
    if ($("al-previewer").style.display !== "none") {
      if (e.key === "Escape") closePreview();
      else if (e.key === "ArrowLeft") showPreview(A.pv - 1);
      else if (e.key === "ArrowRight" || e.key === " ") showPreview(A.pv + 1);
      return;
    }
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") || document.activeElement?.isContentEditable) return;
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (mod && k === "z" && !e.shiftKey) { e.preventDefault(); restore(A.hIndex - 1); }
    else if (mod && (k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); restore(A.hIndex + 1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") go(-1);
    else if (e.key === "ArrowRight" || e.key === "PageDown") go(1);
    else if (mod && k === "d") {
      e.preventDefault();
      const pg = page(), s0 = A.sel, list = s0 && (s0.k === "over" ? A.album.overlays : s0.k === "extra" ? pg.extras : null), x = list && list[s0.i];
      if (x) { list.push({ ...clone(x), id: uid(), r: [x.r[0] + .03, x.r[1] + .03, x.r[2], x.r[3]] }); A.sel = { k: s0.k, i: list.length - 1 }; commit(); }
    }
    else if (e.key === "Escape") { A.sel = null; drawCanvas(); drawProps(); }
    else if (e.key === "Delete" || e.key === "Backspace") deleteSelected();
  });
  window.addEventListener("beforeunload", () => { if (A.saveTimer) saveNow(); });

  window.Shell.register("album", {
    onShow(arg) {
      if (arg && arg.project) { showHome().then(() => openDialog("new", arg.project)); return; }
      if (!A.album) showHome(); else drawAll();
    },
    onHide() { flushSave(); },
  });
  window.Album = { state: A, rasterPage };
})();
