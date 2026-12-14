/* =====================================================================
   CYTOKINE MATCH — edit or append cytokines here.
   { name, func: what it does, source: main cell source }
   ===================================================================== */
const CYTOKINES = [
  { name: "IL-2",  func: "T cell growth factor: drives clonal proliferation through the high-affinity (αβγ) IL-2R; Tregs consume it and depend on it for survival", source: "Activated T cells (autocrine); CD4 helpers for CD8 cells" },
  { name: "IL-4",  func: "Drives Th2 differentiation; switches B cells to IgE; inhibits Th1/Th17", source: "Th2 cells, mast cells, eosinophils" },
  { name: "IL-5",  func: "Recruits and activates eosinophils against helminths", source: "Th2 cells" },
  { name: "IL-13", func: "Increases goblet-cell mucus and smooth-muscle contraction; with IL-4, drives M2 macrophages and IgE", source: "Th2 cells" },
  { name: "IL-12", func: "Drives naive CD4 cells to Th1 and enhances CD8 differentiation", source: "Dendritic cells and macrophages" },
  { name: "IFN-γ", func: "Classical (M1) macrophage activation; reinforces Th1 and inhibits Th2/Th17", source: "Th1 cells and NK cells" },
  { name: "TNF",   func: "Activates neutrophils and promotes inflammation", source: "Th1 cells and activated macrophages" },
  { name: "IL-6",  func: "With TGF-β, converts naive CD4 cells into Th17 cells", source: "Dendritic cells (bacterial/fungal infection)" },
  { name: "IL-23", func: "Sustains and expands Th17 cells", source: "Activated dendritic cells" },
  { name: "TGF-β", func: "Directs B cell switching to IgA; generates inducible Tregs when no pro-inflammatory cytokine is present, but Th17 when IL-6 or IL-1 is", source: "Many cell types (mucosal signals); Tregs" },
  { name: "IL-17", func: "Makes epithelium and phagocytes release inflammatory cytokines and neutrophil-attracting chemokines", source: "Th17 cells" },
  { name: "IL-22", func: "Increases antimicrobial peptides and tight junction proteins in mucosal epithelium", source: "Th17 cells" },
  { name: "IL-21", func: "Essential for germinal center development; directs switching to IgG1/IgG3", source: "T follicular helper (Tfh) cells" },
  { name: "IL-10", func: "Immunosuppressive: one of the inhibitory cytokines Tregs use to shut down self-reactive responses", source: "Regulatory T cells; macrophages" },
  { name: "IL-35", func: "Immunosuppressive cytokine contributing to Treg-mediated suppression", source: "Regulatory T cells" },
  { name: "IL-7",  func: "Maintains memory T cells (anti-apoptotic proteins, slow homeostatic proliferation)", source: "Stromal cells (e.g., thymus)" }
];

/* =====================================================================
   FC RECEPTORS & TRANSPORT — Effector Mechanisms lecture (LO1, LO3, LO4, LO5).
   { name, dist: main cells/tissue, func: effector function }
   NK ADCC uses FcγRIIIA (CD16), as in the Effector lecture and transcript.
   ===================================================================== */
const FCRS = [
  { name: "FcγRI (CD64)", dist: "Phagocytes: macrophages and neutrophils", func: "High-affinity receptor for IgG1/IgG3 on opsonized microbes: triggers phagocytosis and activates the cell (ROS, nitric oxide, lysosomal enzymes)" },
  { name: "FcγRIIB (CD32)", dist: "B cells; also dendritic cells, neutrophils, macrophages and mast cells", func: "Inhibitory: antigen–antibody complexes binding it shut down further antibody production (feedback inhibition); anti-inflammatory on myeloid cells" },
  { name: "FcγRIIIA (CD16)", dist: "NK cells (CD16 is an NK cell marker)", func: "ADCC: recognizes IgG on an antibody-coated target cell and releases perforin and granzymes to kill it" },
  { name: "FcεRI", dist: "Mast cells, basophils and eosinophils", func: "High-affinity IgE receptor: cross-linking by antigen triggers degranulation (allergic reactions; with IL-5, eosinophil killing of helminths)" },
  { name: "FcRn", dist: "Placental syncytiotrophoblast; endosomes of endothelial cells and phagocytes", func: "Binds IgG Fc at acidic endosomal pH and releases it at pH > 7, rescuing IgG from degradation (~21-day half-life) and carrying maternal IgG to the fetus" },
  { name: "pIgR", dist: "Basolateral surface of mucosal epithelial cells (gut, airways, mammary gland)", func: "Transcytosis of dimeric (J-chain) IgA to the luminal surface and into breast milk" }
];

/* =====================================================================
   DISORDERS & TOLERANCE GENES — Hypersensitivity (LO1, LO4–LO6) and
   Tolerance & Autoimmunity (LO1, LO3, LO4) lectures; Rh case from the
   Hypersensitivity review handout.
   { name, type: hypersensitivity type or tolerance defect, mech: mechanism }
   ===================================================================== */
const DISORDERS = [
  { name: "AIRE mutation (APECED)", type: "Central T cell tolerance defect: failed negative selection in the thymus", mech: "Medullary thymic epithelial cells cannot express tissue-restricted antigens, so self-reactive thymocytes escape and attack several endocrine organs" },
  { name: "FoxP3 mutation (IPEX)", type: "Peripheral T cell tolerance defect: loss of regulatory T cells", mech: "X-linked loss of function in the transcription factor that makes CD4+CD25-high cells suppressive: immunodysregulation, polyendocrinopathy, enteropathy" },
  { name: "Graves' disease", type: "Type II hypersensitivity: antibody-mediated, non-cytotoxic (receptor dysfunction)", mech: "IgG against the TSH receptor stimulates it with no TSH present, causing excess thyroid hormone" },
  { name: "Myasthenia gravis", type: "Type II hypersensitivity: antibody-mediated, non-cytotoxic (receptor dysfunction)", mech: "Autoantibodies block the acetylcholine receptor, so the postsynaptic membrane fails to depolarize: weakness that worsens through the day" },
  { name: "Pernicious anemia", type: "Type II hypersensitivity: antibody-mediated, non-cytotoxic (receptor dysfunction)", mech: "Antibodies bind intrinsic factor and block vitamin B12 absorption, impairing hematopoiesis" },
  { name: "Rh hemolytic disease of the fetus", type: "Type II hypersensitivity: antibody-mediated, cytotoxic (cell destruction)", mech: "Maternal anti-D IgG crosses the placenta via FcRn and destroys Rh-positive fetal red cells: anemia and hydrops fetalis" },
  { name: "Acute serum sickness", type: "Type III hypersensitivity: immune complex-mediated", mech: "About a week after foreign (horse) serum, IgG–antigen complexes deposit in vessels, joints and glomeruli; self-limiting as antigen is cleared" },
  { name: "Contact dermatitis", type: "Type IV hypersensitivity: delayed-type, T cell-mediated", mech: "Th1 cytokines (IFN-γ) and M1 macrophages inflame the skin where the antigen touched it, peaking 24–72 hours later" },
  { name: "Type 1A diabetes", type: "Type IV hypersensitivity: delayed-type, T cell-mediated", mech: "Islet autoantibodies are present, but autoreactive CD8+ cytotoxic T cells destroy pancreatic β cells, causing absolute insulin deficiency" },
  { name: "Rheumatic fever", type: "Infection-triggered autoimmunity: molecular mimicry", mech: "Responses to a Streptococcus pyogenes cell-wall protein cross-react with human cardiac myosin, causing carditis" }
];

/* Deck settings. Cytokines keep their original modes and round sizes. */
const MATCH_DECKS = {
  cyto: { label: "Cytokines", title: "Cytokine Match", noun: "cytokine", items: () => CYTOKINES,
          modes: [["func", "Function"], ["source", "Source cell"]], sizes: [["6", "6"], ["10", "10"], ["all", "All 16"]],
          ref: "Reference: all cytokines", cols: [["name", "Cytokine"], ["func", "Main function"], ["source", "Main source"]] },
  fcr:  { label: "Fc receptors & transport", title: "Fc Receptor Match", noun: "receptor", items: () => FCRS,
          modes: [["dist", "Cells / tissue"], ["func", "Effector function"]], sizes: [["all", "All 6"]],
          ref: "Reference: Fc receptors and transport receptors", cols: [["name", "Receptor"], ["dist", "Main cells / tissue"], ["func", "Effector function"]] },
  dis:  { label: "Disorders & tolerance genes", title: "Disorder Match", noun: "disorder", items: () => DISORDERS,
          modes: [["type", "HS type / tolerance defect"], ["mech", "Mechanism"]], sizes: [["6", "6"], ["all", "All 10"]],
          ref: "Reference: disorders and tolerance genes", cols: [["name", "Disorder / gene"], ["type", "HS type / tolerance defect"], ["mech", "Mechanism"]] }
};

const Match = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const st = { deck: "cyto", mode: "func", size: "6", left: [], right: [], sel: null, done: {}, misses: 0, revealed: false };

  function newRound() {
    const items = MATCH_DECKS[st.deck].items();
    const n = st.size === "all" ? items.length : +st.size;
    const pick = shuffle(items).slice(0, n);
    st.left = shuffle(pick.map(c => c.name));
    // de-duplicate right-hand text (several cytokines can share a source)
    st.right = shuffle([...new Set(pick.map(c => c[st.mode]))]);
    st.pick = pick; st.sel = null; st.done = {}; st.misses = 0; st.revealed = false;
    render();
  }
  const textOf = name => st.pick.find(c => c.name === name)[st.mode];

  function render() {
    const matched = Object.keys(st.done).length, total = st.left.length;
    $("mScore").textContent = `${matched}/${total} matched · ${st.misses} miss${st.misses === 1 ? "" : "es"}`;
    $("mProg").style.width = (matched / total * 100) + "%";
    const usedRight = new Set(Object.values(st.done));
    const allRightDone = t => st.left.filter(n => textOf(n) === t).every(n => st.done[n]);
    $("mLeft").innerHTML = st.left.map(n => `<button class="mitem ${st.done[n] ? "ok" : ""} ${st.sel === n ? "sel" : ""}" data-l="${esc(n)}" ${st.done[n] ? "disabled" : ""}><b>${esc(n)}</b></button>`).join("");
    $("mRight").innerHTML = st.right.map(t => {
      const owners = st.left.filter(n => st.done[n] && textOf(n) === t);
      const full = allRightDone(t);
      return `<button class="mitem r ${owners.length ? "ok" : ""}" data-r="${esc(t)}" ${full ? "disabled" : ""}>${owners.length ? `<span class="tag">${owners.map(esc).join(", ")}</span>` : ""}${esc(t)}</button>`;
    }).join("");
    $("mLeft").querySelectorAll("[data-l]").forEach(b => b.onclick = () => { st.sel = st.sel === b.dataset.l ? null : b.dataset.l; render(); });
    $("mRight").querySelectorAll("[data-r]").forEach(b => b.onclick = () => tryMatch(b));
    const fin = $("mDone");
    if (matched === total) {
      fin.style.display = "block";
      fin.className = "callout " + (st.revealed ? "" : st.misses === 0 ? "ok" : "warn");
      fin.innerHTML = st.revealed ? "Answers revealed. Hit <b>New round</b> to try again." : `<b>Round complete!</b> ${total} matched with ${st.misses} miss${st.misses === 1 ? "" : "es"}${st.misses === 0 ? " — perfect." : "."}`;
    } else fin.style.display = "none";
  }

  function tryMatch(btn) {
    if (!st.sel) { flash(btn, "hint"); return; }
    if (textOf(st.sel) === btn.dataset.r) { st.done[st.sel] = btn.dataset.r; st.sel = null; render(); }
    else { st.misses++; const l = $("mLeft").querySelector(`[data-l="${CSS.escape(st.sel)}"]`); flash(btn, "bad"); if (l) flash(l, "bad"); $("mScore").textContent = `${Object.keys(st.done).length}/${st.left.length} matched · ${st.misses} miss${st.misses === 1 ? "" : "es"}`; }
  }
  function flash(el, cls) { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 450); }

  const segBtns = (list, cur) => list.map(([v, l]) => `<button data-v="${esc(v)}" class="${v === cur ? "on" : ""}">${esc(l)}</button>`).join("");
  function setDeck(key) {
    const d = MATCH_DECKS[key];
    st.deck = key; st.mode = d.modes[0][0]; st.size = d.sizes[0][0];
    document.querySelectorAll("#mDeck button").forEach(x => x.classList.toggle("on", x.dataset.v === key));
    $("mMode").innerHTML = segBtns(d.modes, st.mode);
    $("mSize").innerHTML = segBtns(d.sizes, st.size);
    $("mTitle").textContent = d.title;
    $("mNoun").textContent = d.noun;
    $("mRefTitle").textContent = d.ref;
    $("mTable").innerHTML = `<tr>${d.cols.map(c => `<th>${esc(c[1])}</th>`).join("")}</tr>` +
      d.items().map(it => `<tr>${d.cols.map((c, i) => `<td>${i ? esc(it[c[0]]) : `<b>${esc(it[c[0]])}</b>`}</td>`).join("")}</tr>`).join("");
    newRound();
  }

  function init() {
    // delegated, so the per-deck buttons can be rebuilt
    const segs = (sel, key) => $(sel).addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      st[key] = b.dataset.v; $(sel).querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); newRound();
    });
    segs("mMode", "mode"); segs("mSize", "size");
    $("mDeck").innerHTML = segBtns(Object.entries(MATCH_DECKS).map(([k, d]) => [k, d.label]), st.deck);
    $("mDeck").addEventListener("click", e => { const b = e.target.closest("button"); if (b && b.dataset.v !== st.deck) setDeck(b.dataset.v); });
    $("mNew").onclick = newRound;
    $("mReveal").onclick = () => { st.left.forEach(n => { if (!st.done[n]) st.done[n] = textOf(n); }); st.revealed = true; st.sel = null; render(); };
    setDeck("cyto");
  }
  return { init };
})();
