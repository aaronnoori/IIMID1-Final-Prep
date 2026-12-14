/* Practice quiz: one question at a time, question map, flags, cross-out, saved progress */
const Quiz = (() => {
  const LECS = { T: ["t", "Cell-mediated"], B: ["b", "B cell activation"], E: ["e", "Humoral effector"], H: ["h", "Hypersensitivity"], A: ["a", "Tolerance & autoimmunity"] };
  const KEY = "iimid-quiz-v1";
  let st = { ans: {}, flag: {}, cross: {}, optOrder: {} };
  let list = [], cur = 0, seqOrder = [];

  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) st = Object.assign(st, s); } catch (e) {} };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const byId = id => QUESTIONS.find(q => q.id === id);
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function optOrder(q) {
    if (!st.optOrder[q.id] || st.optOrder[q.id].length !== q.options.length) st.optOrder[q.id] = shuffle(q.options.map((_, i) => i));
    return st.optOrder[q.id];
  }
  function status(id) {
    if (st.ans[id] === undefined) return "un";
    return st.ans[id] === byId(id).answer ? "c" : "w";
  }
  function buildList(keepCurrent) {
    const curId = list[cur];
    const L = $("fLecture").value, S = $("fStatus").value, O = $("fOrder").value, P = $("fPriority").value, D = $("fDiff").value;
    const rank = { must: 0, should: 1, nice: 2 };
    let base = O === "seq" ? QUESTIONS.map(q => q.id) : seqOrder.slice();
    if (O === "prio") base.sort((a, b) => rank[byId(a).priority] - rank[byId(b).priority]);
    let ids = base.filter(id => {
      const q = byId(id);
      if (L !== "all" && q.lec !== L) return false;
      if (P !== "all" && q.priority !== P) return false;
      if (D !== "all" && q.difficulty !== D) return false;
      if (S === "un" && st.ans[id] !== undefined) return false;
      if (S === "w" && status(id) !== "w") return false;
      if (S === "f" && !st.flag[id]) return false;
      return true;
    });
    list = ids;
    cur = keepCurrent && ids.includes(curId) ? ids.indexOf(curId) : 0;
  }
  function render() {
    const card = $("qCard");
    if (!list.length) { card.innerHTML = '<div class="empty">No questions match these filters.</div>'; renderSide(); return; }
    const q = byId(list[cur]);
    const order = optOrder(q);
    const chosen = st.ans[q.id];
    const done = chosen !== undefined;
    const crossed = st.cross[q.id] || [];
    let h = `<div class="qhead"><div><span class="chip ${(LECS[q.lec] || ["", q.lec])[0]}">${(LECS[q.lec] || ["", q.lec])[1]}</span> <span class="chip prio-${q.priority}">${{ must: "Must know", should: "Should know", nice: "Nice to know" }[q.priority]}</span> <span class="chip">${q.difficulty[0].toUpperCase() + q.difficulty.slice(1)}</span> <span class="chip">${esc(q.topic)}</span>${q.figure ? ' <span class="chip">🖼 Figure</span>' : ""}</div>
      <div class="note">Question ${cur + 1} of ${list.length} <button class="btn" id="flagBtn" style="margin-left:8px">${st.flag[q.id] ? "★ Flagged" : "☆ Flag"}</button></div></div>
      ${q.figure ? `<div class="figure">${FIGS[q.figure]}${q.caption ? `<div class="cap">${esc(q.caption)}</div>` : ""}</div>` : ""}<p class="stem">${esc(q.stem)}</p><div id="opts">`;
    order.forEach((oi, k) => {
      let cls = "opt";
      if (done) { cls += " locked"; if (oi === q.answer) cls += " correct"; else if (oi === chosen) cls += " wrong"; }
      if (crossed.includes(oi) && !done) cls += " crossed";
      h += `<div class="${cls}" data-oi="${oi}" role="button" tabindex="0"><span class="ltr">${String.fromCharCode(65 + k)}</span><span class="txt">${esc(q.options[oi])}</span>${done ? "" : `<button class="x" title="Cross out" data-x="${oi}">×</button>`}</div>`;
    });
    h += "</div>";
    if (done) {
      const ok = chosen === q.answer;
      h += `<div class="callout ${ok ? "ok" : "bad"} explain"><b>${ok ? "✓ Correct" : "✗ Incorrect. Answer: " + String.fromCharCode(65 + order.indexOf(q.answer)) + ". " + esc(q.options[q.answer])}</b><div style="margin-top:6px">${esc(q.explanation)}</div><div class="ref">📎 ${esc(q.ref)}</div></div>`;
    }
    h += `<div class="qnav"><button class="btn" id="prevBtn" ${cur === 0 ? "disabled" : ""}>← Previous</button>${done ? '<button class="btn" id="retryBtn">↻ Retry</button>' : ""}<button class="btn primary" id="nextBtn" ${cur >= list.length - 1 ? "disabled" : ""}>Next →</button></div>`;
    card.innerHTML = h;

    card.querySelectorAll(".opt").forEach(el => el.addEventListener("click", e => {
      const oi = +el.dataset.oi;
      if (e.target.dataset.x !== undefined || e.shiftKey) { e.stopPropagation(); toggleCross(q.id, oi); return; }
      choose(q.id, oi);
    }));
    $("flagBtn").onclick = () => toggleFlag(q.id);
    $("prevBtn").onclick = () => go(-1);
    $("nextBtn").onclick = () => go(1);
    if ($("retryBtn")) $("retryBtn").onclick = () => retry(q.id);
    renderSide();
  }
  function renderSide() {
    const total = QUESTIONS.length;
    const answered = QUESTIONS.filter(q => st.ans[q.id] !== undefined);
    const correct = answered.filter(q => st.ans[q.id] === q.answer).length;
    $("qProg").style.width = (answered.length / total * 100) + "%";
    $("sAns").textContent = `${answered.length}/${total}`;
    $("sCor").textContent = `${correct} (${answered.length ? Math.round(correct / answered.length * 100) : 0}%)`;
    const map = $("qMap"); map.innerHTML = "";
    list.forEach((id, i) => {
      const b = document.createElement("button");
      const s = status(id);
      b.className = (s !== "un" ? s : "") + (st.flag[id] ? " f" : "") + (i === cur ? " cur" : "");
      b.textContent = i + 1; b.title = byId(id).topic;
      b.onclick = () => { cur = i; render(); };
      map.appendChild(b);
    });
  }
  function choose(id, oi) {
    if (st.ans[id] !== undefined) return;
    if ((st.cross[id] || []).includes(oi)) return;
    st.ans[id] = oi; save(); render();
  }
  function toggleCross(id, oi) {
    if (st.ans[id] !== undefined) return;
    const c = st.cross[id] || [];
    st.cross[id] = c.includes(oi) ? c.filter(x => x !== oi) : c.concat(oi);
    save(); render();
  }
  function toggleFlag(id) { st.flag[id] = !st.flag[id]; if (!st.flag[id]) delete st.flag[id]; save(); render(); }
  function retry(id) { delete st.ans[id]; delete st.cross[id]; delete st.optOrder[id]; save(); render(); }
  function go(d) { const n = cur + d; if (n >= 0 && n < list.length) { cur = n; render(); window.scrollTo({ top: 0, behavior: "smooth" }); } }

  function keys(e) {
    if (document.body.dataset.view !== "quiz" || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (mkActive()) { mkKeys(e); return; }
    if (!list.length) return;
    const q = byId(list[cur]);
    if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else if (e.key === "f" || e.key === "F") toggleFlag(q.id);
    else if (e.key === "r" || e.key === "R") retry(q.id);
    else if (/^[1-9]$/.test(e.key)) { const oi = optOrder(q)[+e.key - 1]; if (oi !== undefined) choose(q.id, oi); }
  }

  /* ===== Mock Final (50 Q): weighted draw, optional countdown, deferred or per-question explanations ===== */
  const MK_KEY = "iimid-mock-v1";
  const MK_DRAW = { T: 11, B: 10, E: 9, H: 10, A: 10 };
  let mk = null, mkView = "q", mkTick = null;
  const view = () => $("view-quiz");
  const mkLoad = () => { try { mk = JSON.parse(localStorage.getItem(MK_KEY)); } catch (e) { mk = null; } if (mk && !Array.isArray(mk.ids)) mk = null; };
  const mkSave = () => { try { localStorage.setItem(MK_KEY, JSON.stringify(mk)); } catch (e) {} };
  const lecChip = l => `<span class="chip ${(LECS[l] || ["", l])[0]}">${(LECS[l] || ["", l])[1]}</span>`;
  const fmt = ms => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };
  const mkAnswered = () => mk.ids.filter(id => mk.ans[id] !== undefined).length;
  const mkActive = () => document.body.dataset.view === "quiz" && view().classList.contains("mock");

  function mkDraw() {
    const short = Object.keys(MK_DRAW).filter(l => QUESTIONS.filter(q => q.lec === l).length < MK_DRAW[l]);
    if (short.length) { alertShort(short); return null; }
    let ids = [];
    Object.keys(MK_DRAW).forEach(l => { ids = ids.concat(shuffle(QUESTIONS.filter(q => q.lec === l).map(q => q.id)).slice(0, MK_DRAW[l])); });
    return shuffle(ids);
  }
  function alertShort(ls) { $("mkSetup").querySelector(".note").textContent = "Not enough questions in: " + ls.join(", ") + ". Add more to the bank first."; }
  function mkOrder(q) { if (!mk.order[q.id]) mk.order[q.id] = shuffle(q.options.map((_, i) => i)); return mk.order[q.id]; }

  function mkStart() {
    const ids = mkDraw(); if (!ids) return;
    const timer = $("mkTimerTg").classList.contains("on");
    const mins = Math.min(240, Math.max(5, +$("mkMin").value || 60));
    const now = Date.now();
    mk = { ids, ans: {}, cross: {}, order: {}, locked: {}, cur: 0, fb: $("mkFb").querySelector(".on").dataset.v, timer, mins, startAt: now, endAt: timer ? now + mins * 60000 : null, finishedAt: null, done: false };
    mkSave(); mkEnter();
  }
  function mkEnter() { mkView = mk.done ? "results" : "q"; view().classList.add("mock"); mkRender(); mkStartTick(); window.scrollTo({ top: 0 }); }
  function mkExit() { view().classList.remove("mock"); mkStopTick(); mkSetupUI(); window.scrollTo({ top: 0 }); }
  function mkStartTick() { mkStopTick(); if (mk && !mk.done) mkTick = setInterval(mkClock, 1000); mkClock(); }
  function mkStopTick() { if (mkTick) clearInterval(mkTick); mkTick = null; }
  function mkClock() {
    if (!mk || mk.done) return;
    if (mk.timer && Date.now() >= mk.endAt) { mkFinish(true); return; }
    const el = $("mkClock"); if (!el) return;
    if (mk.timer) { const left = mk.endAt - Date.now(); el.textContent = fmt(left); el.className = "mktimer" + (left < 5 * 60000 ? " low" : ""); }
    else el.textContent = fmt(Date.now() - mk.startAt);
  }
  function mkFinish(auto) {
    mk.done = true; mk.finishedAt = mk.timer ? Math.min(Date.now(), mk.endAt) : Date.now(); mk.timedOut = !!auto;
    mkSave(); mkStopTick(); mkView = "results"; mkRender(); window.scrollTo({ top: 0 });
  }
  function mkStatus(id) { if (mk.ans[id] === undefined) return "un"; return mk.ans[id] === byId(id).answer ? "c" : "w"; }
  // A question's answer is revealed once the exam is finished, or (in per-question mode) once that answer is submitted
  const mkRevealed = id => mk.done || (mk.fb === "each" && mk.locked[id]);

  function mkRender() { if (mk.done && mkView === "results") mkResults(); else mkQuestion(); mkSideRender(); }

  function mkQuestion() {
    const card = $("mkCard"), id = mk.ids[mk.cur], q = byId(id), order = mkOrder(q);
    const chosen = mk.ans[id], rev = mkRevealed(id), crossed = mk.cross[id] || [];
    let h = `<div class="qhead"><div>${lecChip(q.lec)} <span class="chip">${esc(q.topic)}</span>${q.figure ? ' <span class="chip">🖼 Figure</span>' : ""}</div>
      <div class="note">${mk.done ? "Review · " : "Mock Final · "}Question ${mk.cur + 1} of ${mk.ids.length}</div></div>
      ${q.figure ? `<div class="figure">${FIGS[q.figure]}${q.caption ? `<div class="cap">${esc(q.caption)}</div>` : ""}</div>` : ""}<p class="stem">${esc(q.stem)}</p><div>`;
    order.forEach((oi, k) => {
      let cls = "opt";
      if (rev) { cls += " locked"; if (oi === q.answer) cls += " correct"; else if (oi === chosen) cls += " wrong"; }
      else { if (oi === chosen) cls += " picked"; if (crossed.includes(oi)) cls += " crossed"; }
      h += `<div class="${cls}" data-oi="${oi}" role="button" tabindex="0"><span class="ltr">${String.fromCharCode(65 + k)}</span><span class="txt">${esc(q.options[oi])}</span>${rev ? "" : `<button class="x" title="Cross out" data-x="${oi}">×</button>`}</div>`;
    });
    h += "</div>";
    if (rev) {
      const ok = chosen === q.answer, skip = chosen === undefined;
      const head = ok ? "✓ Correct" : (skip ? "— Not answered. Answer: " : "✗ Incorrect. Answer: ") + String.fromCharCode(65 + order.indexOf(q.answer)) + ". " + esc(q.options[q.answer]);
      h += `<div class="callout ${ok ? "ok" : "bad"} explain"><b>${head}</b><div style="margin-top:6px">${esc(q.explanation)}</div><div class="ref">📎 ${esc(q.ref)}</div></div>`;
    } else if (mk.fb === "end") h += `<p class="note" style="margin:10px 0 0">Explanations are held until you finish. You can change this answer until then.</p>`;
    const last = mk.cur >= mk.ids.length - 1;
    h += `<div class="qnav"><button class="btn" data-act="prev" ${mk.cur === 0 ? "disabled" : ""}>← Previous</button>`;
    if (mk.done) h += `<button class="btn" data-act="results">Results</button>`;
    else if (mk.fb === "each" && !rev) h += `<button class="btn" data-act="submit" ${chosen === undefined ? "disabled" : ""}>Submit answer</button>`;
    h += `<button class="btn primary" data-act="next" ${last ? "disabled" : ""}>Next →</button></div>`;
    card.innerHTML = h;
    card.querySelectorAll(".opt").forEach(el => el.addEventListener("click", e => {
      const oi = +el.dataset.oi;
      if (e.target.dataset.x !== undefined || e.shiftKey) { e.stopPropagation(); mkCross(id, oi); return; }
      mkPick(id, oi);
    }));
    card.querySelectorAll("[data-act]").forEach(b => b.onclick = () => mkAct(b.dataset.act));
  }
  function mkAct(a) {
    if (a === "prev") mkGo(-1); else if (a === "next") mkGo(1);
    else if (a === "submit") mkSubmit(mk.ids[mk.cur]);
    else if (a === "results") { mkView = "results"; mkRender(); window.scrollTo({ top: 0 }); }
  }
  function mkPick(id, oi) {
    if (mkRevealed(id) || (mk.cross[id] || []).includes(oi)) return;
    mk.ans[id] = oi; mkSave(); mkRender();
  }
  function mkCross(id, oi) {
    if (mkRevealed(id)) return;
    const c = mk.cross[id] || [];
    mk.cross[id] = c.includes(oi) ? c.filter(x => x !== oi) : c.concat(oi);
    mkSave(); mkRender();
  }
  function mkSubmit(id) { if (mk.ans[id] === undefined || mk.fb !== "each") return; mk.locked[id] = true; mkSave(); mkRender(); }
  function mkGo(d) { const n = mk.cur + d; if (n >= 0 && n < mk.ids.length) { mk.cur = n; mkView = "q"; mkRender(); window.scrollTo({ top: 0, behavior: "smooth" }); } }

  function mkBreakdown() {
    return Object.keys(MK_DRAW).map(l => {
      const ids = mk.ids.filter(id => byId(id).lec === l);
      const c = ids.filter(id => mkStatus(id) === "c").length;
      return { l, n: ids.length, c, skip: ids.filter(id => mk.ans[id] === undefined).length, pct: ids.length ? Math.round(c / ids.length * 100) : 0 };
    });
  }
  function mkResults() {
    const rows = mkBreakdown();
    const tot = mk.ids.length, cor = rows.reduce((s, r) => s + r.c, 0), skip = rows.reduce((s, r) => s + r.skip, 0);
    const minPct = Math.min(...rows.map(r => r.pct));
    const weak = rows.filter(r => r.pct === minPct && r.pct < 100);
    const used = fmt(mk.finishedAt - mk.startAt);
    let h = `<div class="eyebrow">Mock Final · results</div>
      <div class="mkscore"><span class="big">${cor}/${tot}</span><span class="big" style="color:var(--accent)">${Math.round(cor / tot * 100)}%</span>
      <span class="note">Time used ${used}${mk.timer ? ` of ${mk.mins}:00` : ""}${mk.timedOut ? " · time ran out" : ""}${skip ? ` · ${skip} unanswered (scored wrong)` : ""}</span></div>
      <h3>Score by lecture</h3><div class="tablewrap"><table class="sheet mkbreak">
      <tr><th>Lecture</th><th>Correct</th><th>%</th><th style="width:40%"></th><th>Missed</th></tr>`;
    rows.forEach(r => {
      const missed = mk.ids.map((id, i) => [id, i]).filter(([id]) => byId(id).lec === r.l && mkStatus(id) !== "c");
      h += `<tr class="${weak.includes(r) ? "weak" : ""}"><td>${lecChip(r.l)}</td><td><b>${r.c}/${r.n}</b></td><td>${r.pct}%</td>
        <td><div class="mkbarw"><i class="${LECS[r.l][0]}" style="width:${r.pct}%"></i></div></td>
        <td>${missed.length ? missed.map(([id, i]) => `<button class="btn" data-go="${i}" style="padding:2px 8px;margin:2px" title="${esc(byId(id).topic)}">${i + 1}</button>`).join("") : '<span class="note">none</span>'}</td></tr>`;
    });
    h += `</table></div>`;
    if (weak.length) h += `<div class="callout bad" style="margin-top:14px"><b>Weakest area${weak.length > 1 ? "s" : ""}:</b> ${weak.map(r => LECS[r.l][1] + " (" + r.pct + "%)").join(", ")}. Review the missed questions above, then drill that lecture in practice mode with the Lecture filter.</div>`;
    else h += `<div class="callout ok" style="margin-top:14px"><b>Perfect score.</b></div>`;
    h += `<p class="note" style="margin-bottom:0">Click a question number, or any square in the map, to review it with its explanation.</p>`;
    const card = $("mkCard"); card.innerHTML = h;
    card.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { mk.cur = +b.dataset.go; mkView = "q"; mkRender(); window.scrollTo({ top: 0 }); });
  }
  function mkSideRender() {
    const side = $("mkSide"), n = mkAnswered(), tot = mk.ids.length;
    let h = mk.done ? `<h3>Mock Final · done</h3>` : `<h3>Mock Final</h3><div class="note">${mk.timer ? "Time left" : "Elapsed (no timer)"}</div><div class="mktimer" id="mkClock"></div>`;
    h += `<div class="progress"><div style="width:${n / tot * 100}%"></div></div><div class="stat"><span>Answered</span><b>${n}/${tot}</b></div>`;
    if (mk.done) { const c = mk.ids.filter(id => mkStatus(id) === "c").length; h += `<div class="stat"><span>Correct</span><b>${c} (${Math.round(c / tot * 100)}%)</b></div>`; }
    else h += `<div class="stat"><span>Explanations</span><b>${mk.fb === "each" ? "After each" : "At the end"}</b></div>`;
    h += `<div class="map" id="mkMap"></div><div class="key">`;
    h += mk.done || mk.fb === "each" ? `<span><i style="background:var(--okbg);border-color:var(--ok)"></i>correct</span><span><i style="background:var(--badbg);border-color:var(--bad)"></i>incorrect</span>` : "";
    h += mk.done ? "" : `<span><i style="background:color-mix(in srgb,var(--accent) 16%,var(--panel2));border-color:var(--accent)"></i>answered</span>`;
    h += `<span><i></i>unanswered</span></div>`;
    h += `<p class="note" style="margin-top:12px">${mk.done ? "" : '<span class="kbd">1–5</span> answer · '}${mk.fb === "each" && !mk.done ? '<span class="kbd">Enter</span> submit · ' : ""}<span class="kbd">←</span><span class="kbd">→</span> move</p><div class="mkside-btns">`;
    if (mk.done) h += `<button class="btn" data-s="results">Results</button><button class="btn primary" data-s="new">New Mock Final</button><button class="btn" data-s="exit">Back to practice</button>`;
    else h += `<button class="btn primary" data-s="finish">Finish &amp; score</button><button class="btn" data-s="exit"${mk.timer ? ' title="Your answers are saved. The timer keeps running while you are away."' : ""}>Save &amp; leave</button>`;
    h += "</div>";
    side.innerHTML = h;
    const map = $("mkMap");
    mk.ids.forEach((id, i) => {
      const b = document.createElement("button");
      const s = mkStatus(id), shown = mkRevealed(id);
      b.className = (shown && s !== "un" ? s : (!shown && s !== "un" ? "p" : "")) + (i === mk.cur && mkView === "q" ? " cur" : "");
      b.textContent = i + 1; b.title = mk.done ? byId(id).topic : LECS[byId(id).lec][1];
      b.onclick = () => { mk.cur = i; mkView = "q"; mkRender(); };
      map.appendChild(b);
    });
    side.querySelectorAll("[data-s]").forEach(b => b.onclick = () => {
      const a = b.dataset.s;
      if (a === "exit") mkExit();
      else if (a === "new") mkStart();
      else if (a === "results") { mkView = "results"; mkRender(); }
      else if (a === "finish") {
        const left = tot - mkAnswered();
        if (!left || b.dataset.armed) mkFinish(false);
        else { b.dataset.armed = 1; b.textContent = `${left} unanswered. Click again to finish`; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = "Finish & score"; } }, 3500); }
      }
    });
    mkClock();
  }
  function mkKeys(e) {
    if (mkView !== "q") return;
    const id = mk.ids[mk.cur], q = byId(id);
    if (e.key === "ArrowRight") mkGo(1);
    else if (e.key === "ArrowLeft") mkGo(-1);
    else if (e.key === "Enter" && e.target.tagName !== "BUTTON") mkSubmit(id);
    else if (/^[1-9]$/.test(e.key)) { const oi = mkOrder(q)[+e.key - 1]; if (oi !== undefined) mkPick(id, oi); }
  }
  function mkSetupUI() {
    const inProg = mk && !mk.done;
    $("mkStart").textContent = inProg ? `Resume Mock Final (${mkAnswered()}/${mk.ids.length} answered)` : "Mock Final (50 Q)";
    $("mkNew").hidden = !mk;
    $("mkNew").textContent = inProg ? "Start a new one" : "Last results";
  }
  function mkInit() {
    mkLoad();
    const tg = $("mkTimerTg");
    const flip = () => { tg.classList.toggle("on"); tg.setAttribute("aria-checked", tg.classList.contains("on")); };
    tg.addEventListener("click", e => { if (e.target.tagName !== "INPUT") flip(); });
    tg.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && e.target === tg) { e.preventDefault(); flip(); } });
    $("mkFb").querySelectorAll("button").forEach(b => b.onclick = () => $("mkFb").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)));
    $("mkStart").onclick = () => { if (mk && !mk.done) mkEnter(); else mkStart(); };
    $("mkNew").onclick = () => {
      const b = $("mkNew");
      if (mk && mk.done) { mkEnter(); return; }
      if (b.dataset.armed) { delete b.dataset.armed; mkStart(); }
      else { b.dataset.armed = 1; b.textContent = "Discard current and start new?"; setTimeout(() => { if (b.dataset.armed) { delete b.dataset.armed; mkSetupUI(); } }, 3000); }
    };
    mkSetupUI();
  }

  function init() {
    load();
    seqOrder = shuffle(QUESTIONS.map(q => q.id));
    ["fLecture", "fStatus", "fOrder", "fPriority", "fDiff"].forEach(id => $(id).addEventListener("change", () => { buildList(false); render(); }));
    $("clearFilters").onclick = () => { $("fLecture").value = "all"; $("fStatus").value = "all"; $("fPriority").value = "all"; $("fDiff").value = "all"; $("fOrder").value = "shuffle"; buildList(false); render(); };
    $("clearAll").onclick = () => {
      const btn = $("clearAll");
      if (btn.dataset.armed) { st = { ans: {}, flag: {}, cross: {}, optOrder: {} }; save(); seqOrder = shuffle(QUESTIONS.map(q => q.id)); buildList(false); render(); btn.textContent = "Clear all answers & flags"; delete btn.dataset.armed; }
      else { btn.dataset.armed = 1; btn.textContent = "Click again to confirm"; setTimeout(() => { if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = "Clear all answers & flags"; } }, 3000); }
    };
    document.addEventListener("keydown", keys);
    $("homeQCount").textContent = QUESTIONS.length;
    buildList(false); render();
    mkInit();
  }
  return { init };
})();
