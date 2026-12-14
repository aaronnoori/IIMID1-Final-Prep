/* Animated mechanisms: FcRn recycling · AIRE negative selection · Type I hypersensitivity · CD40L class switching
   · germinal center selection · T-cell synapse & anergy · Type II, III and IV hypersensitivity
   Every scene is a pure render(t, mode) on top of one requestAnimationFrame loop.
   Scenes only tick while their tab is visible. All element references are local (no ids). */
const Anim = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const S = (tag, a = {}, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const T = (p, x, y, txt, cls = "lab", anchor = "start") => { const e = S("text", { x, y, class: cls, "text-anchor": anchor }, p); e.textContent = txt; return e; };
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, f) => a + (b - a) * f;
  const ease = f => (f = clamp(f), f < .5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2);
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const tr = (e, x, y, r = 0, s = 1) => e.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${r.toFixed(1)}) scale(${Math.max(0.001, s).toFixed(3)})`);
  const op = (e, o) => { e.style.opacity = clamp(o).toFixed(3); };
  const len = p => (p._len || (p._len = p.getTotalLength()));
  function draw(p, f) { const L = len(p); if (!L) return; p.style.strokeDasharray = L; p.style.strokeDashoffset = L * (1 - clamp(f)); }
  function at(p, f) { return p.getPointAtLength(len(p) * clamp(f)); }
  const cubic = (a, b, c, d, f) => { const u = 1 - f; return { x: u*u*u*a.x + 3*u*u*f*b.x + 3*u*f*f*c.x + f*f*f*d.x, y: u*u*u*a.y + 3*u*u*f*b.y + 3*u*f*f*c.y + f*f*f*d.y }; };

  // Antibody glyph: arms up (Fab), stem down (Fc). Optional V-region tips in their own colour.
  function ab(parent, cls, tipCls) {
    const g = S("g", {}, parent);
    S("path", { d: "M0,1 L0,13", class: "abs " + cls }, g);
    S("path", { d: "M0,1 L-7,-8 M0,1 L7,-8", class: "abs " + cls }, g);
    if (tipCls) S("path", { d: "M-7,-8 L-10,-12 M7,-8 L10,-12", class: "abs " + tipCls }, g);
    return g;
  }
  // IgM pentamer: five small Ys around a ring
  function pentamer(parent, cls) {
    const g = S("g", {}, parent);
    S("circle", { r: 3, class: "fillc " + cls }, g);
    for (let k = 0; k < 5; k++) { const y = ab(g, cls); y.setAttribute("transform", `rotate(${k * 72}) translate(0,-9) rotate(180) scale(.55)`); }
    return g;
  }

  /* ---------- shell shared by all scenes ---------- */
  function shell(root, { steps, clickSteps, legend, extra, dur, loop }) {
    root.innerHTML = "";
    const card = document.createElement("div"); card.className = "card anim"; root.appendChild(card);
    const ctrls = document.createElement("div"); ctrls.className = "anim-ctrls"; card.appendChild(ctrls);
    const svg = S("svg", { viewBox: "0 0 800 420", class: "anim-svg", role: "img" }, card);
    const tp = dur ? transport(card, dur, loop) : null;
    let stepEl = null;
    if (steps) {
      stepEl = document.createElement("div"); stepEl.className = "anim-steps" + (clickSteps ? " click" : "");
      steps.forEach((s, i) => { const sp = document.createElement("span"); sp.textContent = (i + 1) + " · " + s; stepEl.appendChild(sp); });
      card.appendChild(stepEl);
      if (clickSteps) stepEl.addEventListener("click", e => { const i = [...stepEl.children].indexOf(e.target); if (i >= 0 && api.onStep) api.onStep(i); });
    }
    if (extra) { const ex = document.createElement("div"); ex.className = "anim-extra"; ex.innerHTML = extra; card.appendChild(ex); }
    const cap = document.createElement("div"); cap.className = "anim-cap"; cap.setAttribute("aria-live", "polite");
    cap.innerHTML = "<b></b> <span></span>"; card.appendChild(cap);
    if (legend) { const lg = document.createElement("div"); lg.className = "anim-legend"; lg.innerHTML = legend; card.appendChild(lg); }
    let capKey = "";
    const api = {
      card, ctrls, svg, stepEl, tp, onStep: null,
      setStep(i) { if (!stepEl) return; [...stepEl.children].forEach((c, k) => { c.classList.toggle("on", k === i); c.classList.toggle("done", k < i); }); },
      setCap(title, text) { const k = title + "|" + text; if (k === capKey) return; capKey = k; cap.children[0].textContent = title; cap.children[1].textContent = text; cap.classList.remove("flash"); void cap.offsetWidth; cap.classList.add("flash"); }
    };
    return api;
  }
  /* Transport bar: play/pause, scrubber, speed. Scenes draw from tp.t, so scrubbing is exact. */
  function transport(card, dur, loop) {
    const tp = { t: 0, playing: true, speed: 1, dur, loop: !!loop, stopAt: dur, dragging: false };
    const bar = document.createElement("div"); bar.className = "anim-tp";
    bar.innerHTML = `<button class="btn tp-play" aria-label="Play or pause"></button>
      <input class="tp-scrub" type="range" min="0" max="${dur}" step="0.01" value="0" aria-label="Scrub through the animation">
      <span class="tp-time"></span>
      <div class="seg tp-speed" aria-label="Playback speed">${[.25, .5, 1, 1.5, 2].map(v => `<button data-v="${v}"${v === 1 ? ' class="on"' : ""}>${v}×</button>`).join("")}</div>`;
    card.appendChild(bar);
    const pb = bar.querySelector(".tp-play"), sc = bar.querySelector(".tp-scrub"), tm = bar.querySelector(".tp-time"), sp = bar.querySelector(".tp-speed");
    pb.onclick = () => { if (tp.playing) tp.playing = false; else { if (!tp.loop && tp.t >= tp.dur - .01) tp.t = 0; tp.stopAt = tp.dur; tp.playing = true; } };
    sc.addEventListener("input", () => { tp.t = +sc.value; tp.stopAt = tp.dur; tp.dragging = true; });
    const release = () => { tp.dragging = false; };
    sc.addEventListener("change", release); sc.addEventListener("pointerup", release); sc.addEventListener("blur", release);
    sp.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; tp.speed = +b.dataset.v; [...sp.children].forEach(x => x.classList.toggle("on", x === b)); });
    tp.advance = dt => {
      if (!tp.playing || tp.dragging) return;
      tp.t += dt * tp.speed;
      if (tp.t >= tp.stopAt) { if (tp.loop && tp.stopAt >= tp.dur) tp.t -= tp.dur; else { tp.t = tp.stopAt; tp.playing = false; } }
    };
    let lastLbl = "";
    tp.sync = () => {
      if (!tp.dragging) sc.value = tp.t;
      sc.style.setProperty("--p", (tp.t / tp.dur * 100).toFixed(2) + "%");
      tm.textContent = tp.t.toFixed(1) + " / " + tp.dur + " s";
      const lbl = tp.playing ? "❚❚ Pause" : (!tp.loop && tp.t >= tp.dur - .01 ? "↻ Replay" : "▶ Play");
      if (lbl !== lastLbl) { pb.textContent = lbl; lastLbl = lbl; }
    };
    tp.reset = () => { tp.t = 0; tp.stopAt = tp.dur; tp.playing = true; };
    return tp;
  }
  function switchCtl(parent, label, opts, onChange) {
    const w = document.createElement("div");
    w.innerHTML = `<div class="note" style="margin-bottom:4px">${label}</div>`;
    const seg = document.createElement("div"); seg.className = "seg";
    opts.forEach((o, i) => { const b = document.createElement("button"); b.textContent = o[1]; b.dataset.v = o[0]; if (!i) b.className = "on"; seg.appendChild(b); });
    seg.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; [...seg.children].forEach(x => x.classList.toggle("on", x === b)); onChange(b.dataset.v); });
    w.appendChild(seg); parent.appendChild(w); return seg;
  }
  // cumulative stage boundaries
  const bounds = durs => durs.reduce((a, d) => (a.push(a[a.length - 1] + d), a), [0]);
  const stageAt = (B, t) => { for (let i = 0; i < B.length - 1; i++) if (t < B[i + 1]) return i; return B.length - 2; };

  /* =====================================================================
     1. FcRn recycling
     ===================================================================== */
  function fcrn(root) {
    const ui = shell(root, {
      steps: ["Uptake", "Acidify & bind", "Sort", "Release / degrade"], clickSteps: true, dur: 33, loop: true,
      legend: `<span><svg width="16" height="18" viewBox="-10 -13 20 28"><path d="M0,1 L0,13 M0,1 L-7,-8 M0,1 L7,-8" class="abs c-igg"/></svg> IgG</span>
               <span><svg width="16" height="16" viewBox="-8 -8 16 16"><circle r="5.5" class="prot"/></svg> other plasma protein</span>
               <span><svg width="16" height="16" viewBox="-8 -12 16 16"><path d="M-5,0 L-5,-8 M5,0 L5,-8 M-5,0 L5,0" class="fcrn"/></svg> FcRn</span>`
    });
    let mode = "normal";
    const tp = ui.tp;
    switchCtl(ui.ctrls, "FcRn", [["normal", "Normal"], ["absent", "FcRn absent"]], v => { mode = v; tp.reset(); });
    ui.onStep = i => { tp.t = Math.min(2, Math.floor(tp.t / 11)) * 11 + [0, 2.3, 3.6, 6.0][i] + .01; };
    const svg = ui.svg;
    S("rect", { x: 0, y: 0, width: 800, height: 92, class: "blood" }, svg);
    S("rect", { x: 0, y: 92, width: 800, height: 328, class: "cytosol" }, svg);
    T(svg, 14, 22, "Blood · pH 7.4", "lab ink");
    T(svg, 14, 410, "Endothelial cell (also phagocytes)");
    const membrane = S("path", { class: "membrane" }, svg);
    // background serum IgG (count tracks level)
    const bgX = [262, 318, 372, 560, 612, 664, 716, 768], bg = bgX.map((x, i) => { const g = ab(svg, "c-igg"); tr(g, x, i % 2 ? 62 : 36, i % 2 ? 18 : -14); return g; });
    // paths
    const pRec = S("path", { d: "M208,200 C290,150 400,190 470,165 L470,100", class: "route" }, svg);
    const pLys = S("path", { d: "M196,263 C226,318 258,336 286,336", class: "route" }, svg);
    // compartments
    const E = { x: 170, y: 225 }, L = { x: 330, y: 336 }, R = { x: 470, y: 165 };
    const lyso = S("circle", { cx: L.x, cy: L.y, r: 42, class: "lyso" }, svg);
    T(svg, L.x, 396, "Lysosome", "lab", "middle");
    const recLab = T(svg, 508, 170, "Recycling endosome");
    const endo = S("circle", { r: 46, class: "endo" }, svg);
    const acid = S("circle", { r: 46, class: "acid" }, svg);
    const endoLab = T(svg, E.x, 292, "Endosome pH < 7", "lab", "middle");
    const carR = S("circle", { r: 34, class: "endo" }, svg), carL = S("circle", { r: 24, class: "endo acidline" }, svg);
    // gauge
    T(svg, 712, 122, "Serum IgG", "lab ink", "middle");
    S("rect", { x: 697, y: 132, width: 30, height: 200, rx: 6, class: "gauge" }, svg);
    const gFill = S("rect", { x: 697, width: 30, rx: 6, class: "gaugefill" }, svg);
    const gTxt = T(svg, 712, 352, "", "lab", "middle"), gTxt2 = T(svg, 712, 370, "", "lab small", "middle"), rTxt = T(svg, 712, 396, "", "lab small", "middle");
    // items
    const angles = [-100, -60, -20];
    const rim = angles.map(a => { const r = a * Math.PI / 180; return { x: E.x + 46 * Math.cos(r), y: E.y + 46 * Math.sin(r), rot: a - 90, ix: -Math.cos(r), iy: -Math.sin(r) }; });
    const fc = rim.map(() => S("path", { d: "M-5,0 L-5,-9 M5,0 L5,-9 M-5,0 L5,0", class: "fcrn" }, svg));
    const igg = [0, 1, 2].map(() => ab(svg, "c-igg"));
    const prot = [0, 1, 2].map(() => S("circle", { r: 5.5, class: "prot" }, svg));
    const frags = [];
    for (let k = 0; k < 18; k++) frags.push(S("circle", { r: 2, class: "frag" }, svg));
    const startI = [{ x: 108, y: 44 }, { x: 150, y: 64 }, { x: 196, y: 40 }], startP = [{ x: 128, y: 30 }, { x: 176, y: 58 }, { x: 88, y: 66 }];
    const inI = [{ x: -22, y: -4 }, { x: 4, y: 16 }, { x: 20, y: -12 }], inP = [{ x: -10, y: 20 }, { x: 22, y: 12 }, { x: -18, y: -20 }];
    const CYC = 11, B = [0, 2.3, 3.6, 6.0, 11];
    const CAP = {
      normal: [
        ["Uptake", "Endothelial cells and phagocytes constantly take up plasma by endocytosis: IgG and other proteins alike."],
        ["Acidify & bind", "The endosome acidifies (pH < 7). At this pH, FcRn grips the Fc region of IgG."],
        ["Sort", "IgG–FcRn complexes go to the recycling endosome. Unbound proteins go to the lysosome."],
        ["Release / degrade", "At the surface (pH > 7), FcRn lets go and intact IgG returns to the blood: the reason IgG's half-life is about 21 days."]],
      absent: [
        ["Uptake", "Uptake is unchanged: IgG and other plasma proteins enter the endosome together."],
        ["Acidify & bind", "The endosome still acidifies, but with no FcRn there is nothing to hold IgG."],
        ["Sort", "With nothing bound, everything, now including IgG, is sent to the lysosome."],
        ["Release / degrade", "IgG is degraded with the other proteins, so serum IgG falls with every round."]]
    };
    function render(time) {
      const cyc = Math.min(2, Math.floor(time / CYC)), t = time - cyc * CYC;
      const N = mode === "normal";
      // three rounds; with FcRn absent serum IgG falls by ~38% in each degrade phase
      const lastLevel = N ? 100 : Math.max(12, 100 * Math.pow(.62, cyc));
      const level = N ? 100 : lerp(lastLevel, Math.max(12, lastLevel * .62), ease(seg(t, 6.2, 7.8)));
      rTxt.textContent = "Round " + (cyc + 1) + " of 3";
      // membrane pit
      const d = 42 * ease(seg(t, .2, 1.1)) * (1 - ease(seg(t, 1.3, 1.7)));
      membrane.setAttribute("d", `M0,92 L108,92 C122,92 124,${92 + d} 150,${92 + d} C176,${92 + d} 178,92 192,92 L800,92`);
      // vesicle → endosome
      const fV = ease(seg(t, 1.2, 2.3)), vis = seg(t, .6, 1.0) * (1 - seg(t, 3.8, 4.4));
      const V = { x: lerp(150, E.x, fV), y: lerp(92 + d * .55, E.y, fV) }, vr = lerp(22, 46, fV);
      [endo, acid].forEach(c => { c.setAttribute("cx", V.x); c.setAttribute("cy", V.y); c.setAttribute("r", vr); });
      op(endo, vis); op(acid, vis * ease(seg(t, 2.3, 3.2)) * .55); op(endoLab, vis * seg(t, 2.3, 2.8));
      // routes
      draw(pRec, N ? seg(t, 3.6, 5.4) : 0); op(pRec, N ? (1 - seg(t, 8.5, 9.5)) : 0);
      draw(pLys, seg(t, 3.6, 5.0)); op(pLys, 1 - seg(t, 8.5, 9.5));
      // carriers
      const fR = N ? (t < 5.4 ? .78 * ease(seg(t, 3.6, 5.4)) : .78 + .22 * ease(seg(t, 6.0, 6.8))) : 0;
      const pr = at(pRec, fR); carR.setAttribute("cx", pr.x); carR.setAttribute("cy", pr.y);
      op(carR, N ? seg(t, 3.6, 3.9) * (1 - seg(t, 6.8, 7.3)) : 0); op(recLab, N ? seg(t, 5.0, 5.4) * (1 - seg(t, 6.6, 7.0)) : 0);
      const fL = ease(seg(t, 3.6, 5.4)), pl = at(pLys, fL);
      carL.setAttribute("cx", pl.x); carL.setAttribute("cy", pl.y); op(carL, seg(t, 3.6, 3.9) * (1 - seg(t, 5.2, 5.6)));
      // FcRn
      fc.forEach((g, i) => {
        if (!N) { op(g, 0); return; }
        let x = rim[i].x, y = rim[i].y;
        if (t >= 3.6) { const off = { x: rim[i].x - 208, y: rim[i].y - 200 }; const sh = lerp(1, .5, seg(t, 3.6, 4.2)); x = pr.x + off.x * sh; y = pr.y + off.y * sh; }
        tr(g, x, y, rim[i].rot); op(g, seg(t, 1.6, 2.3) * (1 - seg(t, 7.6, 8.4)));
      });
      // IgG
      igg.forEach((g, i) => {
        let x, y, r = 0, o = 1;
        const inside = { x: V.x + inI[i].x * (vr / 46), y: V.y + inI[i].y * (vr / 46) };
        if (t < 1.2) { const f = ease(seg(t, 0, 1.0)); x = lerp(startI[i].x, 150 + inI[i].x * .5, f); y = lerp(startI[i].y, 92 + d * .55 + inI[i].y * .4, f); }
        else if (t < 2.3 || !N && t < 3.6) { x = inside.x; y = inside.y; }
        else if (N && t < 3.6) { const f = ease(seg(t, 2.4, 3.3)); const bx = rim[i].x + rim[i].ix * 15, by = rim[i].y + rim[i].iy * 15; x = lerp(inside.x, bx, f); y = lerp(inside.y, by, f); r = lerp(0, rim[i].rot + 180, f); }
        else if (N) {
          const bx = rim[i].x + rim[i].ix * 15, by = rim[i].y + rim[i].iy * 15, off = { x: bx - 208, y: by - 200 }, sh = lerp(1, .5, seg(t, 3.6, 4.2));
          x = pr.x + off.x * sh; y = pr.y + off.y * sh; r = rim[i].rot + 180;
          const fu = ease(seg(t, 6.8, 8.0)); // release into blood
          if (fu > 0) { x = lerp(x, 440 + i * 34, fu); y = lerp(y, 48 + (i % 2) * 16, fu); r = lerp(r, 0, fu); }
          o = 1 - seg(t, 9.5, 10.4);
        } else { // absent: to lysosome and degraded
          const off = inI[i], f = seg(t, 3.6, 5.4), into = { x: L.x + off.x * .7, y: L.y + off.y * .7 };
          const p = t < 5.4 ? { x: pl.x + off.x * .45, y: pl.y + off.y * .45 } : into;
          x = p.x; y = p.y; o = 1 - seg(t, 6.2, 7.0); void f;
        }
        tr(g, x, y, r); op(g, o * seg(t, 0, .2));
      });
      // other proteins: always to lysosome
      prot.forEach((c, i) => {
        let x, y;
        const inside = { x: V.x + inP[i].x * (vr / 46), y: V.y + inP[i].y * (vr / 46) };
        if (t < 1.2) { const f = ease(seg(t, 0, 1.0)); x = lerp(startP[i].x, 150 + inP[i].x * .5, f); y = lerp(startP[i].y, 92 + d * .55 + inP[i].y * .4, f); }
        else if (t < 3.6) { x = inside.x; y = inside.y; }
        else if (t < 5.4) { x = pl.x + inP[i].x * .45; y = pl.y + inP[i].y * .45; }
        else { x = L.x + inP[i].x * .7; y = L.y + inP[i].y * .7; }
        c.setAttribute("cx", x); c.setAttribute("cy", y); op(c, seg(t, 0, .2) * (1 - seg(t, 6.2, 7.0)));
      });
      // fragments in lysosome
      const srcs = inP.concat(N ? [] : inI);
      frags.forEach((c, k) => {
        const s = srcs[Math.floor(k / 3)];
        if (!s) { op(c, 0); return; }
        const a = (k % 3) * 2.1 + Math.floor(k / 3), f = seg(t, 6.2, 7.6);
        c.setAttribute("cx", L.x + s.x * .7 + Math.cos(a) * 12 * f); c.setAttribute("cy", L.y + s.y * .7 + Math.sin(a) * 12 * f);
        op(c, seg(t, 6.2, 6.6) * (1 - seg(t, 8.6, 9.6)));
      });
      // gauge + background IgG
      const h = 2 * level; gFill.setAttribute("y", 132 + 200 - h); gFill.setAttribute("height", h);
      gFill.classList.toggle("low", level < 60);
      gTxt.textContent = Math.round(level) + "%";
      gTxt2.textContent = N ? "t½ ≈ 21 days" : "falling";
      const nVis = Math.round(level / 100 * bg.length);
      bg.forEach((g, i) => op(g, i < nVis ? .55 : .06));
      const st = stageAt(B, t); ui.setStep(st); ui.setCap(...CAP[mode][st]);
    }
    return { root, tp, render };
  }

  /* =====================================================================
     2. AIRE and negative selection
     ===================================================================== */
  function aire(root) {
    const DUR = 26;
    const ui = shell(root, {
      dur: DUR, loop: true,
      extra: `<div class="anim-count"><span>Deleted in thymus: <b class="cDel">0</b></span><span>Escaped self-reactive: <b class="cEsc">0</b></span></div>`,
      legend: `<span><svg width="18" height="18" viewBox="-9 -9 18 18"><circle r="7" class="thy self"/><path d="M-3,6 L-3,9 M3,6 L3,9" class="tcr-self"/></svg> T cell that recognizes a tissue-restricted antigen (TRA)</span>
               <span><svg width="18" height="18" viewBox="-9 -9 18 18"><circle r="7" class="thy"/><path d="M-3,6 L-3,9 M3,6 L3,9" class="tcr-other"/></svg> T cell that doesn't</span>
               <span><svg width="14" height="14" viewBox="-7 -10 14 12"><path d="M-5,0 L5,0 L0,-9 Z" class="tra"/></svg> TRA</span>`
    });
    const tp = ui.tp;
    const cDel = ui.card.querySelector(".cDel"), cEsc = ui.card.querySelector(".cEsc");
    let mode = "normal";
    switchCtl(ui.ctrls, "AIRE", [["normal", "AIRE normal"], ["def", "AIRE-deficient"]], v => { mode = v; tp.reset(); });
    const svg = ui.svg;
    S("rect", { x: 8, y: 8, width: 494, height: 404, rx: 14, class: "zone" }, svg);
    S("rect", { x: 512, y: 8, width: 280, height: 404, rx: 14, class: "zone" }, svg);
    T(svg, 24, 32, "Thymic medulla", "lab ink"); T(svg, 528, 32, "Periphery", "lab ink");
    const lane = S("path", { d: "M-10,150 C80,150 140,190 240,190 C340,190 400,150 500,150", class: "lane" }, svg);
    const toCirc = S("path", { d: "M500,150 C580,150 640,88 800,80", class: "lane" }, svg);
    const toTis = S("path", { d: "M500,150 C580,150 640,210 668,282", class: "lane tolane" }, svg);
    T(svg, 780, 104, "to circulation", "lab small", "end");
    S("ellipse", { cx: 240, cy: 285, rx: 85, ry: 60, class: "mtec" }, svg);
    S("ellipse", { cx: 240, cy: 300, rx: 32, ry: 21, class: "nuc" }, svg);
    T(svg, 240, 305, "AIRE", "lab ink small", "middle");
    const xMark = S("path", { d: "M220,288 L260,312 M260,288 L220,312", class: "xmark" }, svg);
    T(svg, 240, 370, "Medullary thymic epithelial cell", "lab", "middle");
    const aireArrow = S("path", { d: "M268,292 C300,282 306,258 290,240", class: "route" }, svg);
    const cupX = [195, 240, 285], cupY = cupX.map(x => 285 - 60 * Math.sqrt(1 - Math.pow((x - 240) / 85, 2)));
    const tras = cupX.map((x, i) => { S("path", { d: `M${x - 9},${cupY[i]} L${x - 9},${cupY[i] - 12} M${x + 9},${cupY[i]} L${x + 9},${cupY[i] - 12} M${x - 9},${cupY[i]} L${x + 9},${cupY[i]}`, class: "mhc" }, svg); const g = S("g", {}, svg); S("path", { d: "M-6,0 L6,0 L0,-11 Z", class: "tra" }, g); return { g, x, y: cupY[i] - 2 }; });
    const mhcLab = T(svg, 300, 236, "MHC + TRA", "lab small");
    S("rect", { x: 556, y: 236, width: 224, height: 168, rx: 10, class: "tissuebox" }, svg);
    T(svg, 568, 256, "Tissue: antigen made here", "lab small");
    const tcx = [592, 644, 696, 748];
    const tis = tcx.map(x => {
      const g = S("g", {}, svg);
      S("rect", { x: x - 22, y: 326, width: 44, height: 56, rx: 8, class: "tcell-ok" }, g);
      const bad = S("rect", { x: x - 22, y: 326, width: 44, height: 56, rx: 8, class: "tcell-bad" }, g);
      const crack = S("path", { d: `M${x - 12},338 L${x - 2},352 L${x - 10},360 L${x + 8},374`, class: "crack" }, g);
      S("path", { d: `M${x - 6},326 L${x + 6},326 L${x},315 Z`, class: "tra" }, g);
      return { x, bad, crack };
    });
    const injury = T(svg, 668, 398, "Autoimmune injury", "lab badtxt", "middle");
    // a fixed schedule of thymocytes, so any moment can be drawn directly (scrubbable)
    const layer = S("g", {}, svg);
    const pattern = [0, 1, 0, 0, 1, 0, 1, 0], GAP = 1.25, SPEED = 95;
    const cells = [];
    for (let k = 0; k * GAP < DUR; k++) {
      const self = !!pattern[k % pattern.length];
      const g = S("g", {}, layer);
      const body = S("circle", { r: 14, class: self ? "thy self" : "thy" }, g);
      [-40, 0, 40].forEach(a => { const r = (90 + a) * Math.PI / 180; S("path", { d: `M${(14 * Math.cos(r)).toFixed(1)},${(14 * Math.sin(r)).toFixed(1)} L${(20 * Math.cos(r)).toFixed(1)},${(20 * Math.sin(r)).toFixed(1)}`, class: self ? "tcr-self" : "tcr-other" }, g); });
      const blebs = [0, 1, 2, 3, 4, 5].map(() => S("circle", { r: 4, class: "bleb" }, layer));
      cells.push({ k, self, g, body, blebs, s0: k * GAP + .1 });
    }
    let escIdx = 0; cells.forEach(c => { if (c.self) c.e = escIdx++; });
    const bySelf = cells.filter(c => c.self);
    let geo = null;
    function geometry() {
      const tLane = len(lane) / SPEED, tCirc = len(toCirc) / (SPEED * 1.3);
      let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (at(lane, m).x < 240) lo = m; else hi = m; }
      return { tLane, tCirc, tDock: lo * tLane };
    }
    const INTRO = {
      normal: ["AIRE on", "AIRE makes mTECs express tissue-restricted antigens (TRAs) on MHC, so developing T cells are tested against self antigens from other organs."],
      def: ["AIRE off", "With no functional AIRE, mTECs stop displaying tissue-restricted antigens, so there is nothing in the thymus to test against."]
    };
    const MSG = {
      neg: ["Negative selection", "This T cell bound a TRA on mTEC MHC too strongly, so it dies by apoptosis before it can leave the thymus."],
      pass: ["Passes", "This T cell doesn't bind self antigen strongly, so it matures and leaves for the circulation."],
      untested: ["Not tested", "This T cell recognizes a TRA, but without AIRE the mTEC isn't showing that antigen, so the cell is never deleted."],
      attack: ["Autoimmunity", "The escaped T cell finds its antigen in the tissue, where it is still made, and injures the organ. This is how APECED arises."]
    };
    function render(t) {
      if (!geo) geo = geometry();
      const { tLane, tCirc, tDock } = geo, N = mode === "normal", TIS = 1.8;
      const show = N ? ease(seg(t, .2, .9)) : 1 - ease(seg(t, 0, .6));
      tras.forEach(o => tr(o.g, o.x, o.y, 0, show));
      op(xMark, N ? 0 : seg(t, 0, .5)); mhcLab.textContent = N ? "MHC + TRA" : "MHC, no TRA";
      draw(aireArrow, N ? seg(t % 3, 0, 1.2) : 0); op(aireArrow, N ? 1 - seg(t % 3, 2.2, 3) : 0);
      const arrive = c => c.s0 + tLane + TIS;
      let nDel = 0, nEsc = 0;
      const events = [];
      cells.forEach(c => {
        const age = t - c.s0;
        let vis = age >= 0, x = 0, y = 0, sc = 1, o = 1, dying = false, bf = -1;
        if (!c.self) {
          if (age < tLane) { const p = at(lane, age / tLane); x = p.x; y = p.y; }
          else if (age < tLane + tCirc) { const f = (age - tLane) / tCirc, p = at(toCirc, f); x = p.x; y = p.y; o = 1 - seg(f, .8, 1); }
          else vis = false;
          if (N) events.push([c.s0 + tLane, 1, "pass"]);
        } else if (N) {
          events.push([c.s0 + tDock + .3, 2, "neg"]);
          if (age >= tDock + .9) nDel++;
          if (age < tDock) { const p = at(lane, age / tLane); x = p.x; y = p.y; }
          else if (age < tDock + .9) { x = 240; y = lerp(190, 202, ease(seg(age - tDock, 0, .5))); }
          else if (age < tDock + 2.3) { const ct = age - tDock - .9, f = seg(ct, 0, 1.1); x = 240; y = 202; sc = 1 - .6 * f; o = 1 - seg(ct, .4, 1.1); dying = true; bf = ct; }
          else vis = false;
        } else {
          events.push([c.s0 + tDock, 2, "untested"], [arrive(c), 2, "attack"]);
          if (age >= tLane) nEsc++;
          const tc = tis[c.e % 4], next = bySelf[c.e + 4], tNext = next ? arrive(next) : Infinity;
          if (age < tLane) { const p = at(lane, age / tLane); x = p.x; y = p.y; }
          else if (age < tLane + TIS) { const p = cubic({ x: 500, y: 150 }, { x: 580, y: 150 }, { x: tc.x, y: 220 }, { x: tc.x, y: 296 }, ease((age - tLane) / TIS)); x = p.x; y = p.y; }
          else if (t < tNext + .8) { x = tc.x; y = 296 + Math.sin(age * 6) * 1.5; o = 1 - seg(t, tNext, tNext + .8); }
          else vis = false;
        }
        c.g.style.display = vis ? "" : "none";
        if (vis) { tr(c.g, x, y, 0, sc); op(c.g, o); }
        c.body.classList.toggle("dying", dying);
        c.blebs.forEach((b, i) => {
          if (bf < 0) { op(b, 0); return; }
          const a = i * Math.PI / 3, f = ease(seg(bf, 0, 1.1));
          b.setAttribute("cx", 240 + Math.cos(a) * 26 * f); b.setAttribute("cy", 202 + Math.sin(a) * 26 * f);
          op(b, seg(bf, .1, .3) * (1 - seg(bf, .8, 1.3)));
        });
      });
      // tissue damage: each arrival adds 0.3, then 0.08/s while that T cell stays attached
      let maxD = 0;
      tis.forEach((tc, j) => {
        let d = 0;
        if (!N) bySelf.forEach(c => {
          if (c.e % 4 !== j) return;
          const ta = arrive(c); if (t < ta) return;
          const next = bySelf[c.e + 4], tEnd = Math.min(t, next ? arrive(next) : Infinity);
          d += .3 + .08 * Math.max(0, tEnd - ta);
        });
        d = Math.min(1, d); op(tc.bad, d); draw(tc.crack, seg(d, .3, 1)); maxD = Math.max(maxD, d);
      });
      op(injury, seg(maxD, .45, .7));
      toTis.classList.toggle("flow", !N && nEsc > 0);
      cDel.textContent = nDel; cEsc.textContent = nEsc;
      // caption: newest important event in the last 3.2 s, else newest minor one, else the intro
      const recent = events.filter(e => e[0] <= t && t - e[0] < 3.2);
      const pick = p => recent.filter(e => e[1] === p).sort((a, b) => b[0] - a[0])[0];
      const ev = pick(2) || pick(1);
      ui.setCap(...(ev ? MSG[ev[2]] : INTRO[mode]));
    }
    return { root, tp, render };
  }

  /* =====================================================================
     3. Type I hypersensitivity: sensitization → cross-link → immediate → lipid → late
     ===================================================================== */
  function typeOne(root) {
    const names = ["IgE arms mast cell", "Allergen cross-links", "Degranulation", "Lipid mediators", "Late phase"];
    const ui = shell(root, {
      steps: names, clickSteps: true, dur: 17,
      legend: `<span><svg width="16" height="18" viewBox="-10 -13 20 28"><path d="M0,1 L0,13 M0,1 L-7,-8 M0,1 L7,-8" class="abs c-ige"/></svg> IgE</span>
               <span><svg width="14" height="14" viewBox="-7 -7 14 14"><circle r="5" class="granule"/></svg> histamine granule</span>
               <span><svg width="14" height="14" viewBox="-7 -7 14 14"><path d="M0,-6 L6,0 L0,6 L-6,0 Z" class="lipid"/></svg> lipid mediator</span>
               <span><svg width="14" height="14" viewBox="-7 -7 14 14"><rect x="-4.5" y="-4.5" width="9" height="9" class="il5"/></svg> IL-5</span>`
    });
    let mode = "re";
    const B = bounds([3, 3, 3.5, 3, 4.5]), END = B[B.length - 1];
    const tp = ui.tp;
    const tl = document.createElement("div");
    tl.innerHTML = `<div class="note" style="margin-bottom:4px">One stage at a time</div><div class="seg"><button data-a="back">◀ Step</button><button data-a="fwd">Step ▶</button></div>`;
    ui.ctrls.appendChild(tl);
    function playStage(i) { i = clamp(i, 0, names.length - 1); tp.t = B[i]; tp.stopAt = B[i + 1] - .001; tp.playing = true; }
    tl.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const cur = stageAt(B, tp.t);
      if (b.dataset.a === "fwd") playStage(Math.min(cur + 1, names.length - 1));
      if (b.dataset.a === "back") playStage(tp.t - B[cur] > .6 ? cur : cur - 1);
    });
    ui.onStep = playStage;
    switchCtl(ui.ctrls, "Exposure", [["re", "Re-exposure (sensitized)"], ["first", "First exposure"]], v => { mode = v; tp.reset(); });

    const svg = ui.svg;
    // vessel
    S("rect", { x: 380, y: 330, width: 412, height: 46, class: "vessel" }, svg);
    const wallTop = S("path", { d: "M380,330 L792,330", class: "wall" }, svg);
    S("path", { d: "M380,376 L792,376", class: "wall" }, svg);
    T(svg, 786, 398, "Venule", "lab", "end");
    const leakLab = T(svg, 560, 398, "Leaky wall → edema", "lab small", "middle");
    // curve panel
    S("rect", { x: 430, y: 30, width: 360, height: 222, rx: 10, class: "panel" }, svg);
    T(svg, 444, 50, "Symptoms", "lab ink small");
    S("path", { d: "M444,214 L776,214", class: "axis" }, svg);
    T(svg, 492, 232, "minutes", "lab small", "middle"); T(svg, 690, 232, "2–24 h", "lab small", "middle");
    S("path", { d: "M590,206 L590,222", class: "axis" }, svg);
    const curve = S("path", { d: "M446,213 L458,213 C472,213 478,78 494,78 C512,78 520,188 560,194 L604,197 C640,197 660,136 690,136 C720,136 738,190 772,204", class: "curve" }, svg);
    const flat = S("path", { d: "M446,213 L772,213", class: "curve" }, svg);
    const pk1 = T(svg, 500, 70, "Immediate", "lab small"), pk2 = T(svg, 696, 128, "Late phase", "lab small");
    const noRx = T(svg, 610, 160, "No allergen-specific IgE → no reaction", "lab", "middle");
    // mast cell
    const C = { x: 210, y: 236 }, R = 92;
    const mast = S("circle", { cx: C.x, cy: C.y, r: R, class: "mast" }, svg);
    T(svg, C.x, 352, "Mast cell", "lab ink", "middle");
    const rAng = [-150, -112, -78, -40];
    const rec = rAng.map(a => { const r = a * Math.PI / 180, nx = Math.cos(r), ny = Math.sin(r); const x = C.x + R * nx, y = C.y + R * ny;
      S("path", { d: `M${x},${y} L${x + nx * 11},${y + ny * 11}`, class: "fceri" }, svg); return { x: x + nx * 11, y: y + ny * 11, nx, ny, rot: a + 90 }; });
    T(svg, 46, 90, "FcεRI", "lab small");
    S("path", { d: "M78,94 L118,166", class: "leader" }, svg);
    const ige = rec.map(() => ab(svg, "c-ige"));
    const xlink = S("path", { class: "xlink" }, svg);
    const allergen = S("g", {}, svg);
    S("path", { d: "M-14,-4 C-14,-14 -2,-16 4,-12 C14,-14 18,-2 12,4 C14,14 0,16 -6,12 C-16,12 -18,4 -14,-4 Z", class: "allergen" }, allergen);
    const algLab = T(svg, 0, 0, "Allergen", "lab small", "middle");
    // granules (seeded positions)
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const gran = [];
    for (let i = 0; i < 16; i++) { const a = rnd() * Math.PI * 2, rr = 20 + rnd() * 52; gran.push({ x: C.x + Math.cos(a) * rr, y: C.y + Math.sin(a) * rr + 6, d: rnd() * .9, tx: 420 + rnd() * 340, ty: 312 + rnd() * 10, el: S("circle", { r: 5, class: "granule" }, svg) }); }
    const histLab = T(svg, 344, 288, "Histamine", "lab small", "middle");
    // lipid mediators
    const lip = [0, 1, 2, 3, 4, 5].map(i => ({ a: (-20 + i * 12) * Math.PI / 180, d: i * .3, tx: 400 + i * 34, ty: 300 + (i % 2) * 14, el: S("path", { d: "M0,-7 L7,0 L0,7 L-7,0 Z", class: "lipid" }, svg) }));
    const lipLab = T(svg, 318, 176, "PGs, leukotrienes", "lab small");
    // fluid droplets
    const drops = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: 430 + i * 46, ph: i * .37, el: S("circle", { r: 3.5, class: "drop" }, svg) }));
    // IL-5 + eosinophils
    const il5 = [0, 1, 2, 3, 4].map(i => ({ d: i * .25, el: S("rect", { x: -4.5, y: -4.5, width: 9, height: 9, class: "il5" }, svg) }));
    const eosEnd = [{ x: 322, y: 312 }, { x: 356, y: 280 }, { x: 392, y: 312 }];
    const eos = [0, 1, 2].map(i => { const g = S("g", {}, svg); S("circle", { r: 13, class: "eos" }, g); S("path", { d: "M-6,-1 C-6,-8 0,-8 0,-2 C0,-8 6,-8 6,-1 C6,5 0,5 0,1 C0,5 -6,5 -6,-1 Z", class: "eosnuc" }, g); return { g, d: i * .55, exitX: 430 + i * 50, end: eosEnd[i] }; });
    const eosLab = T(svg, 600, 312, "IL-5 → eosinophils", "lab small", "middle");

    const CAP = {
      re: [
        "Earlier, Th2 and Tfh cells (IL-4) drove class switching to IgE. That IgE now sits on FcεRI on the mast cell, waiting.",
        "On re-exposure, one allergen binds two neighbouring IgE molecules. That cross-link is the trigger, not binding alone.",
        "Within minutes the mast cell releases preformed granules. Histamine dilates and opens venules, so fluid leaks into the tissue.",
        "The same signal starts arachidonic-acid metabolism, making new prostaglandins and leukotrienes that act like histamine but more potently.",
        "Hours later, mast cell cytokines such as IL-5 recruit eosinophils (with neutrophils and T cells), driving the late-phase reaction."],
      first: [
        "First exposure: no allergen-specific IgE exists yet, so the mast cell's FcεRI is empty. Making IgE takes days to weeks.",
        "The allergen arrives, but there is no IgE on the cell to bind it, so nothing gets cross-linked.",
        "No cross-link means no signal, so the granules stay inside and the venule stays intact.",
        "No new lipid mediators are made either.",
        "No cytokines, so no eosinophils are recruited. This exposure only sensitizes; the reaction comes next time."]
    };
    function render(t) {
      const RE = mode === "re";
      const st = stageAt(B, t); ui.setStep(st); ui.setCap(names[st], CAP[mode][st]);
      // IgE docking
      ige.forEach((g, i) => {
        const r = rec[i], f = ease(seg(t, .2 + i * .45, 1.4 + i * .45));
        const tx = r.x + r.nx * 13, ty = r.y + r.ny * 13;
        tr(g, lerp(tx + r.nx * 120, tx, f), lerp(ty + r.ny * 120, ty, f), r.rot); op(g, RE ? seg(t, .2 + i * .45, .6 + i * .45) : 0);
      });
      // allergen
      const tipA = { x: rec[1].x + rec[1].nx * 26, y: rec[1].y + rec[1].ny * 26 }, tipB = { x: rec[2].x + rec[2].nx * 26, y: rec[2].y + rec[2].ny * 26 };
      const mid = { x: (tipA.x + tipB.x) / 2, y: (tipA.y + tipB.y) / 2 - 10 };
      const fA = ease(seg(t, B[1], B[1] + 1.8));
      let ax, ay;
      if (RE) { ax = lerp(30, mid.x, fA); ay = lerp(26, mid.y, fA); }
      else { const f = seg(t, B[1], B[3]); ax = lerp(30, 400, f); ay = 26 + Math.sin(f * 6) * 12 + f * 20; }
      tr(allergen, ax, ay, t * 30); op(allergen, seg(t, B[1], B[1] + .3) * (RE ? 1 : 1 - seg(t, B[3] - .6, B[3])));
      algLab.setAttribute("x", ax); algLab.setAttribute("y", ay - 22); op(algLab, seg(t, B[1], B[1] + .3) * (1 - seg(t, B[2], B[2] + .5)));
      xlink.setAttribute("d", `M${tipA.x},${tipA.y} Q${mid.x},${mid.y - 8} ${tipB.x},${tipB.y}`);
      draw(xlink, RE ? seg(t, B[1] + 1.8, B[1] + 2.6) : 0);
      mast.classList.toggle("active", RE && t > B[1] + 2.4);
      // granules
      gran.forEach(g => {
        const f = RE ? ease(seg(t, B[2] + g.d, B[2] + g.d + 1.6)) : 0;
        g.el.setAttribute("cx", lerp(g.x, g.tx, f)); g.el.setAttribute("cy", lerp(g.y, g.ty, f));
        op(g.el, 1 - (RE ? seg(t, B[2] + g.d + 1.3, B[2] + g.d + 2.0) * .85 : 0));
      });
      op(histLab, RE ? seg(t, B[2] + .3, B[2] + .8) * (1 - seg(t, B[3], B[3] + .5)) : 0);
      // vessel leak
      const leak = RE ? seg(t, B[2] + 1, B[2] + 2.5) : 0;
      const gap = 9 * leak; wallTop.style.strokeDasharray = leak > 0 ? `${(24 - gap).toFixed(1)} ${gap.toFixed(1)}` : "none";
      op(leakLab, leak * (1 - seg(t, B[4], B[4] + .5)));
      drops.forEach(d => { const ph = ((t * .8 + d.ph) % 1); d.el.setAttribute("cx", d.x + Math.sin(ph * 6) * 3); d.el.setAttribute("cy", 330 - ph * 40); op(d.el, leak * (1 - ph)); });
      // lipid mediators
      lip.forEach(l => { const f = RE ? ease(seg(t, B[3] + l.d, B[3] + l.d + 1.4)) : 0; const x0 = C.x + R * Math.cos(l.a), y0 = C.y + R * Math.sin(l.a);
        tr(l.el, lerp(x0, l.tx, f), lerp(y0, l.ty, f) - Math.sin(f * Math.PI) * 30, f * 180); op(l.el, RE ? seg(t, B[3] + l.d, B[3] + l.d + .2) * (1 - seg(t, B[3] + l.d + 1.2, B[3] + l.d + 1.7)) : 0); });
      op(lipLab, RE ? seg(t, B[3] + .2, B[3] + .6) * (1 - seg(t, B[4], B[4] + .4)) : 0);
      // IL-5 and eosinophils
      il5.forEach(c => { const f = RE ? ease(seg(t, B[4] + c.d, B[4] + c.d + 1.4)) : 0; tr(c.el, lerp(C.x + 70, 430 + c.d * 200, f), lerp(C.y + 50, 322, f), f * 90);
        op(c.el, RE ? seg(t, B[4] + c.d, B[4] + c.d + .2) * (1 - seg(t, B[4] + c.d + 1.2, B[4] + c.d + 1.6)) : 0); });
      eos.forEach(e => {
        const t0 = B[4] + 1.0 + e.d, f1 = ease(seg(t, t0, t0 + 1.2)), f2 = ease(seg(t, t0 + 1.2, t0 + 2.4));
        const x = lerp(360, e.exitX, f1), y = lerp(353, 353, f1);
        tr(e.g, lerp(x, e.end.x, f2), lerp(y, e.end.y, f2)); op(e.g, RE ? seg(t, t0, t0 + .3) : 0);
      });
      op(eosLab, RE ? seg(t, B[4] + .3, B[4] + .8) : 0);
      // curve
      let cf = 0;
      if (t >= B[2]) cf = .38 * seg(t, B[2], B[3]);
      if (t >= B[3]) cf = .38 + .17 * seg(t, B[3], B[4]);
      if (t >= B[4]) cf = .55 + .45 * seg(t, B[4] + .6, END);
      draw(curve, RE ? cf : 0); draw(flat, RE ? 0 : seg(t, B[2], END));
      op(curve, RE ? 1 : 0); op(flat, RE ? 0 : 1);
      op(pk1, RE ? seg(cf, .2, .3) : 0); op(pk2, RE ? seg(cf, .78, .88) : 0); op(noRx, RE ? 0 : seg(t, B[2] + .5, B[2] + 1));
    }
    return { root, tp, render };
  }

  /* =====================================================================
     4. CD40L and class switching
     ===================================================================== */
  function cd40(root) {
    const names = ["Presentation", "CD40L–CD40", "Cytokines", "Class switch", "Serum Ig"];
    const ui = shell(root, {
      steps: names, clickSteps: true, dur: 14.5, loop: true,
      legend: `<span><i class="swatch" style="background:var(--b)"></i> IgM</span><span><i class="swatch" style="background:var(--t)"></i> IgG</span><span><i class="swatch" style="background:var(--a)"></i> IgA</span><span><i class="swatch" style="background:var(--h)"></i> IgE</span><span><i class="swatch" style="background:var(--warn)"></i> V region (antigen specificity)</span>`
    });
    let mode = "normal";
    const tp = ui.tp;
    switchCtl(ui.ctrls, "CD40L", [["normal", "Normal"], ["def", "CD40L-deficient"]], v => { mode = v; tp.reset(); });
    const B = bounds([2.6, 2.6, 2.4, 3.4, 3.5]), END = B[B.length - 1];
    ui.onStep = i => { tp.t = B[i] + .01; };
    const svg = ui.svg;
    const BC = { x: 190, y: 210 }, RB = 72, RT = 60, TX = 360;
    // B cell
    S("circle", { cx: BC.x, cy: BC.y, r: RB, class: "bcell" }, svg);
    const bnuc = S("circle", { cx: BC.x, cy: BC.y, r: 30, class: "nuc" }, svg);
    T(svg, BC.x - 40, 130, "B cell", "lab ink", "middle");
    // T cell
    const tcell = S("g", {}, svg);
    S("circle", { r: RT, class: "thcell" }, tcell);
    T(tcell, 0, 82, "Helper T cell (Tfh)", "lab ink", "middle");
    // molecules on B (fixed): MHC II at y 210, CD40 at y 168, cytokine receptor at y 254
    const bx = BC.x + RB;
    S("path", { d: `M${bx - 4},204 L${bx + 10},204 M${bx - 4},216 L${bx + 10},216 M${bx + 10},204 L${bx + 10},200 M${bx + 10},216 L${bx + 10},220`, class: "mhc" }, svg);
    S("path", { d: `M${bx - 8},166 L${bx + 12},166`, class: "cd40" }, svg);
    S("path", { d: `M${bx - 6},258 L${bx + 8},258 M${bx + 8},252 L${bx + 8},264`, class: "ckr" }, svg);
    T(svg, bx + 2, 154, "CD40", "lab small", "middle");
    T(svg, bx - 2, 304, "Cytokine receptor", "lab small", "end");
    // on T (move with tcell): TCR at y 0, CD40L at y -42
    S("path", { d: `M${-RT},-6 L${-RT - 12},-6 M${-RT},6 L${-RT - 12},6`, class: "tcr-other" }, tcell);
    const cd40l = S("path", { d: `M${-RT + 2},-44 L${-RT - 20},-44`, class: "cd40l" }, tcell);
    const lX = S("path", { d: `M${-RT - 18},-52 L${-RT - 4},-36 M${-RT - 4},-52 L${-RT - 18},-36`, class: "xmark" }, tcell);
    const lLab = T(tcell, 6, -RT - 12, "CD40L", "lab small", "middle");
    const sig = S("path", { d: `M${bx - 8},166 C${bx - 30},170 ${BC.x + 40},188 ${BC.x + 26},200`, class: "route sig" }, svg);
    // surface BCR (3) that switch: stem = constant region, tips = V region
    const bcr = [150, 180, 210].map(a => { const r = a * Math.PI / 180; const g = ab(svg, "c-igm", "c-v"); const x = BC.x + (RB + 13) * Math.cos(r), y = BC.y + (RB + 13) * Math.sin(r); tr(g, x, y, a + 90); return g; });
    const swLab = T(svg, BC.x, 104, "", "lab small", "middle");
    // cytokines
    const cks = [0, 1, 2, 3, 4, 5].map(i => ({ d: i * .22, el: S("circle", { r: 4.5, class: "ck" }, svg) }));
    const ckLab = T(svg, 330, 316, "IL-21, IL-4, TGF-β", "lab small", "middle");
    // secreted antibodies
    const N_SEC = 7, secN = [], secD = [];
    const normCls = ["c-igg", "c-igg", "c-iga", "c-igg", "c-ige", "c-igg", "c-iga"];
    for (let i = 0; i < N_SEC; i++) { secN.push(ab(svg, normCls[i], "c-v")); secD.push(pentamer(svg, "c-igm")); }
    // serum bars
    S("rect", { x: 560, y: 40, width: 228, height: 300, rx: 10, class: "panel" }, svg);
    T(svg, 674, 62, "Serum antibody", "lab ink small", "middle");
    S("path", { d: "M576,300 L774,300", class: "axis" }, svg);
    const iso = [["IgM", "c-igm"], ["IgG", "c-igg"], ["IgA", "c-iga"], ["IgE", "c-ige"]];
    const bars = iso.map(([n, c], i) => { const x = 590 + i * 46; T(svg, x + 15, 320, n, "lab small", "middle"); return S("rect", { x, width: 30, rx: 4, class: "bar " + c }, svg); });
    const H = { normal: [.35, .92, .55, .14], def: [.95, .06, .05, .03] };
    const badge = T(svg, 674, 92, "", "lab small", "middle");
    const CAP = {
      normal: [
        "The B cell takes up its antigen and presents peptide on MHC II to a helper T cell specific for the same antigen.",
        "The activated helper T cell expresses CD40L, which engages CD40 on the B cell. This is the key contact-dependent signal.",
        "Helper T cell cytokines then choose the isotype: IL-21 for IgG, IL-4/IL-13 for IgE, TGF-β for IgA.",
        "Class switch recombination changes only the heavy-chain constant region. The V region, and so the specificity, stays the same.",
        "Result: IgG, IgA and IgE are made alongside IgM."],
      def: [
        "Presentation is normal: the B cell presents peptide on MHC II and the helper T cell recognizes it.",
        "With no CD40L, the T cell sees the B cell but the CD40 signal never arrives.",
        "Cytokines are still released, but without CD40 signaling the B cell can't act on them to switch.",
        "No class switch recombination, so the B cell can only keep secreting IgM.",
        "Result: low IgG, IgA and IgE with normal or high IgM, the hyper-IgM picture from the review case."]
    };
    const lerpColor = (a, b, f) => `color-mix(in srgb, var(${b}) ${Math.round(f * 100)}%, var(${a}))`;
    function render(t) {
      const N = mode === "normal";
      const st = stageAt(B, t); ui.setStep(st); ui.setCap(names[st], CAP[mode][st]);
      // T cell approaches
      const fT = ease(seg(t, .2, 2.0));
      tr(tcell, lerp(470, TX, fT), BC.y); op(tcell, seg(t, 0, .4));
      // CD40L
      const fL = ease(seg(t, B[1], B[1] + 1));
      cd40l.setAttribute("d", `M${-RT + 2},-44 L${(-RT + 2 - 22 * fL).toFixed(1)},-44`);
      op(cd40l, N ? 1 : 0); op(lX, N ? 0 : seg(t, B[1], B[1] + .5)); op(lLab, seg(t, B[1], B[1] + .4));
      draw(sig, N ? seg(t, B[1] + 1, B[1] + 2) : 0); op(sig, N ? 1 : 0);
      bnuc.classList.toggle("lit", N && t > B[1] + 1.8);
      // cytokines from T cell to receptor
      cks.forEach(c => { const t0 = B[2] + c.d, f = ease(seg(t, t0, t0 + 1.2)); const p = cubic({ x: 330, y: 252 }, { x: 315, y: 300 }, { x: bx + 40, y: 290 }, { x: bx + 12, y: 258 }, f);
        c.el.setAttribute("cx", p.x); c.el.setAttribute("cy", p.y); op(c.el, seg(t, t0, t0 + .2) * (1 - seg(t, t0 + 1.0, t0 + 1.4)) * (t < B[3] + .5 ? 1 : 0)); });
      op(ckLab, seg(t, B[2], B[2] + .4) * (1 - seg(t, B[3], B[3] + .4)));
      // switch: stems morph IgM → IgG (V tips unchanged)
      const fS = N ? ease(seg(t, B[3], B[3] + 1.2)) : 0;
      bcr.forEach(g => { g.firstChild.style.stroke = g.children[1].style.stroke = lerpColor("--b", "--t", fS); });
      swLab.textContent = N ? (fS > .5 ? "IgM → IgG: same V region" : "") : (t > B[3] ? "Still IgM: no switch" : "");
      op(swLab, N ? seg(fS, .5, .8) : seg(t, B[3], B[3] + .4));
      // secretion
      const s0 = B[3] + .8, PER = 2.4;
      for (let i = 0; i < N_SEC; i++) {
        const t0 = s0 + i * PER / N_SEC, f = t < t0 ? 0 : ((t - t0) / PER) % 1;
        const a = (148 + i * 11) * Math.PI / 180, x = BC.x + Math.cos(a) * lerp(RB + 20, RB + 120, f), y = BC.y + Math.sin(a) * lerp(RB + 20, RB + 100, f);
        const o = (t < t0 ? 0 : 1) * seg(f, 0, .1) * (1 - seg(f, .75, 1)) * (1 - seg(t, END - .4, END));
        tr(secN[i], x, y, f * 140); op(secN[i], N ? o : 0);
        tr(secD[i], x, y, f * 90, 1.1); op(secD[i], N ? 0 : o);
      }
      // bars
      const gB = ease(seg(t, B[3] + .6, END - .6)), fall = 1;
      bars.forEach((b, i) => { const h = 210 * H[mode][i] * gB * fall; b.setAttribute("y", 300 - h); b.setAttribute("height", Math.max(0, h)); });
      badge.textContent = N ? "Normal switching" : "Hyper-IgM pattern"; op(badge, seg(t, B[4], B[4] + .5));
      badge.classList.toggle("badtxt", !N);
    }
    return { root, tp, render };
  }

  /* =====================================================================
     5. Germinal center selection: dark zone → AID → light zone → FDC → Tfh → fate
     ===================================================================== */
  function gc(root) {
    const names = ["Proliferate", "AID mutates", "To light zone", "Compete on FDC", "Tfh help", "Survive or die"];
    const ui = shell(root, {
      steps: names, clickSteps: true, dur: 18.5, loop: true,
      legend: `<span><i class="swatch" style="background:var(--b)"></i> IgM constant region</span><span><i class="swatch" style="background:var(--t)"></i> IgG constant region</span>
               <span><i class="swatch" style="background:var(--warn)"></i> V region, unmutated</span><span><i class="swatch" style="background:var(--ok)"></i> higher affinity</span><span><i class="swatch" style="background:var(--bad)"></i> lower affinity</span>
               <span><svg width="18" height="16" viewBox="-9 -9 18 16"><circle r="5" class="ag"/><path d="M0,4 L0,7" class="abs c-igg"/></svg> immune complex</span>
               <span><svg width="22" height="10" viewBox="-11 -5 22 10"><circle cx="-6" r="2.5" class="pip on"/><circle r="2.5" class="pip on"/><circle cx="6" r="2.5" class="pip"/></svg> affinity pips</span>`
    });
    let mode = "normal";
    const tp = ui.tp;
    switchCtl(ui.ctrls, "AID", [["normal", "Normal"], ["def", "AID-deficient"]], v => { mode = v; tp.reset(); });
    const B = bounds([3, 3, 2, 3.5, 3, 4]), END = B[B.length - 1];
    ui.onStep = i => { tp.t = B[i] + .01; };
    const svg = ui.svg;
    // zones and side panel
    S("rect", { x: 8, y: 8, width: 242, height: 404, rx: 14, class: "zone dz" }, svg);
    S("rect", { x: 258, y: 8, width: 322, height: 404, rx: 14, class: "zone" }, svg);
    S("rect", { x: 588, y: 8, width: 204, height: 404, rx: 14, class: "zone" }, svg);
    T(svg, 22, 30, "Dark zone", "lab ink"); T(svg, 272, 30, "Light zone", "lab ink");
    const aidLab = T(svg, 129, 400, "", "lab small", "middle");
    const icLab = T(svg, 272, 48, "FDC holds immune complexes", "lab small");
    const helpLab = T(svg, 272, 48, "Tfh help: CD40L + IL-21", "lab small");
    // affinity gauge
    T(svg, 690, 32, "Average BCR affinity", "lab ink small", "middle");
    S("rect", { x: 604, y: 42, width: 172, height: 16, rx: 5, class: "gauge" }, svg);
    const aFill = S("rect", { x: 604, y: 42, height: 16, rx: 5, class: "gaugefill" }, svg);
    T(svg, 604, 74, "low", "lab small"); T(svg, 776, 74, "high", "lab small", "end");
    // exits
    const pcLab = T(svg, 690, 228, "Plasma cell → bone marrow", "lab small", "middle");
    const mbLab = T(svg, 690, 352, "Memory B → circulation", "lab small", "middle");
    const badge = T(svg, 690, 396, "", "lab small", "middle");
    // FDC: body + dendrites; three carry immune complexes (toward the winners' slots)
    const F = { x: 419, y: 242 };
    const fdc = S("g", {}, svg);
    const dAng = [60, 130, 235, 0, 175, 290, 100, 320];
    dAng.forEach((a, k) => { const r = a * Math.PI / 180, L = k < 3 ? 52 : 40;
      S("path", { d: `M${F.x},${F.y} Q${F.x + Math.cos(r + .35) * L * .6},${F.y + Math.sin(r + .35) * L * .6} ${F.x + Math.cos(r) * L},${F.y + Math.sin(r) * L}`, class: "fdcproc" }, fdc); });
    S("circle", { cx: F.x, cy: F.y, r: 24, class: "fdc" }, fdc);
    T(fdc, F.x, F.y + 4, "FDC", "lab ink small", "middle");
    const icHome = [60, 130, 235].map(a => { const r = a * Math.PI / 180; return { x: F.x + Math.cos(r) * 56, y: F.y + Math.sin(r) * 56 }; });
    const ics = icHome.map(() => { const g = S("g", {}, svg); S("circle", { r: 6, class: "ag" }, g); S("path", { d: "M0,5 L0,9 M0,9 L-3,13 M0,9 L3,13", class: "abs c-igg thin" }, g); return g; });
    // ring of light-zone slots (angle from FDC); cell i goes to slot i
    const slotA = [60, 95, 130, 165, 200, 235, 270, 305];
    const slot = slotA.map(a => { const r = a * Math.PI / 180; return { x: F.x + Math.cos(r) * 118, y: F.y + Math.sin(r) * 122, a, rot: ((a + 270 + 180) % 360) - 180, ix: -Math.cos(r), iy: -Math.sin(r) }; });
    // dark-zone division tree
    const G0 = [{ x: 130, y: 212 }], G1 = [{ x: 130, y: 128 }, { x: 130, y: 296 }];
    const G2 = [{ x: 82, y: 128 }, { x: 178, y: 128 }, { x: 82, y: 296 }, { x: 178, y: 296 }];
    const G3 = [{ x: 82, y: 85 }, { x: 82, y: 170 }, { x: 178, y: 85 }, { x: 178, y: 170 }, { x: 82, y: 255 }, { x: 82, y: 340 }, { x: 178, y: 255 }, { x: 178, y: 340 }];
    // fixed mutation outcomes (0 lost … 3 high); start = 1. Winners: 0, 5 (high) and 2 (medium)
    const OUT = [3, 1, 2, 0, 1, 3, 1, 2], WIN = [0, 2, 5];
    const tipCls = a => a >= 3 ? "c-hi" : a === 2 ? "c-mid" : a === 1 ? "c-lo" : "c-lost";
    // Tfh
    const TH = { x: 540, y: 74 };
    const contact = S("path", { class: "cd40l" }, svg);
    const tfh = S("g", {}, svg);
    S("circle", { r: 20, class: "thcell" }, tfh);
    T(tfh, 0, 4, "Tfh", "lab ink small", "middle");
    const il21 = [0, 1, 2].map(() => S("rect", { x: -3.5, y: -3.5, width: 7, height: 7, class: "il21" }, svg));
    // cells
    const layer = S("g", {}, svg);
    const cells = OUT.map((o, i) => {
      const g = S("g", {}, layer);
      const body = S("circle", { r: 20, class: "gcb" }, g);
      const nuc = S("circle", { r: 8, class: "nuc" }, g);
      const bcr = [-125, -55].map(a => { const r = a * Math.PI / 180; const y = ab(g, "c-igm", "c-v"); y.setAttribute("transform", `translate(${(Math.cos(r) * 29).toFixed(1)},${(Math.sin(r) * 29).toFixed(1)}) rotate(${a + 90}) scale(.8)`); return y; });
      const sparks = [-125, -55].map(a => { const r = a * Math.PI / 180; return S("path", { d: "M-5,0 L5,0 M0,-5 L0,5 M-3.5,-3.5 L3.5,3.5 M-3.5,3.5 L3.5,-3.5", class: "spark", transform: `translate(${(Math.cos(r) * 40).toFixed(1)},${(Math.sin(r) * 40).toFixed(1)})` }, g); });
      const pips = S("g", {}, layer);
      const pip = [-6, 0, 6].map(x => S("circle", { cx: x, r: 2.5, class: "pip" }, pips));
      const blebs = [0, 1, 2, 3, 4, 5].map(() => S("circle", { r: 3.5, class: "bleb" }, layer));
      return { i, o, g, body, nuc, bcr, sparks, pips, pip, blebs, win: WIN.indexOf(i) };
    });
    // plasma-cell secretion
    const secN = [0, 1, 2, 3, 4].map(() => ab(svg, "c-igg", "c-hi"));
    const secD = [0, 1, 2, 3, 4].map(() => pentamer(svg, "c-igm"));
    // fate targets: winner 0 → plasma cell; winners 5 and 2 → memory B
    const FATE = { 0: { x: 640, y: 170, pc: true }, 5: { x: 650, y: 300 }, 2: { x: 730, y: 300 } };
    // Tfh visits winners in order 5, 2, 0 (one second each)
    const VIS = [5, 2, 0].map(i => { const s = slot[i]; return { i, x: s.x + s.ix * 60, y: s.y + s.iy * 60 }; });
    const lerpColor = (a, b, f) => `color-mix(in srgb, var(${b}) ${Math.round(f * 100)}%, var(${a}))`;
    const CAP = {
      normal: [
        "Activated B cells move into the follicle with their Tfh cells and proliferate rapidly, forming the dark zone.",
        "AID drives somatic hypermutation of the Ig V genes and class switching. Some mutations raise affinity; others lower it.",
        "The mutated B cells move into the light zone, where follicular dendritic cells (FDCs) display antigen and Tfh cells wait.",
        "FDCs hold antigen as immune complexes on their Fc and complement receptors. Antigen is limited, so the highest-affinity BCRs capture it first.",
        "B cells that captured antigen present its peptide on MHC II to Tfh cells, which give them survival signals (CD40L + IL-21).",
        "Cells without antigen or Tfh help die by apoptosis. Survivors become long-lived plasma cells in bone marrow or recirculating memory B cells: affinity maturation."],
      def: [
        "Proliferation is normal: B cells don't need AID to enter the germinal center and divide.",
        "With no AID there is no somatic hypermutation and no class switch recombination. Every daughter keeps the original V region and stays IgM.",
        "The unmutated B cells still move into the light zone.",
        "They still compete for antigen on the FDC, but every BCR has the same starting affinity, so there is nothing better to select.",
        "Tfh help is intact (unlike CD40L deficiency), so the winners still get survival signals (CD40L + IL-21).",
        "Survivors make IgM of the original affinity: normal or high IgM, low IgG, IgA and IgE, and no affinity maturation."]
    };
    function render(t) {
      const N = mode === "normal";
      const st = stageAt(B, t); ui.setStep(st); ui.setCap(names[st], CAP[mode][st]);
      aidLab.textContent = N ? "AID: V-gene mutation + switching" : "No AID: no mutation, no switch";
      aidLab.classList.toggle("badtxt", !N);
      op(aidLab, seg(t, B[1], B[1] + .4) * (1 - seg(t, B[2] + .5, B[2] + 1)));
      op(icLab, seg(t, B[2], B[2] + .4) * (1 - seg(t, B[4] - .4, B[4])));
      op(fdc, seg(t, B[2] - .6, B[2] + .2) * (1 - seg(t, END - .5, END)));
      op(tfh, seg(t, B[2] - .6, B[2] + .2) * (1 - seg(t, END - .5, END)));
      // affinity value
      const aMut = N ? 13 / 8 : 1, aWin = N ? 8 / 3 : 1;
      let aff = lerp(1, aMut, seg(t, B[1] + .3, B[2] - .3));
      aff = lerp(aff, aWin, ease(seg(t, B[5] + .3, B[5] + 1.6)));
      aFill.setAttribute("width", (172 * aff / 3).toFixed(1));
      aFill.classList.toggle("low", !N && t > B[5] + 1);
      // cells
      const fT = ease(seg(t, B[2], B[3] - .2));
      cells.forEach(c => {
        const i = c.i, s = slot[i];
        const p0 = G0[0], p1 = G1[i >> 2], p2 = G2[i >> 1], p3 = G3[i];
        let x = p0.x, y = p0.y, rot = 0, sc = 1, o = 1, vis = true;
        // enter + divide
        const fin = ease(seg(t, 0, .8));
        if (t < .9) { x = lerp(-30, p0.x, fin); }
        else { const f1 = ease(seg(t, .9, 1.5)), f2 = ease(seg(t, 1.6, 2.2)), f3 = ease(seg(t, 2.3, 2.9));
          x = lerp(lerp(lerp(p0.x, p1.x, f1), p2.x, f2), p3.x, f3); y = lerp(lerp(lerp(p0.y, p1.y, f1), p2.y, f2), p3.y, f3); }
        // to the light zone (staggered)
        const fm = ease(seg(t, B[2] + i * .08, B[3] - .4 + i * .03));
        if (fm > 0) { x = lerp(x, s.x, fm); y = lerp(y, s.y, fm); rot = s.rot * fm; }
        // compete: lunge toward the FDC
        const tL = B[3] + .2 + (N ? [0, 1.4, .7, 2.1, 1.6, 0, 1.8, 1.0][i] : (c.win >= 0 ? c.win * .25 : 1.2 + (i % 4) * .3));
        const lunge = c.win >= 0 ? ease(seg(t, tL, tL + .45)) * (1 - ease(seg(t, B[4] - .6, B[4]))) : Math.sin(Math.PI * seg(t, tL, tL + .9));
        x += s.ix * 18 * lunge; y += s.iy * 18 * lunge;
        // fate
        if (c.win >= 0) {
          const ft = FATE[i], ff = ease(seg(t, B[5] + .4 + c.win * .2, B[5] + 1.8 + c.win * .2));
          x = lerp(x, ft.x, ff); y = lerp(y, ft.y, ff); rot = lerp(rot, 0, ff);
          sc = ft.pc ? lerp(1, 1.25, ff) : lerp(1, .85, ff);
          o = 1 - seg(t, END - .5, END);
          c.body.classList.toggle("plasma", !!ft.pc && ff > .5);
          c.bcr.forEach(b => op(b, ft.pc ? 1 - seg(ff, .4, .9) : 1));
        } else {
          const df = seg(t, B[5], B[5] + 1.2);
          sc = 1 - .55 * df; o = 1 - seg(t, B[5] + .4, B[5] + 1.2);
          vis = t < B[5] + 1.3;
          c.body.classList.remove("plasma"); c.bcr.forEach(b => op(b, 1));
          c.blebs.forEach((b, k) => { if (t < B[5]) { op(b, 0); return; } const a = k * Math.PI / 3, f = ease(seg(t, B[5], B[5] + 1.1));
            b.setAttribute("cx", x + Math.cos(a) * 30 * f); b.setAttribute("cy", y + Math.sin(a) * 30 * f); op(b, seg(t, B[5] + .1, B[5] + .3) * (1 - seg(t, B[5] + .8, B[5] + 1.3))); });
        }
        if (c.win >= 0) c.blebs.forEach(b => op(b, 0));
        c.body.classList.toggle("dying", c.win < 0 && t > B[5]);
        c.g.style.display = vis ? "" : "none"; c.pips.style.display = vis ? "" : "none";
        tr(c.g, x, y, rot, sc); op(c.g, o * seg(t, 0, .3));
        // mutation: spark, then tips recolour; stems IgM → IgG
        const tM = B[1] + .2 + i * .28;
        c.sparks.forEach(sp => op(sp, N ? seg(t, tM, tM + .15) * (1 - seg(t, tM + .45, tM + .7)) : 0));
        const mutated = N && t >= tM + .3;
        c.bcr.forEach(b => { const tip = b.children[2]; tip.setAttribute("class", "abs " + (mutated ? tipCls(c.o) : "c-v"));
          const fs = N ? ease(seg(t, B[1] + 1.4, B[2] - .2)) : 0; b.children[0].style.stroke = b.children[1].style.stroke = lerpColor("--b", "--t", fs); });
        c.nuc.classList.toggle("aid", N && t > B[1] && t < B[2]);
        c.nuc.classList.toggle("lit", c.win >= 0 && t > B[4] + [5, 2, 0].indexOf(i) + .7);
        // pips follow (unrotated)
        const pa = mutated ? c.o : 1;
        const po = fm * (1 - (c.win >= 0 ? ease(seg(t, B[5] + .4 + c.win * .2, B[5] + 1.8 + c.win * .2)) : 0)), pox = lerp(0, -s.ix, po), poy = lerp(1, -s.iy, po), pn = Math.hypot(pox, poy) || 1;
        c.pips.setAttribute("transform", `translate(${(x + pox / pn * 31 * sc).toFixed(1)},${(y + poy / pn * 31 * sc).toFixed(1)})`); op(c.pips, o * seg(t, 0, .3));
        c.pip.forEach((p, k) => p.classList.toggle("on", k < pa));
      });
      // immune complexes: hop onto winners, then are taken in
      ics.forEach((g, k) => {
        const i = WIN[k], c = cells[i], s = slot[i];
        const tL = B[3] + .2 + (N ? [0, .7, 0][k] : k * .25), f = ease(seg(t, tL + .35, tL + .75));
        const onCell = { x: s.x + s.ix * 18 + s.ix * 24, y: s.y + s.iy * 18 + s.iy * 24 };
        tr(g, lerp(icHome[k].x, onCell.x, f), lerp(icHome[k].y, onCell.y, f), 0, 1 - .6 * seg(t, B[4] - .5, B[4]));
        op(g, seg(t, B[2] - .6, B[2] + .2) * (1 - seg(t, B[4] - .5, B[4]))); void c;
      });
      // Tfh visits winners
      let tx = TH.x, ty = TH.y, dock = -1;
      if (t >= B[4]) {
        const k = Math.min(2, Math.floor((t - B[4]) / 1)), lt = t - B[4] - k, from = k ? VIS[k - 1] : TH, to = VIS[k];
        const f = ease(seg(lt, 0, .35)); tx = lerp(from.x, to.x, f); ty = lerp(from.y, to.y, f);
        if (lt > .35) dock = k;
        const back = ease(seg(t, B[5] + .2, B[5] + 1.2)); tx = lerp(tx, TH.x, back); ty = lerp(ty, TH.y, back);
        if (t >= B[5]) dock = -1;
      }
      tr(tfh, tx, ty);
      op(helpLab, seg(t, B[4], B[4] + .3) * (1 - seg(t, B[5], B[5] + .3)));
      if (dock >= 0) {
        const w = slot[VIS[dock].i], lt = t - B[4] - dock;
        contact.setAttribute("d", `M${tx.toFixed(1)},${ty.toFixed(1)} L${w.x.toFixed(1)},${w.y.toFixed(1)}`);
        contact.style.strokeDasharray = "none"; op(contact, seg(lt, .35, .45));
        il21.forEach((q, j) => { const f = seg(lt, .4 + j * .1, .8 + j * .1); q.setAttribute("transform", `translate(${lerp(tx, w.x, f).toFixed(1)},${lerp(ty, w.y, f).toFixed(1)}) rotate(${(f * 90).toFixed(0)})`); op(q, f > 0 && f < 1 ? 1 : 0); });
      } else { op(contact, 0); il21.forEach(q => op(q, 0)); }
      // plasma cell secretes
      const pc = FATE[0], s0 = B[5] + 1.6, PER = 2;
      for (let k = 0; k < 5; k++) {
        const t0 = s0 + k * PER / 5, f = t < t0 ? 0 : ((t - t0) / PER) % 1;
        const x = lerp(pc.x + 34, 776, f), y = pc.y + (k - 2) * 16 * f;
        const o = (t < t0 ? 0 : 1) * seg(f, 0, .1) * (1 - seg(f, .8, 1)) * (1 - seg(t, END - .5, END));
        tr(secN[k], x, y, 90); op(secN[k], N ? o : 0);
        tr(secD[k], x, y, f * 90, 1); op(secD[k], N ? 0 : o);
      }
      op(pcLab, seg(t, B[5] + 1.8, B[5] + 2.2)); op(mbLab, seg(t, B[5] + 2.2, B[5] + 2.6));
      badge.textContent = N ? "Affinity matured · switched to IgG" : "No affinity maturation · IgM only";
      badge.classList.toggle("badtxt", !N); op(badge, seg(t, B[5] + 2.4, B[5] + 2.8));
    }
    return { root, tp, render };
  }

  /* =====================================================================
     6. T-cell synapse and anergy: contact → signal 1 (LFA-1 switch) → SMAC → signal 2 → IL-2/CD25 → outcome
     ===================================================================== */
  function synapse(root) {
    const names = ["Contact", "Signal 1", "Synapse", "Signal 2", "IL-2 & CD25", "Outcome"];
    const ui = shell(root, {
      steps: names, clickSteps: true, dur: 17.5, loop: true,
      legend: `<span><i class="swatch" style="background:var(--t)"></i> TCR</span><span><i class="swatch" style="background:var(--a)"></i> MHC II</span>
               <span><i class="swatch" style="background:var(--warn)"></i> CD28</span><span><i class="swatch" style="background:var(--h)"></i> B7</span>
               <span><i class="swatch" style="background:var(--accent2)"></i> LFA-1</span><span><i class="swatch" style="background:var(--b)"></i> ICAM-1</span>
               <span><i class="swatch" style="background:var(--ok)"></i> IL-2 · CD25 (IL-2Rα)</span>`
    });
    let mode = "mature";
    const tp = ui.tp;
    switchCtl(ui.ctrls, "APC", [["mature", "Mature APC (B7+)"], ["rest", "Resting APC (no B7)"]], v => { mode = v; tp.reset(); });
    const B = bounds([2.5, 3, 2.5, 2.5, 3, 4]), END = B[B.length - 1];
    ui.onStep = i => { tp.t = B[i] + .01; };
    const svg = ui.svg;
    const AX = 258; // APC contact membrane (flat)
    const Y = { lfa: [128, 292], cd28: [166, 254], tcr: 206, cd4: 226 };
    // ---- APC groups (mature dendritic cell with B7, resting APC without) ----
    function apc(mature) {
      const g = S("g", {}, svg);
      if (mature) ["M110,84 L70,26", "M60,150 L6,128", "M50,250 L4,268", "M96,330 L52,392", "M190,82 L204,24", "M180,346 L196,404"].forEach(d => S("path", { d, class: "dcproc" }, g));
      S("path", { d: `M${AX},108 L${AX},312 C${AX},346 220,360 160,360 C${mature ? 80 : 100},360 40,320 40,210 C40,${mature ? 100 : 110} 90,60 160,60 C220,60 ${AX},74 ${AX},108 Z`, class: mature ? "apc" : "apc rest" }, g);
      S("circle", { cx: 140, cy: 210, r: 34, class: "nuc" }, g);
      Y.lfa.forEach(y => { S("path", { d: `M${AX},${y} L${AX + 18},${y}`, class: "icam" }, g); S("circle", { cx: AX + 22, cy: y, r: 4.5, class: "icamk" }, g); });
      S("path", { d: `M${AX},${Y.tcr - 7} L${AX + 20},${Y.tcr - 7} M${AX},${Y.tcr + 7} L${AX + 20},${Y.tcr + 7} M${AX + 20},${Y.tcr - 7} L${AX + 24},${Y.tcr - 11} M${AX + 20},${Y.tcr + 7} L${AX + 24},${Y.tcr + 11}`, class: "mhc" }, g);
      S("path", { d: `M${AX + 22},${Y.tcr - 5} L${AX + 30},${Y.tcr} L${AX + 22},${Y.tcr + 5} Z`, class: "tra" }, g);
      if (mature) Y.cd28.forEach(y => { S("path", { d: `M${AX},${y} L${AX + 20},${y}`, class: "b7" }, g); S("circle", { cx: AX + 25, cy: y, r: 5, class: "b7k" }, g); });
      T(g, AX - 8, Y.tcr + 4, "MHC II", "lab small", "end");
      T(g, AX - 8, Y.lfa[0] + 4, "ICAM-1", "lab small", "end");
      if (mature) T(g, AX - 8, Y.cd28[0] + 4, "B7", "lab small", "end");
      else T(g, AX - 8, Y.cd28[0] + 4, "no B7", "lab small badtxt", "end");
      T(g, 150, 396, mature ? "Mature APC (B7+)" : "Resting APC (no B7)", "lab ink", "middle");
      return g;
    }
    const apcM = apc(true), apcR = apc(false);
    // ---- T cell (local coords: contact membrane at x = 0) ----
    const tc = S("g", {}, svg);
    const tBody = S("path", { class: "thcell" }, tc);
    const tNuc = S("circle", { cx: 122, cy: 210, r: 28, class: "nuc" }, tc);
    const tX = S("path", { d: "M110,198 L134,222 M134,198 L110,222", class: "xmark" }, tc);
    const sigOut = [S("path", { d: "M10,198 L10,140", class: "route sig" }, tc), S("path", { d: "M10,214 L10,280", class: "route sig" }, tc)];
    const sig1 = S("path", { d: "M12,218 L94,218", class: "route sig" }, tc);
    const sig2 = [S("path", { d: "M10,172 C24,186 60,190 96,198", class: "route sig" }, tc), S("path", { d: "M18,254 C50,254 70,236 98,224", class: "route sig" }, tc)];
    const tcr = S("path", { class: "tcrm" }, tc);
    const cd4 = S("path", { class: "cd4" }, tc);
    const cd28 = Y.cd28.map(() => S("path", { class: "cd28" }, tc));
    const cd28X = Y.cd28.map(y => S("path", { d: `M-30,${y - 6} L-18,${y + 6} M-18,${y - 6} L-30,${y + 6}`, class: "xmark thin" }, tc));
    const lfa = Y.lfa.map(() => { const g = S("g", {}, tc); const bent = S("path", { d: "M0,0 L-10,0 Q-16,0 -15,8 Q-14,13 -9,12", class: "lfa" }, g); const open = S("path", { d: "M0,0 L-24,0 M-24,-6 Q-32,0 -24,6", class: "lfa" }, g); return { g, bent, open }; });
    const lLfa = T(tc, 26, Y.lfa[0] + 4, "", "lab small");
    T(tc, 26, Y.tcr + 4, "TCR + CD4", "lab small");
    T(tc, 26, Y.cd28[0] + 4, "CD28", "lab small");
    const tLab = T(tc, 96, 396, "Naive CD4 T cell", "lab ink", "middle");
    const il2 = [0, 1, 2, 3, 4, 5].map(() => S("circle", { r: 4.5, class: "il2" }, svg));
    // daughters (clonal expansion)
    const DA = [{ x: 400, y: 112 }, { x: 500, y: 168 }, { x: 400, y: 308 }, { x: 500, y: 252 }];
    const dau = DA.map(() => { const g = S("g", {}, svg); S("circle", { r: 30, class: "thcell" }, g); S("circle", { r: 12, class: "nuc lit" }, g); return g; });
    const expLab = T(svg, 450, 396, "Clonal expansion", "lab ink", "middle");
    const anBadge = T(svg, 440, 32, "Anergic: no response", "lab badtxt", "middle");
    // ---- inset: synapse face-on ----
    S("rect", { x: 562, y: 10, width: 228, height: 214, rx: 10, class: "panel" }, svg);
    T(svg, 676, 30, "Synapse, face-on", "lab ink small", "middle");
    const IC = { x: 676, y: 112 };
    S("circle", { cx: IC.x, cy: IC.y, r: 66, class: "psmac" }, svg);
    const cs = S("circle", { cx: IC.x, cy: IC.y, r: 24, class: "csmac" }, svg);
    let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const scat = () => { const a = rnd() * Math.PI * 2, r = 10 + rnd() * 48; return { x: IC.x + Math.cos(a) * r, y: IC.y + Math.sin(a) * r }; };
    const dots = [];
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; dots.push({ s: scat(), e: { x: IC.x + Math.cos(a) * 11, y: IC.y + Math.sin(a) * 11 }, el: S("circle", { r: 4, class: "d-tcr" }, svg) }); }
    for (let k = 0; k < 2; k++) dots.push({ cd28: true, s: scat(), e: { x: IC.x + (k ? 19 : -19), y: IC.y + (k ? 6 : -6) }, el: S("circle", { r: 3.5, class: "d-cd28" }, svg) });
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + .2; dots.push({ s: scat(), e: { x: IC.x + Math.cos(a) * 50, y: IC.y + Math.sin(a) * 50 }, el: S("circle", { r: 4, class: "d-lfa" }, svg) }); }
    const cLab = T(svg, 676, 196, "c-SMAC: TCR, CD4, CD28", "lab small", "middle");
    const pLab = T(svg, 676, 214, "p-SMAC: LFA-1–ICAM-1", "lab small", "middle");
    // ---- inset: IL-2 receptor ----
    S("rect", { x: 562, y: 234, width: 228, height: 178, rx: 10, class: "panel" }, svg);
    T(svg, 676, 254, "IL-2 receptor", "lab ink small", "middle");
    S("path", { d: "M576,360 L776,360", class: "mem" }, svg);
    S("path", { d: "M664,360 L664,322", class: "r-bg" }, svg); S("path", { d: "M684,360 L684,322", class: "r-bg" }, svg);
    T(svg, 664, 376, "β", "lab small", "middle"); T(svg, 684, 376, "γ", "lab small", "middle");
    const cd25 = S("g", {}, svg); S("path", { d: "M0,360 L0,320", class: "r-a" }, cd25); T(cd25, 0, 376, "α", "lab small", "middle");
    const il2b = S("circle", { r: 7, class: "il2" }, svg);
    const rLab = T(svg, 676, 398, "", "lab small", "middle");
    const CAP = {
      mature: [
        "A naive T cell scans an APC. Its LFA-1 is in a low-affinity form, so contacts with ICAM-1 are brief.",
        "The TCR (with CD4) binds peptide on MHC II. This signal changes LFA-1's shape, raising its affinity for ICAM-1 and holding the cells together.",
        "The contact organizes into a bullseye: TCR, CD4 and CD28 in the centre (c-SMAC), LFA-1 bound to ICAM-1 in the outer ring (p-SMAC).",
        "CD28 on the T cell binds B7 on the mature APC. Signal 1 plus signal 2 activates the T cell.",
        "The T cell secretes IL-2 and adds CD25 (IL-2Rα), turning its low-affinity βγ receptor into the high-affinity αβγ receptor. IL-2 binds back to it.",
        "IL-2 signaling drives proliferation: one antigen-specific T cell becomes a clone."],
      rest: [
        "A resting APC presents self peptide on MHC II but expresses little or no B7. The T cell scans it the same way.",
        "Signal 1 is normal: the TCR binds peptide on MHC II and LFA-1 still switches to high affinity.",
        "The synapse still forms. Recognizing the antigen is not the problem here.",
        "CD28 finds no B7, so the T cell gets signal 1 without signal 2.",
        "With no co-stimulation the T cell makes no IL-2 and no CD25. Instead of activating, it becomes anergic (or may die by apoptosis).",
        "Later, a mature B7+ APC presents the same antigen and the T cell still doesn't respond. This lasting unresponsiveness is anergy, a peripheral tolerance mechanism."]
    };
    function render(t) {
      const M = mode === "mature";
      const st = stageAt(B, t); ui.setStep(st); ui.setCap(names[st], CAP[mode][st]);
      // APCs: mature normally; resting, then (anergy outcome) swapped for a mature one
      const out = M ? 0 : ease(seg(t, B[5], B[5] + .8)), inn = M ? 1 : ease(seg(t, B[5] + .8, B[5] + 1.6));
      tr(apcR, -320 * out, 0); op(apcR, M ? 0 : 1 - out);
      tr(apcM, M ? 0 : -320 * (1 - inn), 0); op(apcM, M ? 1 : inn);
      // T cell position: approach and jiggle, then lock on; detaches in the normal outcome
      const fIn = ease(seg(t, 0, 1.2)), jig = Math.sin(t * 9) * 4 * seg(t, 1, 1.4) * (1 - seg(t, B[1], B[1] + .3));
      let L = lerp(372, 322, fIn) + jig;
      const lock = ease(seg(t, B[1] + 1.7, B[1] + 2.4)); L = lerp(L, 310, lock);
      const loosen = M ? 0 : ease(seg(t, B[4] + 1, B[4] + 2)) * (1 - ease(seg(t, B[5] + 1.6, B[5] + 2.2)));
      L += 10 * loosen;
      const detach = M ? ease(seg(t, B[5], B[5] + .7)) : 0; L += 70 * detach;
      const k = 22 * (1 - lock) + 10 * loosen;
      const y0 = 116, y1 = 304;
      tBody.setAttribute("d", `M0,${y0} C${-k},${y0 + 62} ${-k},${y1 - 62} 0,${y1} C24,${y1 + 44} 176,${y1 + 30} 184,210 C176,${y0 - 30} 24,${y0 - 44} 0,${y0} Z`);
      const bx = y => { const s = (y - y0) / (y1 - y0); return -k * 3 * s * (1 - s); };
      tr(tc, L, 0);
      const split = M ? seg(t, B[5] + .7, B[5] + 1.3) : 0;
      op(tc, seg(t, 0, .5) * (1 - split));
      tBody.classList.toggle("anergic", !M && t > B[4] + .5);
      // molecules on the T cell
      const bT = bx(Y.tcr);
      tcr.setAttribute("d", `M${bT},${Y.tcr - 5} L${bT - 16},${Y.tcr - 5} M${bT},${Y.tcr + 5} L${bT - 16},${Y.tcr + 5}`);
      cd4.setAttribute("d", `M${bx(Y.cd4)},${Y.cd4} L${bx(Y.cd4) - 22},${Y.cd4 - 9}`);
      const fC = ease(seg(t, B[3], B[3] + .6)) * (1 - (M ? 0 : 0));
      cd28.forEach((p, j) => { const y = Y.cd28[j], b = bx(y); p.setAttribute("d", `M${b},${y} L${(b - 12 - 10 * fC).toFixed(1)},${y}`); });
      cd28X.forEach(x => op(x, M ? 0 : seg(t, B[3] + .7, B[3] + 1) * (1 - seg(t, B[5], B[5] + .5))));
      const fO = ease(seg(t, B[1] + 1.8, B[1] + 2.5)) * (1 - (M ? 0 : ease(seg(t, B[4] + 1, B[4] + 2)) * (1 - ease(seg(t, B[5] + 1.6, B[5] + 2.2)))));
      lfa.forEach((o, j) => { const y = Y.lfa[j]; tr(o.g, bx(y), y); op(o.bent, 1 - fO); op(o.open, fO); });
      lLfa.textContent = fO > .5 ? "LFA-1: high affinity" : "LFA-1: low affinity";
      // signals
      const s1 = seg(t, B[1] + .4, B[1] + 1.1);
      draw(sig1, s1); op(sig1, 1 - seg(t, B[2] + 1.5, B[2] + 2));
      sigOut.forEach(p => { draw(p, seg(t, B[1] + 1.1, B[1] + 1.8)); op(p, 1 - seg(t, B[2] + 1.5, B[2] + 2)); });
      const s2 = M ? seg(t, B[3] + .6, B[3] + 1.4) : 0;
      sig2.forEach(p => { draw(p, s2); op(p, M ? 1 - seg(t, B[5], B[5] + .5) : 0); });
      // anergy re-challenge: both signals arrive but nothing happens
      const re = M ? 0 : seg(t, B[5] + 2, B[5] + 2.8);
      if (!M && t > B[5] + 1.8) { draw(sig1, re); op(sig1, .6); sig2.forEach(p => { draw(p, re); op(p, .6); }); }
      tNuc.classList.toggle("lit", M && t > B[3] + 1.4);
      op(tX, M ? 0 : seg(t, B[5] + 2.8, B[5] + 3.1));
      op(lLfa, seg(t, .6, 1.2)); op(tLab, 1);
      // IL-2: secreted and taken back up (autocrine)
      il2.forEach((c, j) => {
        const t0 = B[4] + .2 + j * .2, f = seg(t, t0, t0 + 1.4), a = (-50 + j * 20) * Math.PI / 180;
        const x = L + 150 + Math.cos(a) * 60 * Math.sin(f * Math.PI), y = 210 + Math.sin(a) * 110 * Math.sin(f * Math.PI) + (j - 2.5) * 4;
        c.setAttribute("cx", x); c.setAttribute("cy", y); op(c, M ? seg(f, 0, .1) * (1 - seg(f, .85, 1)) : 0);
      });
      // daughters
      dau.forEach((g, j) => { const f = ease(seg(t, B[5] + .7 + (j > 1 ? .7 : 0), B[5] + 1.5 + (j > 1 ? .7 : 0))); const c0 = { x: 470, y: 210 };
        tr(g, lerp(c0.x, DA[j].x, f), lerp(c0.y, DA[j].y, f), 0, lerp(.8, 1, f)); op(g, M ? seg(t, B[5] + .7 + (j > 1 ? .7 : 0), B[5] + 1 + (j > 1 ? .7 : 0)) * (1 - seg(t, END - .4, END)) : 0); });
      op(expLab, M ? seg(t, B[5] + 1.2, B[5] + 1.7) : 0);
      op(anBadge, M ? 0 : seg(t, B[5] + 3, B[5] + 3.3));
      // face-on synapse
      const fs = ease(seg(t, B[2], B[2] + 1.8));
      dots.forEach(d => { d.el.setAttribute("cx", lerp(d.s.x, d.e.x, fs)); d.el.setAttribute("cy", lerp(d.s.y, d.e.y, fs)); op(d.el, seg(t, B[1] + .5, B[1] + 1));
        if (d.cd28) d.el.classList.toggle("hollow", !M && t > B[3]); });
      op(cs, seg(t, B[2] + 1, B[2] + 1.8)); op(cLab, seg(t, B[2] + 1.2, B[2] + 1.7)); op(pLab, seg(t, B[2] + 1.4, B[2] + 1.9));
      // IL-2 receptor close-up
      const fa = M ? ease(seg(t, B[4] + .6, B[4] + 1.6)) : 0;
      tr(cd25, lerp(770, 644, fa), 0); op(cd25, fa);
      const fb = M ? ease(seg(t, B[4] + 1.6, B[4] + 2.4)) : 0;
      il2b.setAttribute("cx", 664); il2b.setAttribute("cy", lerp(272, 312, fb)); op(il2b, M ? seg(t, B[4] + 1.4, B[4] + 1.7) : 0);
      rLab.textContent = M ? (fa > .5 ? "αβγ (CD25): high affinity" : "βγ: low affinity") : (t > B[4] ? "Still βγ: no CD25, no IL-2" : "βγ: low affinity");
      rLab.classList.toggle("badtxt", !M && t > B[4]);
    }
    return { root, tp, render };
  }

  /* ---------- helpers for the type II–IV scenes ---------- */
  function renameSteps(ui, names) { [...ui.stepEl.children].forEach((c, i) => { c.textContent = (i + 1) + " · " + names[i]; }); }
  // point on an ellipse with its outward normal; rotAb = rotation that points an antibody's Fab arms at the surface
  function ell(cx, cy, rx, ry, deg) {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    let nx = c / rx, ny = s / ry; const n = Math.hypot(nx, ny); nx /= n; ny /= n;
    return { x: cx + rx * c, y: cy + ry * s, nx, ny, rotAb: Math.atan2(-nx, ny) * 180 / Math.PI };
  }
  const showFor = (legEl, v) => legEl.querySelectorAll("[data-m]").forEach(s => { s.style.display = s.dataset.m === v ? "" : "none"; });
  function neutrophil(parent) { const g = S("g", {}, parent); S("circle", { r: 17, class: "neut" }, g); S("path", { d: "M-9,2 C-12,-6 -4,-9 -2,-3 C0,-10 8,-8 6,-1 C12,0 9,8 3,6 C0,10 -6,9 -6,4 C-11,7 -12,4 -9,2 Z", class: "neutnuc" }, g); return g; }
  const TRI = "M0,-5 L5,4 L-5,4 Z", DIA = "M0,-6 L6,0 L0,6 L-6,0 Z";

  /* =====================================================================
     7. Type II hypersensitivity: cytotoxic (Rh hemolysis) vs receptor dysfunction (MG, Graves')
     ===================================================================== */
  function typeTwo(root) {
    const NAMES = {
      cyto: ["IgG binds RBCs", "Complement", "Phagocytosis", "Lysis & ADCC", "Hemolysis"],
      rec: ["Normal signaling", "Anti-AChR binds", "ACh blocked", "Anti-TSHR stimulates", "No cells killed"]
    };
    const ui = shell(root, {
      steps: NAMES.cyto, clickSteps: true, dur: 16, loop: true,
      legend: `<span><svg width="16" height="18" viewBox="-10 -13 20 28"><path d="M0,1 L0,13 M0,1 L-7,-8 M0,1 L7,-8" class="abs c-igg"/></svg> IgG autoantibody</span>
               <span data-m="cyto"><svg width="12" height="12" viewBox="-6 -6 12 12"><circle r="3.5" class="rhag"/></svg> Rh D antigen</span>
               <span data-m="cyto"><svg width="12" height="12" viewBox="-6 -6 12 12"><circle r="4" class="c3b"/></svg> C3b</span>
               <span data-m="cyto"><svg width="12" height="12" viewBox="-6 -6 12 12"><path d="${TRI}" class="c5a"/></svg> C3a / C5a</span>
               <span data-m="cyto"><svg width="12" height="12" viewBox="-6 -6 12 12"><circle r="3" class="nkgran"/></svg> NK granules</span>
               <span data-m="rec"><svg width="12" height="12" viewBox="-6 -6 12 12"><circle r="4" class="ach"/></svg> ACh</span>
               <span data-m="rec"><svg width="12" height="12" viewBox="-6 -6 12 12"><circle r="3.5" class="na"/></svg> Na⁺</span>
               <span data-m="rec"><svg width="12" height="12" viewBox="-6 -6 12 12"><path d="${TRI}" class="tsh"/></svg> TSH</span>
               <span data-m="rec"><svg width="12" height="12" viewBox="-6 -6 12 12"><rect x="-3.5" y="-3.5" width="7" height="7" class="t34"/></svg> thyroid hormone</span>`
    });
    let mode = "cyto";
    const tp = ui.tp, svg = ui.svg, legEl = ui.card.querySelector(".anim-legend");
    const gC = S("g", {}, svg), gR = S("g", {}, svg);
    const setMode = v => { mode = v; renameSteps(ui, NAMES[v]); showFor(legEl, v); gC.style.display = v === "cyto" ? "" : "none"; gR.style.display = v === "rec" ? "" : "none"; };
    switchCtl(ui.ctrls, "Antibody effect", [["cyto", "Cytotoxic (Rh hemolysis)"], ["rec", "Receptor dysfunction"]], v => { setMode(v); tp.reset(); });
    const B = bounds([3, 3, 3.2, 3.6, 3.2]), END = B[5];
    ui.onStep = i => { tp.t = B[i] + .01; };

    /* ---- cytotoxic ---- */
    S("rect", { x: 10, y: 10, width: 780, height: 300, rx: 10, class: "blood" }, gC);
    T(gC, 24, 32, "Fetal blood", "lab small");
    T(gC, 400, 32, "Rh⁺ fetal red cells", "lab ink small", "middle");
    const mac = S("g", {}, gC); // drawn behind the red cells so the engulfed cell shows inside it
    const RBC = [{ x: 160, y: 128 }, { x: 400, y: 128 }, { x: 640, y: 128 }], RX = 54, RY = 32;
    const AG = [-125, -55, 160, 20, 95], ABA = [-125, -55], C3A = [-160, -90, -20, 130, 55];
    const rbcs = RBC.map(c => {
      const g = S("g", {}, gC);
      S("ellipse", { rx: RX, ry: RY, class: "rbc" }, g); S("ellipse", { rx: 28, ry: 13, class: "rbcin" }, g);
      AG.forEach(d => { const p = ell(0, 0, RX, RY, d); S("circle", { cx: p.x, cy: p.y, r: 3.5, class: "rhag" }, g); });
      const c3 = C3A.map(d => { const p = ell(0, 0, RX + 1, RY + 1, d); return S("circle", { cx: p.x, cy: p.y, r: 4.2, class: "c3b" }, g); });
      const ghost = S("ellipse", { cx: c.x, cy: c.y, rx: RX, ry: RY, class: "ghost" }, gC);
      return { g, c, c3, ghost };
    });
    const rhLab = T(gC, 300, 206, "Rh D antigen", "lab small", "middle");
    const rhLead = S("path", { d: "M318,194 L347,146", class: "leader" }, gC);
    const igg = [];
    RBC.forEach((c, k) => ABA.forEach((d, j) => { const p = ell(c.x, c.y, RX, RY, d); igg.push({ g: ab(gC, "c-igg"), p, k, d0: .2 + k * .55 + j * .25 }); }));
    const c5 = [];
    RBC.forEach((c, k) => [0, 1].forEach(j => c5.push({ x: c.x - 20 + j * 40, y: c.y + RY, d: k * .3 + j * .45, el: S("path", { d: TRI, class: "c5a" }, gC) })));
    const c5Lab = T(gC, 400, 262, "C3a, C5a: recruit leukocytes", "lab small", "middle");
    // macrophage (enters from the left under RBC1)
    S("path", { d: "M-50,6 C-56,-30 -24,-50 0,-46 C26,-50 56,-30 50,4 C54,34 26,46 0,44 C-28,48 -54,34 -50,6 Z", class: "macro" }, mac);
    S("circle", { cx: -24, cy: 22, r: 11, class: "nuc" }, mac);
    const macLab = T(gC, 160, 298, "Macrophage (FcR, C3b receptor)", "lab small", "middle");
    // MAC pores on RBC2
    const pores = [-150, -95, -35, 30, 150].map(d => { const p = ell(RBC[1].x, RBC[1].y, RX, RY, d); return S("circle", { cx: p.x, cy: p.y, r: 5, class: "pore" }, gC); });
    const macpLab = T(gC, 400, 196, "Complement MAC: lysis", "lab small", "middle");
    const frags = [0, 1, 2, 3, 4, 5].map(i => ({ a: i * Math.PI / 3 + .3, el: S("circle", { r: 4, class: "rbcin" }, gC) }));
    // NK cell (enters from the right under RBC3)
    const nk = S("g", {}, gC);
    S("circle", { r: 32, class: "nk" }, nk); S("circle", { cx: 6, cy: 6, r: 11, class: "nuc" }, nk);
    [[-14, -8], [-6, -18], [10, -16], [18, -4]].forEach(([x, y]) => S("circle", { cx: x, cy: y, r: 3, class: "nkgran" }, nk));
    const nkLab = T(gC, 640, 298, "NK cell: ADCC", "lab small", "middle");
    const gran = [0, 1, 2, 3, 4].map(i => ({ d: i * .18, x: 640 - 16 + i * 8, el: S("circle", { r: 3, class: "nkgran" }, gC) }));
    // intact-RBC tally + badge
    T(gC, 24, 372, "Intact RBCs", "lab ink small");
    const tally = [0, 1, 2].map(i => { const g = S("g", {}, gC); S("ellipse", { rx: 16, ry: 10, class: "rbc" }, g); const x = S("path", { d: "M-10,-10 L10,10 M10,-10 L-10,10", class: "xmark thin" }, g); tr(g, 130 + i * 44, 368); return { g, x }; });
    const hBadge = T(gC, 560, 374, "Fetal anemia (hydrops in the Rh case)", "lab badtxt", "middle");

    /* ---- receptor dysfunction ---- */
    S("rect", { x: 10, y: 10, width: 384, height: 400, rx: 10, class: "panel" }, gR);
    S("rect", { x: 406, y: 10, width: 384, height: 400, rx: 10, class: "panel" }, gR);
    T(gR, 202, 32, "Neuromuscular junction · MG", "lab ink small", "middle");
    T(gR, 598, 32, "Thyroid follicular cell · Graves'", "lab ink small", "middle");
    // nerve terminal + vesicles
    S("path", { d: "M80,44 L320,44 L320,104 C320,124 300,130 280,130 L120,130 C100,130 80,124 80,104 Z", class: "nerve" }, gR);
    T(gR, 200, 66, "Nerve terminal", "lab small", "middle");
    [110, 150, 250, 290].forEach(x => S("circle", { cx: x, cy: 104, r: 9, class: "ves" }, gR));
    // muscle + AChR channels
    S("rect", { x: 26, y: 246, width: 352, height: 82, rx: 8, class: "muscle" }, gR);
    const muscleGlow = S("rect", { x: 26, y: 246, width: 352, height: 82, rx: 8, class: "muscleon" }, gR);
    T(gR, 366, 320, "Muscle cell", "lab small", "end");
    const CH = [120, 200, 280];
    CH.forEach(x => S("path", { d: `M${x - 9},226 L${x - 9},258 M${x + 9},226 L${x + 9},258`, class: "achr" }, gR));
    T(gR, 296, 248, "AChR", "lab small");
    T(gR, 106, 164, "ACh", "lab small", "end");
    T(gR, 62, 296, "Na⁺ in", "lab small", "middle");
    const ach = [], na = [];
    CH.forEach((x, j) => [0, 1].forEach(k => { ach.push({ x, j, ph: j * .33 + k * .5, el: S("circle", { r: 4.5, class: "ach" }, gR) }); na.push({ x, j, ph: j * .33 + k * .5, el: S("circle", { r: 3.5, class: "na" }, gR) }); }));
    const mgAb = CH.map(x => ({ x, g: ab(gR, "c-igg") }));
    const mgLab = T(gR, 296, 214, "anti-AChR IgG", "lab small");
    T(gR, 30, 364, "Muscle contraction", "lab small");
    S("rect", { x: 30, y: 374, width: 344, height: 12, rx: 6, class: "meter" }, gR);
    const mFill = S("rect", { x: 30, y: 374, height: 12, rx: 6, class: "meterfill" }, gR);
    const mBadge = T(gR, 374, 364, "Weakness", "lab small badtxt", "end");
    // thyroid cell + TSH receptors
    S("rect", { x: 436, y: 200, width: 324, height: 112, rx: 14, class: "follic" }, gR);
    const tNuc = S("circle", { cx: 598, cy: 262, r: 18, class: "nuc" }, gR);
    T(gR, 750, 302, "Thyroid cell", "lab small", "end");
    const TR = [520, 600, 680];
    TR.forEach(x => S("path", { d: `M${x},200 L${x},188 M${x - 8},176 L${x - 8},186 Q${x},194 ${x + 8},186 L${x + 8},176`, class: "tshr" }, gR));
    T(gR, 776, 182, "TSH receptor", "lab small", "end");
    T(gR, 598, 56, "TSH from pituitary", "lab small", "middle");
    const noTsh = T(gR, 598, 76, "TSH low: not needed", "lab small badtxt", "middle");
    const tsh = TR.map((x, j) => ({ x, ph: j * .3, el: S("path", { d: TRI, class: "tsh" }, gR) }));
    const sigs = TR.map(x => S("path", { d: `M${x},202 Q${(x + 598) / 2},${x === 600 ? 226 : 214} 598,244`, class: "route sig" }, gR));
    const gvAb = TR.map(x => ({ x, g: ab(gR, "c-igg") }));
    const gvLab = T(gR, 776, 150, "anti-TSHR IgG", "lab small", "end");
    const hor = [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ k, x: 470 + k * 36, el: S("rect", { x: -4, y: -4, width: 8, height: 8, class: "t34" }, gR) }));
    T(gR, 426, 364, "Thyroid hormone", "lab small");
    S("rect", { x: 426, y: 374, width: 344, height: 12, rx: 6, class: "meter" }, gR);
    const hFill = S("rect", { x: 426, y: 374, height: 12, rx: 6, class: "meterfill" }, gR);
    const gBadge = T(gR, 770, 364, "Hyperthyroidism", "lab small badtxt", "end");

    const CAP = {
      cyto: [
        "Type II antibodies bind fixed antigens. In the Rh case, maternal anti-D IgG crosses the placenta and coats the D antigen on fetal red cells.",
        "Bound IgG activates complement. C3b coats (opsonizes) the cells, and C3a and C5a are released to recruit leukocytes.",
        "Phagocytes bind the coated cell through Fc receptors (IgG) and C3b receptors, then engulf it, mostly in the spleen.",
        "Complement can finish with the membrane attack complex (lysis), and NK cells kill IgG-coated cells by ADCC.",
        "Red cells are destroyed faster than they are made: hemolytic anemia. Damage is limited to the cells that carry the antigen."],
      rec: [
        "Normally ACh opens its receptor channel so Na⁺ enters the muscle, and TSH binds its receptor so the thyroid cell makes hormone.",
        "In myasthenia gravis, IgG autoantibodies bind the acetylcholine receptor on the muscle cell.",
        "The antibody sits on the ACh binding site. ACh can't bind, no Na⁺ enters, no action potential: muscle weakness that worsens with use.",
        "In Graves' disease, IgG against the TSH receptor acts like TSH. It keeps the receptor on even when TSH is low, so hormone output rises.",
        "Neither cell is destroyed. Type II antibodies can block or stimulate a receptor and change cell function without killing it."]
    };
    setMode("cyto");

    function renderCyto(t) {
      // IgG docking
      igg.forEach(a => {
        const f = ease(seg(t, a.d0, a.d0 + 1.3)), x = a.p.x + a.p.nx * 13, y = a.p.y + a.p.ny * 13;
        let gx = lerp(x + a.p.nx * 110, x, f), gy = lerp(y + a.p.ny * 110 - 30, y, f), s = 1, o = seg(t, a.d0, a.d0 + .3);
        if (a.k === 0) { const fe = ease(seg(t, B[2] + .6, B[2] + 2.4)); gx = lerp(gx, 160 + (gx - 160) * .5, fe); gy = lerp(gy, 236 + (gy - 128) * .5, fe); s = 1 - .45 * fe; }
        if (a.k === 1) o *= 1 - seg(t, B[3] + 1.4, B[3] + 2);
        if (a.k === 2) o *= 1 - seg(t, B[3] + 2.4, B[3] + 3.2);
        tr(a.g, gx, gy, a.p.rotAb, s); op(a.g, o);
      });
      op(rhLab, 1 - seg(t, B[1], B[1] + .4)); op(rhLead, 1 - seg(t, B[1], B[1] + .4));
      // C3b on cells
      rbcs.forEach((r, k) => r.c3.forEach((c, j) => op(c, seg(t, B[1] + .3 + k * .25 + j * .12, B[1] + .7 + k * .25 + j * .12))));
      c5.forEach(c => { const f = seg(t, B[1] + .6 + c.d, B[1] + 2.2 + c.d); tr(c.el, c.x + Math.sin(f * 5) * 6, lerp(c.y + 4, c.y + 92, f), f * 120); op(c.el, seg(f, 0, .1) * (1 - seg(f, .75, 1)) * (t < B[2] + .3 ? 1 : 0)); });
      op(c5Lab, seg(t, B[1] + .8, B[1] + 1.2) * (1 - seg(t, B[2], B[2] + .4)));
      // RBC1: macrophage engulfs
      const fm = ease(seg(t, B[2], B[2] + 1)), fe = ease(seg(t, B[2] + .6, B[2] + 2.4));
      tr(mac, lerp(-70, 160, fm), 238, 0, 1 + .12 * Math.sin(fe * Math.PI)); op(mac, seg(t, B[2], B[2] + .3));
      op(macLab, seg(t, B[2] + .5, B[2] + .9));
      tr(rbcs[0].g, 160, lerp(128, 236, fe), 0, 1 - .55 * fe); op(rbcs[0].g, 1 - .55 * seg(t, B[2] + 1.6, B[2] + 2.6));
      op(rbcs[0].ghost, 0);
      // RBC2: MAC pores, lysis
      pores.forEach((p, j) => op(p, seg(t, B[3] + j * .12, B[3] + .3 + j * .12) * (1 - seg(t, B[3] + 1.6, B[3] + 2))));
      op(macpLab, seg(t, B[3] + .2, B[3] + .6) * (1 - seg(t, B[4], B[4] + .4)));
      const fl = seg(t, B[3] + 1.2, B[3] + 2.2);
      tr(rbcs[1].g, 400, 128, 0, 1 + .1 * Math.sin(seg(t, B[3] + .6, B[3] + 1.6) * Math.PI / 2) * (1 - fl)); op(rbcs[1].g, 1 - fl);
      op(rbcs[1].ghost, seg(t, B[3] + 1.6, B[3] + 2.2));
      frags.forEach(f => { const g = seg(t, B[3] + 1.4, B[3] + 2.8); f.el.setAttribute("cx", 400 + Math.cos(f.a) * lerp(20, 80, g)); f.el.setAttribute("cy", 128 + Math.sin(f.a) * lerp(12, 44, g)); op(f.el, seg(g, 0, .1) * (1 - seg(g, .6, 1))); });
      // RBC3: NK ADCC
      const fn = ease(seg(t, B[3], B[3] + 1.1));
      tr(nk, lerp(860, 640, fn), 222); op(nk, seg(t, B[3], B[3] + .3));
      op(nkLab, seg(t, B[3] + .6, B[3] + 1));
      gran.forEach(g => { const f = seg(t, B[3] + 1.1 + g.d, B[3] + 1.7 + g.d); g.el.setAttribute("cx", g.x); g.el.setAttribute("cy", lerp(196, 150, f)); op(g.el, seg(f, 0, .15) * (1 - seg(f, .8, 1))); });
      const fk = seg(t, B[3] + 2.2, B[3] + 3.2);
      rbcs[2].g.querySelector(".rbc").classList.toggle("dying", t > B[3] + 1.8);
      tr(rbcs[2].g, 640, 128, 0, 1 - .2 * fk); op(rbcs[2].g, 1 - fk); op(rbcs[2].ghost, fk);
      // tally + badge
      const dead = [t > B[2] + 2.4, t > B[3] + 2.2, t > B[3] + 3.2];
      tally.forEach((x, i) => { op(x.x, dead[i] ? 1 : 0); x.g.querySelector(".rbc").classList.toggle("dying", dead[i]); });
      op(hBadge, seg(t, B[4] + .2, B[4] + .7));
    }

    function renderRec(t) {
      const P = 1.6;
      // MG antibodies dock in stage 2
      const dockAt = j => B[1] + .3 + j * .45 + 1.3;
      mgAb.forEach((a, j) => { const t0 = B[1] + .3 + j * .45, f = ease(seg(t, t0, t0 + 1.3)); tr(a.g, lerp(a.x - 190, a.x, f), lerp(170, 213, f), 180); op(a.g, seg(t, t0, t0 + .3)); });
      op(mgLab, seg(t, B[1] + 1.2, B[1] + 1.6));
      const blocked = j => t > dockAt(j);
      let openN = 0;
      ach.forEach(a => {
        const tt = t + a.ph * P, cyc = Math.floor(tt / P), f = tt / P - cyc, tStart = cyc * P - a.ph * P;
        const blk = tStart + .55 * P > dockAt(a.j);
        let x = a.x, y, o = seg(f, 0, .06);
        if (f < .55) y = lerp(132, blk ? 186 : 222, f / .55);
        else if (blk) { const g = (f - .55) / .45; x = a.x + (a.j === 0 ? -1 : 1) * 26 * g; y = 186 - 30 * Math.sin(g * Math.PI * .6); o *= 1 - g; }
        else { y = 222; o *= 1 - seg(f, .8, 1); }
        a.el.setAttribute("cx", x); a.el.setAttribute("cy", y); op(a.el, o);
        const n = na.find(q => q.x === a.x && q.ph === a.ph);
        const fn = seg(f, .58, .95);
        n.el.setAttribute("cx", a.x); n.el.setAttribute("cy", lerp(212, 300, fn)); op(n.el, !blk && f > .58 ? seg(fn, 0, .1) * (1 - seg(fn, .8, 1)) : 0);
        if (!blk && f > .58 && f < .95) openN++;
      });
      const mLevel = 1 - .85 * ease(seg(t, dockAt(0), B[2] + 1.6));
      mFill.setAttribute("width", (344 * mLevel).toFixed(1));
      mFill.classList.toggle("low", mLevel < .5);
      op(muscleGlow, Math.min(1, openN / 3) * mLevel);
      op(mBadge, seg(t, B[2] + 1, B[2] + 1.5));
      // Graves: antibodies dock in stage 4, TSH fades, output rises
      gvAb.forEach((a, j) => { const t0 = B[3] + j * .35, f = ease(seg(t, t0, t0 + 1.2)); tr(a.g, lerp(a.x + 140, a.x, f), lerp(120, 163, f), 180); op(a.g, seg(t, t0, t0 + .3)); });
      op(gvLab, seg(t, B[3] + .9, B[3] + 1.3));
      const tshGone = seg(t, B[3] + 1.2, B[3] + 2.4);
      tsh.forEach(s => {
        const tt = t + s.ph * P, f = (tt / P) % 1;
        const y = f < .5 ? lerp(84, 176, f / .5) : 176;
        tr(s.el, s.x, y, 180); op(s.el, seg(f, 0, .06) * (1 - seg(f, .85, 1)) * (1 - tshGone));
      });
      op(noTsh, tshGone);
      const gvOn = seg(t, B[3] + .8, B[3] + 2);
      sigs.forEach((p, j) => { const tt = t + tsh[j].ph * P, f = (tt / P) % 1; const nat = f > .5 && f < .95 ? 1 : 0; op(p, Math.max(nat * (1 - tshGone), gvOn)); draw(p, 1); });
      tNuc.classList.toggle("lit", true);
      const hLevel = lerp(.38, 1, ease(seg(t, B[3] + 1, B[4])));
      hFill.setAttribute("width", (344 * hLevel).toFixed(1));
      hFill.classList.toggle("low", hLevel > .8);
      hor.forEach(h => { const f = ((t * (hLevel > .6 ? 1.1 : .7) + h.k * .37) % 1); const vis = h.k < Math.round(lerp(2, 8, hLevel)); h.el.setAttribute("transform", `translate(${(598 + (h.x - 598) * f).toFixed(1)},${lerp(280, 346, f).toFixed(1)})`); op(h.el, vis ? seg(f, 0, .1) * (1 - seg(f, .8, 1)) : 0); });
      op(gBadge, seg(t, B[3] + 2.2, B[3] + 2.7));
    }

    function render(t) {
      const st = stageAt(B, t); ui.setStep(st); ui.setCap(NAMES[mode][st], CAP[mode][st]);
      if (mode === "cyto") renderCyto(t); else renderRec(t);
    }
    return { root, tp, render };
  }

  /* =====================================================================
     8. Type III hypersensitivity: immune complexes (serum sickness) vs fixed antigen (type II comparison)
     ===================================================================== */
  function typeThree(root) {
    const NAMES = {
      ic: ["Soluble antigen", "IgG made (~1 wk)", "Immune complexes", "Deposit + complement", "Neutrophils", "Systemic disease"],
      fix: ["Fixed antigen", "IgG in blood", "Binds in place", "Complement", "Neutrophils", "Localized disease"]
    };
    const ui = shell(root, {
      steps: NAMES.ic, clickSteps: true, dur: 20, loop: true,
      legend: `<span><svg width="14" height="14" viewBox="-7 -7 14 14"><path d="${DIA}" class="ag"/></svg> antigen</span>
               <span><svg width="16" height="18" viewBox="-10 -13 20 28"><path d="M0,1 L0,13 M0,1 L-7,-8 M0,1 L7,-8" class="abs c-igg"/></svg> IgG</span>
               <span><svg width="12" height="12" viewBox="-6 -6 12 12"><path d="${TRI}" class="c5a"/></svg> C3a / C5a</span>
               <span><svg width="16" height="16" viewBox="-9 -9 18 18"><circle r="8" class="neut"/></svg> neutrophil</span>
               <span><svg width="12" height="12" viewBox="-6 -6 12 12"><circle r="3" class="enz"/></svg> enzymes</span>`
    });
    let mode = "ic";
    const tp = ui.tp, svg = ui.svg;
    const B = bounds([2.5, 3, 2.8, 3.4, 4.6, 3.7]), END = B[6];
    ui.onStep = i => { tp.t = B[i] + .01; };
    // vessel + tissue
    S("rect", { x: 10, y: 10, width: 560, height: 172, rx: 10, class: "blood" }, svg);
    S("rect", { x: 10, y: 182, width: 560, height: 11, class: "endo2" }, svg);
    S("path", { d: "M10,197 L570,197", class: "bm" }, svg);
    S("rect", { x: 10, y: 200, width: 560, height: 112, rx: 8, class: "tissuebox" }, svg);
    T(svg, 22, 30, "Blood", "lab small");
    T(svg, 562, 216, "Vessel wall", "lab small", "end");
    T(svg, 22, 302, "Tissue", "lab small");
    const DX = [110, 230, 350, 470];
    // free antigens + antibodies (each complex k uses antigens 2k, 2k+1 and antibodies 2k, 2k+1)
    let seed = 5; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const ags = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x0: 40 + i * 64 + rnd() * 20, y0: 60 + rnd() * 80, ph: rnd() * 6, el: S("path", { d: DIA, class: "ag" }, svg) }));
    const abs = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x0: 70 + ((i * 3) % 8) * 60 + rnd() * 16, y0: 56 + rnd() * 90, r0: rnd() * 360, ph: rnd() * 6, g: ab(svg, "c-igg") }));
    const fixAg = DX.map(x => [x - 10, x + 10].map(ax => S("path", { d: DIA, class: "ag", transform: `translate(${ax},197) scale(.8)` }, svg)));
    const freeLab = T(svg, 290, 30, "", "lab small", "middle");
    const c5 = [];
    DX.forEach((x, k) => [0, 1, 2].forEach(j => c5.push({ x, k, a: (-30 + j * 60) * Math.PI / 180 + Math.PI / 2, d: j * .4, el: S("path", { d: TRI, class: "c5a" }, svg) })));
    const neuts = DX.map((x, k) => ({ x, k, g: neutrophil(svg) }));
    const enz = [];
    DX.forEach((x, k) => [0, 1, 2].forEach(j => enz.push({ x, k, j, el: S("circle", { r: 3, class: "enz" }, svg) })));
    const cracks = DX.map(x => S("path", { d: `M${x - 18},186 L${x - 8},196 L${x - 2},188 L${x + 8},198 L${x + 16},189`, class: "crack" }, svg));
    const neutLab = T(svg, 70, 262, "Neutrophils", "lab small", "middle");
    // sites panel
    S("rect", { x: 586, y: 10, width: 204, height: 302, rx: 10, class: "panel" }, svg);
    const dayLab = T(svg, 688, 40, "", "lab ink", "middle");
    T(svg, 688, 64, "Where damage shows", "lab small", "middle");
    const SITES = ["Vessels: vasculitis", "Glomeruli: nephritis", "Joints: arthritis", "Skin: rash", "Fever"];
    const sites = SITES.map((s, i) => { const y = 98 + i * 38; const d = S("circle", { cx: 608, cy: y - 4, r: 8, class: "sitedot" }, svg); T(svg, 624, y, s, "lab small"); return d; });
    const sBadge = T(svg, 688, 298, "", "lab", "middle");
    // serum-sickness course chart
    const chart = S("g", {}, svg);
    S("rect", { x: 10, y: 322, width: 780, height: 90, rx: 10, class: "panel" }, chart);
    T(chart, 24, 342, "Serum sickness course", "lab ink small");
    T(chart, 200, 342, "horse antigen", "lab small k-ag");
    T(chart, 300, 342, "anti-horse IgG", "lab small k-igg");
    T(chart, 410, 342, "symptoms", "lab small k-sym");
    const X0 = 40, XD = 52, Y0 = 396, YH = 42, dx = d => X0 + d * XD;
    S("path", { d: `M${X0},${Y0} L${dx(14)},${Y0}`, class: "axis" }, chart);
    [0, 7, 14].forEach(d => T(chart, dx(d) + (d ? 0 : 2), 408, "day " + d, "lab small", d === 14 ? "end" : d ? "middle" : "start"));
    const band = S("rect", { x: dx(8), y: Y0 - YH, width: dx(13) - dx(8), height: YH, class: "symband" }, chart);
    const cAg = S("path", { class: "cv cv-ag" }, chart), cIg = S("path", { class: "cv cv-igg" }, chart);
    const mark = S("path", { class: "leader" }, chart);
    const fixNote = T(svg, 400, 372, "No circulating complexes: damage stays where the antigen is", "lab", "middle");
    const agF = d => d < 7 ? 1 - .04 * d : .72 * Math.exp(-(d - 7) * .6);
    const igF = d => d < 5.5 ? 0 : 1 - Math.exp(-(d - 5.5) * .45);
    const curve = (f, d) => { let s = ""; for (let x = 0; x <= d + 1e-6; x += .25) s += (s ? " L" : "M") + dx(x).toFixed(1) + "," + (Y0 - f(x) * YH).toFixed(1); return s || "M0,0"; };
    const dayAt = t => { const K = [[B[0], 0], [B[1], 1], [B[2], 7], [B[3], 8], [B[5], 11], [END, 14]]; for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) return lerp(K[i][1], K[i + 1][1], (t - K[i][0]) / (K[i + 1][0] - K[i][0])); return 14; };
    const setMode = v => { mode = v; renameSteps(ui, NAMES[v]); chart.style.display = v === "ic" ? "" : "none"; fixNote.style.display = v === "fix" ? "" : "none"; fixAg.flat().forEach(e => e.style.display = v === "fix" ? "" : "none"); };
    switchCtl(ui.ctrls, "Antigen", [["ic", "Soluble → immune complexes (type III)"], ["fix", "Fixed in tissue (type II, compare)"]], v => { setMode(v); tp.reset(); });
    setMode("ic");

    const CAP = {
      ic: [
        "Type III starts with a soluble antigen. In acute serum sickness, a large dose of foreign protein (horse antivenom) circulates in the blood.",
        "About a week later, IgG against the horse proteins appears. That delay is the time needed for an IgG-switched response.",
        "IgG binds the free antigen to form antibody–antigen lattices: immune complexes, floating in the blood.",
        "Complexes deposit mainly in small vessel walls and activate complement. C3a and C5a are released at each deposit.",
        "C5a and Fc receptor binding recruit neutrophils. Their enzymes damage the vessel wall: vasculitis.",
        "Complexes deposit wherever blood flows, so disease is systemic: vasculitis, nephritis, arthritis, rash, fever. It resolves once the antigen is cleared."],
      fix: [
        "For comparison, in type II the antigen is fixed in the tissue itself, here in the vessel wall's matrix. Nothing antigenic circulates.",
        "IgG specific for that fixed antigen circulates in the blood.",
        "The antibody leaves the blood and binds the antigen in place. No complexes form in the circulation.",
        "Bound IgG activates complement right there, releasing C3a and C5a.",
        "Neutrophils are recruited and damage the tissue, the same effector steps as type III.",
        "Damage is limited to the tissue that carries the antigen, so type II disease is usually localized; type III is usually systemic."]
    };
    // complex lattice offsets: [antigen a, antigen b, antibody up, antibody down]
    const OFF = [{ x: -10, y: -12 }, { x: 10, y: -12 }, { x: 0, y: 0, r: 0 }, { x: 0, y: -24, r: 180 }];

    function render(t) {
      const IC = mode === "ic";
      const st = stageAt(B, t); ui.setStep(st); ui.setCap(NAMES[mode][st], CAP[mode][st]);
      const day = dayAt(t);
      dayLab.textContent = IC ? "Day " + Math.floor(day) + " after injection" : "Antigen fixed in tissue";
      // antigens: free (ic) or hidden (fix)
      ags.forEach((a, i) => {
        const k = i >> 1, fx = a.x0 + 24 * Math.sin(t * .7 + a.ph), fy = a.y0 + 10 * Math.sin(t * 1.1 + a.ph);
        const fC = ease(seg(t, B[2] + k * .3, B[2] + k * .3 + 1.5)), fD = ease(seg(t, B[3] + k * .35, B[3] + k * .35 + 1.6));
        const cx = DX[k], cy = lerp(98, 180, fD), o = OFF[i & 1];
        tr(a.el, lerp(fx, cx + o.x * .8, fC), lerp(fy, cy + o.y * .8, fC), (1 - fC) * t * 40, .9);
        op(a.el, IC ? seg(t, 0, .5) : 0);
      });
      fixAg.forEach((p, k) => p.forEach((e, j) => { op(e, IC ? 0 : 1); e.setAttribute("transform", `translate(${DX[k] + (j ? 10 : -10)},197) scale(${(.8 + .25 * Math.max(0, Math.sin(t * 4 - k)) * (1 - seg(t, B[1], B[1] + .5))).toFixed(3)})`); }));
      abs.forEach((a, i) => {
        const k = i >> 1, fx = a.x0 + 22 * Math.sin(t * .6 + a.ph), fy = a.y0 + 12 * Math.sin(t * .9 + a.ph), fr = a.r0 + t * 25;
        const o0 = seg(t, B[1] + .3 + i * .2, B[1] + .9 + i * .2);
        if (IC) {
          const fC = ease(seg(t, B[2] + k * .3, B[2] + k * .3 + 1.5)), fD = ease(seg(t, B[3] + k * .35, B[3] + k * .35 + 1.6));
          const cx = DX[k], cy = lerp(98, 180, fD), o = OFF[2 + (i & 1)];
          tr(a.g, lerp(fx, cx + o.x * .8, fC), lerp(fy, cy + o.y * .8, fC), lerp(fr % 360, o.r, fC), lerp(1, .8, fC)); op(a.g, o0);
        } else if (i % 2 === 0) {
          const fB = ease(seg(t, B[2] + k * .3, B[2] + k * .3 + 1.6));
          tr(a.g, lerp(fx, DX[k], fB), lerp(fy, 185, fB), lerp(fr % 360, 180, fB)); op(a.g, o0);
        } else { tr(a.g, fx, fy, fr); op(a.g, o0 * (1 - seg(t, B[3], B[3] + 1))); }
      });
      freeLab.textContent = IC ? (st < 2 ? "Free antigen in blood" : st === 2 ? "Immune complexes form in blood" : "") : (st === 0 ? "Antigen fixed in the vessel wall" : st === 1 ? "IgG in blood" : st === 2 ? "IgG binds the fixed antigen" : "");
      op(freeLab, st < 3 ? 1 : 0);
      // complement at each site
      const cStart = k => IC ? B[3] + k * .35 + 1.4 : B[3] + k * .3;
      c5.forEach(c => { const t0 = cStart(c.k) + c.d, f = t < t0 ? 0 : ((t - t0) / 1.6) % 1; const r = lerp(8, 46, f);
        tr(c.el, c.x + Math.cos(c.a) * r * 1.3, 196 + Math.sin(c.a) * r, f * 140); op(c.el, t < t0 ? 0 : seg(f, 0, .1) * (1 - seg(f, .7, 1)) * (1 - seg(t, B[5] + .5, B[5] + 1))); });
      // neutrophils: roll in the lumen, cross the wall, release enzymes
      neuts.forEach(n => {
        const t0 = B[4] + n.k * .35, f1 = ease(seg(t, t0, t0 + 1.4)), f2 = ease(seg(t, t0 + 1.4, t0 + 2.2));
        const x = lerp(-30, n.x + 30, f1), y = lerp(150, 236, f2);
        tr(n.g, x, y, 0, 1 - .25 * Math.sin(f2 * Math.PI)); op(n.g, seg(t, t0, t0 + .3));
      });
      enz.forEach(e => { const t0 = B[4] + e.k * .35 + 2.2 + e.j * .25, f = t < t0 ? 0 : ((t - t0) / 1.1) % 1;
        e.el.setAttribute("cx", lerp(e.x + 24, e.x + 4 + e.j * 4, f)); e.el.setAttribute("cy", lerp(224, 200, f)); op(e.el, t < t0 ? 0 : seg(f, 0, .1) * (1 - seg(f, .8, 1))); });
      cracks.forEach((c, k) => draw(c, seg(t, B[4] + k * .35 + 2.6, B[4] + k * .35 + 3.4)));
      op(neutLab, seg(t, B[4] + .4, B[4] + .8));
      // sites
      sites.forEach((d, i) => d.classList.toggle("on", IC ? t > B[5] + i * .45 : (i === 0 && t > B[5])));
      sBadge.textContent = IC ? "Systemic" : "Localized"; sBadge.classList.toggle("badtxt", IC); op(sBadge, seg(t, B[5] + .4, B[5] + .9));
      // chart
      if (IC) {
        cAg.setAttribute("d", curve(agF, day)); cIg.setAttribute("d", curve(igF, day));
        band.setAttribute("width", Math.max(0, dx(Math.min(day, 13)) - dx(8)).toFixed(1)); op(band, day > 8 ? 1 : 0);
        mark.setAttribute("d", `M${dx(day).toFixed(1)},${Y0 - YH - 2} L${dx(day).toFixed(1)},${Y0}`);
      }
    }
    return { root, tp, render };
  }

  /* =====================================================================
     9. Type IV hypersensitivity: CD4 Th1 → M1 macrophage (DTH) vs CD8 CTL direct killing
     ===================================================================== */
  function typeFour(root) {
    const NAMES = {
      cd4: ["APC presents", "Th1 → IFN-γ", "M1 macrophage", "Tissue injury", "Peaks 24–72 h"],
      cd8: ["Antigen on MHC I", "CTL recognizes", "Perforin & granzymes", "Target cells die", "Insulin falls"]
    };
    const ui = shell(root, {
      steps: NAMES.cd4, clickSteps: true, dur: 15, loop: true,
      legend: `<span><i class="swatch" style="background:var(--t)"></i> T cell</span>
               <span data-m="cd4"><i class="swatch" style="background:var(--apc)"></i> APC</span>
               <span data-m="cd4"><svg width="12" height="12" viewBox="-6 -6 12 12"><circle r="4" class="ifng"/></svg> IFN-γ</span>
               <span data-m="cd4"><svg width="12" height="12" viewBox="-6 -6 12 12"><circle r="4" class="ck"/></svg> inflammatory cytokines</span>
               <span data-m="cd4"><i class="swatch" style="background:var(--e)"></i> macrophage</span>
               <span data-m="cd8"><i class="swatch" style="background:var(--a)"></i> MHC I + peptide</span>
               <span data-m="cd8"><svg width="12" height="12" viewBox="-6 -6 12 12"><circle r="3" class="perf"/></svg> perforin, granzymes</span>`
    });
    let mode = "cd4";
    const tp = ui.tp, svg = ui.svg, legEl = ui.card.querySelector(".anim-legend");
    const B = bounds([3, 2.8, 2.8, 3.2, 3.2]), END = B[5];
    ui.onStep = i => { tp.t = B[i] + .01; };
    S("rect", { x: 10, y: 10, width: 560, height: 400, rx: 10, class: "tissuebox" }, svg);
    const tTitle = T(svg, 290, 32, "", "lab ink small", "middle");
    // tissue cells
    const CX = [100, 190, 280, 370, 460], CY = 330;
    const cells = CX.map(x => { const g = S("g", {}, svg); const body = S("rect", { x: -36, y: -22, width: 72, height: 44, rx: 10, class: "tiss" }, g); S("circle", { r: 8, class: "nuc" }, g);
      const mhc = S("path", { d: "M-6,-22 L-6,-32 M6,-22 L6,-32", class: "mhc" }, g); const pep = S("path", { d: "M-5,-34 L0,-39 L5,-34 Z", class: "tra" }, g);
      const crack = S("path", { d: "M-22,-6 L-12,4 L-4,-4 L6,6 L16,-2", class: "crack" }, g);
      const blebs = [[-30, -18], [30, -16], [-28, 18], [28, 18]].map(([x, y]) => S("circle", { cx: x, cy: y, r: 5, class: "bleb" }, g));
      tr(g, x, CY); return { g, body, mhc, pep, crack, blebs }; });
    const cLab = T(svg, 280, 384, "", "lab small", "middle");
    // ---- CD4 path ----
    const g4 = S("g", {}, svg);
    const apc = S("g", {}, g4);
    ["M-20,-30 L-44,-62", "M-36,4 L-70,10", "M-16,32 L-34,62", "M8,-36 L14,-66"].forEach(d => S("path", { d, class: "dcproc" }, apc));
    S("circle", { r: 38, class: "apc" }, apc); S("circle", { cx: -8, cy: 4, r: 14, class: "nuc" }, apc);
    S("path", { d: "M38,-7 L52,-7 M38,7 L52,7", class: "mhc" }, apc); S("path", { d: "M52,-5 L60,0 L52,5 Z", class: "tra" }, apc);
    tr(apc, 120, 130);
    T(g4, 40, 56, "APC: antigen on MHC II", "lab small");
    const th1 = S("g", {}, g4); S("circle", { r: 30, class: "thcell" }, th1); const th1Nuc = S("circle", { cx: 6, r: 11, class: "nuc" }, th1);
    S("path", { d: "M-30,-6 L-40,-6 M-30,6 L-40,6", class: "tcrm" }, th1);
    const th1Lab = T(g4, 222, 182, "Th1 (CD4⁺)", "lab small", "middle");
    const mac = S("g", {}, g4);
    const macBody = S("path", { d: "M-40,4 C-44,-26 -18,-40 0,-38 C22,-42 44,-24 40,2 C44,28 20,38 0,36 C-24,40 -44,28 -40,4 Z", class: "macro" }, mac);
    S("circle", { cx: 10, cy: 6, r: 12, class: "nuc" }, mac);
    const macLab = T(g4, 420, 200, "", "lab small", "middle");
    const ifn = [0, 1, 2, 3, 4, 5].map(i => ({ d: i * .3, el: S("circle", { r: 4.5, class: "ifng" }, g4) }));
    const ifnLab = T(g4, 330, 100, "IFN-γ", "lab small", "middle");
    const cks = [];
    [2, 3, 4].forEach((c, j) => [0, 1, 2].forEach(k => cks.push({ c, d: j * .35 + k * .5, el: S("circle", { r: 4, class: "ck" }, g4) })));
    const ckLab = T(g4, 170, 250, "Inflammatory cytokines", "lab small", "middle");
    // ---- CD8 path ----
    const g8 = S("g", {}, svg);
    const ctls = [1, 3].map((c, j) => { const g = S("g", {}, g8); S("circle", { r: 26, class: "thcell" }, g); const nuc = S("circle", { cy: -4, r: 10, class: "nuc" }, g);
      S("path", { d: "M-6,26 L-6,34 M6,26 L6,34", class: "tcrm" }, g); return { c, j, g, nuc }; });
    const ctlLab = T(g8, 280, 236, "CD8⁺ CTLs", "lab small", "middle");
    const perf = [];
    ctls.forEach(c => [0, 1, 2, 3].forEach(k => perf.push({ c: c.c, j: c.j, k, el: S("circle", { r: 3, class: "perf" }, g8) })));
    const perfLab = T(g8, 280, 276, "Perforin, granzymes", "lab small", "middle");
    // ---- right panel ----
    S("rect", { x: 586, y: 10, width: 204, height: 400, rx: 10, class: "panel" }, svg);
    const p4 = S("g", {}, svg), p8 = S("g", {}, svg);
    const hrLab = T(p4, 688, 40, "", "lab ink", "middle");
    T(p4, 688, 62, "Swelling at the site", "lab small", "middle");
    const HX = h => 604 + h * 2.3, HY0 = 330, HH = 170;
    S("path", { d: `M604,${HY0} L${HX(72)},${HY0}`, class: "axis" }, p4);
    [0, 24, 48, 72].forEach(h => { S("path", { d: `M${HX(h)},${HY0} L${HX(h)},${HY0 + 5}`, class: "axis" }, p4); T(p4, HX(h), 348, h ? h + " h" : "0", "lab small", "middle"); });
    S("path", { d: `M${HX(0)},${HY0} L${HX(.3)},${HY0 - 120} L${HX(3)},${HY0 - 8} L${HX(72)},${HY0}`, class: "cv ghostcv" }, p4);
    T(p4, 688, 86, "Dashed: type I (minutes)", "lab small", "middle");
    const dth = S("path", { class: "curve" }, p4);
    const dthLab = T(p4, HX(70), HY0 - HH - 14, "Type IV: 24–72 h", "lab small", "end");
    const sw = h => { const f = clamp((h - 10) / 40); return f * f * (3 - 2 * f); };
    const hrAt = t => { const K = [0, 6, 12, 24, 48, 72]; const i = stageAt(B, t); return lerp(K[i], K[i + 1], seg(t, B[i], B[i + 1])); };
    T(p8, 688, 40, "Islet output", "lab ink", "middle");
    const insBadge = T(p8, 688, 64, "Insulin deficiency", "lab small badtxt", "middle");
    S("path", { d: "M612,330 L766,330", class: "axis" }, p8);
    const vb = [["β cells", 646], ["Insulin", 730]].map(([n, x]) => { T(p8, x, 348, n, "lab small", "middle"); return S("rect", { x: x - 22, width: 44, rx: 5, class: "vbar" }, p8); });

    const setMode = v => { mode = v; renameSteps(ui, NAMES[v]); showFor(legEl, v);
      g4.style.display = p4.style.display = v === "cd4" ? "" : "none"; g8.style.display = p8.style.display = v === "cd8" ? "" : "none";
      tTitle.textContent = v === "cd4" ? "Skin: contact dermatitis (re-exposure)" : "Pancreatic islet: type 1A diabetes";
      cLab.textContent = v === "cd4" ? "Skin cells" : "Islet β cells"; };
    switchCtl(ui.ctrls, "Effector T cell", [["cd4", "CD4⁺ Th1 (cytokines, macrophages)"], ["cd8", "CD8⁺ CTL (direct killing)"]], v => { setMode(v); tp.reset(); });
    setMode("cd4");

    const CAP = {
      cd4: [
        "Type IV is T cell-mediated. On re-exposure to the sensitizing chemical, an APC in the skin presents the antigen on MHC II to an effector Th1 cell.",
        "The activated Th1 cell secretes IFN-γ (Th17 cells can drive similar reactions).",
        "IFN-γ classically activates macrophages (M1). They make inflammatory cytokines and turn on intracellular killing.",
        "Tissue injury comes from the activated macrophages and other inflammatory cells, not from the T cell itself: red, swollen, itchy skin.",
        "Recruiting and activating cells takes time, so the response is fully developed only after 24–72 hours: delayed-type hypersensitivity."],
      cd8: [
        "Here the T cells are the killers. Islet β cells display a self peptide on MHC I.",
        "Autoreactive CD8⁺ CTLs recognize the peptide–MHC I with their TCR and CD8 and attach to the β cell.",
        "The CTL releases perforin and granzymes directly onto its target.",
        "The β cells die by apoptosis. In type 1A diabetes CTLs are the ultimate effectors, even though islet autoantibodies are also present.",
        "As β cells are lost, insulin falls to an absolute deficiency, causing persistent hyperglycemia."]
    };

    function render(t) {
      const C4 = mode === "cd4";
      const st = stageAt(B, t); ui.setStep(st); ui.setCap(NAMES[mode][st], CAP[mode][st]);
      if (C4) {
        const f1 = ease(seg(t, .3, 2));
        tr(th1, lerp(520, 222, f1), 130); op(th1, seg(t, .3, .6)); th1Nuc.classList.toggle("lit", t > 2.2);
        op(th1Lab, seg(t, 1.6, 2));
        const fm = ease(seg(t, B[1], B[1] + 1.2)), act = seg(t, B[2], B[2] + 1);
        tr(mac, lerp(640, 430, fm), 136, 0, 1 + .18 * act); op(mac, seg(t, B[1], B[1] + .3));
        macBody.classList.toggle("m1", t > B[2] + .3);
        macLab.textContent = t > B[2] + .3 ? "M1 macrophage" : "Macrophage"; op(macLab, seg(t, B[1] + .8, B[1] + 1.2));
        ifn.forEach(c => { const t0 = B[1] + .6 + c.d, f = t < t0 ? 0 : ((t - t0) / 1.2) % 1; const p = cubic({ x: 252, y: 124 }, { x: 300, y: 96 }, { x: 350, y: 110 }, { x: 396, y: 126 }, f);
          c.el.setAttribute("cx", p.x); c.el.setAttribute("cy", p.y); op(c.el, t < t0 ? 0 : seg(f, 0, .1) * (1 - seg(f, .8, 1)) * (1 - seg(t, B[3], B[3] + .5))); });
        op(ifnLab, seg(t, B[1] + .5, B[1] + .9) * (1 - seg(t, B[3], B[3] + .4)));
        cks.forEach(c => { const t0 = B[2] + 1 + c.d, f = t < t0 ? 0 : ((t - t0) / 1.4) % 1; const p = cubic({ x: 472, y: 160 }, { x: 510, y: 222 }, { x: CX[c.c], y: 250 }, { x: CX[c.c], y: CY - 26 }, f);
          c.el.setAttribute("cx", p.x); c.el.setAttribute("cy", p.y); op(c.el, t < t0 ? 0 : seg(f, 0, .1) * (1 - seg(f, .8, 1))); });
        op(ckLab, seg(t, B[2] + 1.2, B[2] + 1.6));
        cells.forEach((c, i) => {
          const hit = i >= 2, fd = hit ? seg(t, B[3] + .4 + (i - 2) * .5, B[3] + 1.6 + (i - 2) * .5) : 0;
          c.body.classList.toggle("dying", fd > .5); draw(c.crack, fd); op(c.crack, fd > 0 ? 1 : 0);
          c.blebs.forEach(b => op(b, 0)); op(c.mhc, 0); op(c.pep, 0); tr(c.g, CX[i], CY, 0, 1 + .08 * fd); op(c.g, 1);
        });
        const h = hrAt(t);
        hrLab.textContent = Math.round(h) + " h after contact";
        let d = ""; for (let x = 0; x <= h + 1e-6; x += 1) d += (d ? " L" : "M") + HX(x).toFixed(1) + "," + (HY0 - sw(x) * HH).toFixed(1);
        dth.setAttribute("d", d || "M0,0"); op(dthLab, seg(h, 30, 40));
      } else {
        ctls.forEach(c => {
          const t0 = .6 + c.j * .5, f = ease(seg(t, t0, t0 + 1.8));
          const tx = CX[c.c], ty = CY - 22 - 38;
          tr(c.g, lerp(540, tx, f), lerp(40, ty, f)); op(c.g, seg(t, t0, t0 + .3));
          c.nuc.classList.toggle("lit", t > B[1] + .6 + c.j * .3);
          if (t > B[3] + 1.8) { const fo = ease(seg(t, B[3] + 1.8, B[3] + 3)); tr(c.g, tx + 30 * fo, ty - 50 * fo); }
        });
        op(ctlLab, seg(t, B[1] + .2, B[1] + .6) * (1 - seg(t, B[3] + 1.8, B[3] + 2.2)));
        perf.forEach(p => { const t0 = B[2] + .3 + p.j * .3 + p.k * .35, f = t < t0 ? 0 : ((t - t0) / .9) % 1;
          p.el.setAttribute("cx", CX[p.c] - 6 + (p.k % 2) * 12); p.el.setAttribute("cy", lerp(CY - 28, CY - 8, f));
          op(p.el, t < t0 || t > B[3] + 1 ? 0 : seg(f, 0, .1) * (1 - seg(f, .8, 1))); });
        op(perfLab, seg(t, B[2] + .3, B[2] + .7) * (1 - seg(t, B[3] + .6, B[3] + 1)));
        cells.forEach((c, i) => {
          const tgt = i === 1 || i === 3, fd = tgt ? seg(t, B[3] + .2, B[3] + 1.8) : 0;
          c.body.classList.toggle("dying", fd > .1); op(c.crack, 0);
          c.blebs.forEach((b, k) => op(b, seg(fd, .1 + k * .1, .3 + k * .1) * (1 - seg(fd, .85, 1))));
          op(c.mhc, seg(t, .1, .5)); op(c.pep, seg(t, .1, .5));
          tr(c.g, CX[i], CY, 0, 1 - .35 * seg(fd, .5, 1)); op(c.g, 1 - .8 * seg(fd, .6, 1));
        });
        const loss = ease(seg(t, B[3] + .6, B[4] + 1.5));
        vb.forEach((r, i) => { const v = 1 - (i ? .7 : .55) * loss, hh = 200 * v; r.setAttribute("y", 330 - hh); r.setAttribute("height", hh); r.classList.toggle("low", v < .6); });
        op(insBadge, seg(t, B[4], B[4] + .5));
      }
    }
    return { root, tp, render };
  }

  /* ---------- loop ---------- */
  const scenes = [];
  let last = 0;
  function loop(ts) {
    const dt = last ? Math.min(.05, (ts - last) / 1000) : 0; last = ts;
    for (const s of scenes) if (s.root.offsetParent !== null) { s.tp.advance(dt); s.render(s.tp.t); s.tp.sync(); }
    requestAnimationFrame(loop);
  }
  function init() {
    const m = { "m-x-fcrn": fcrn, "m-x-aire": aire, "m-x-type1": typeOne, "m-x-cd40": cd40, "m-x-gc": gc, "m-x-syn": synapse, "m-x-type2": typeTwo, "m-x-type3": typeThree, "m-x-type4": typeFour };
    for (const id in m) { const el = document.getElementById(id); if (el) scenes.push(m[id](el)); }
    requestAnimationFrame(loop);
  }
  return { init };
})();
