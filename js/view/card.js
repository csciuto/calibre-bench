"use strict";
// ---------- info card ----------
const C = { mode: null, key: null, opener: null, keyboard: false, tour: false, back: null, lastStats: 0 };
function ctx() { return { P, G, X, CX, w: W, r: W.read(), st: st || CM.state(P, G, 0), per: CM.periods(P), ref }; }
const presentRel = entry => entry.rel.filter(([, k]) => GL.present(k, W.features()));
function statsHtml(entry) {
  return entry.stats(ctx()).map(([label, value, term]) =>
    `<dt>${term ? `<button class="stat-term" data-term="${term}">${esc(label)}</button>` : esc(label)}</dt><dd>${esc(value)}</dd>`).join("");
}
function highlight(key) {
  svg.querySelectorAll(".sel,.rel").forEach(n => n.classList.remove("sel", "rel"));
  if (!key) { svg.classList.remove("has-sel"); return; }
  const entry = GL.PARTS[key], related = presentRel(entry).map(r => r[1]);
  const selKeys = key === "motionWorks" ? [key, ...related] : [key];
  for (const k of selKeys) svg.querySelectorAll(`[data-part="${k}"]`).forEach(n => n.classList.add("sel"));
  if (key !== "motionWorks") for (const k of related) svg.querySelectorAll(`[data-part="${k}"]`).forEach(n => n.classList.add("rel"));
  svg.classList.add("has-sel");
}
function showCard(opts) {
  const wasHidden = card.hidden;
  card.hidden = false; hideTip();
  // remember what opened the card so closing can return focus there; links inside the card don't count
  if (wasHidden || (opts.opener && !card.contains(opts.opener))) { C.opener = opts.opener || null; C.keyboard = !!opts.keyboard; }
  $("cardTitle").focus({ preventScroll: true });
}
function setBack(fromKey, fromMode) {
  const kind = card.querySelector(".card-back");
  if (kind) kind.remove();
  C.back = fromKey ? { key: fromKey, mode: fromMode } : null;
  if (!C.back) return;
  const name = (fromMode === "part" ? GL.PARTS : GL.TERMS)[fromKey].name;
  const b = document.createElement("button");
  b.className = "linkish card-back"; b.textContent = `← ${name}`; b.setAttribute("aria-label", `Back to ${name}`);
  b.onclick = () => { const bk = C.back; bk.mode === "part" ? openPart(bk.key, {}) : openTerm(bk.key, {}); };
  $("cardKind").after(b);
}
function fillMore(paras) {
  const more = $("cardMore");
  more.hidden = !paras || !paras.length;
  $("cardMoreBody").innerHTML = (paras || []).map(p => `<p>${marked(p)}</p>`).join("");
}
function openPart(key, opts) {
  const entry = GL.PARTS[key]; if (!entry) return;
  opts = opts || {};
  const prev = !card.hidden && C.key !== key && opts.from ? { key: C.key, mode: C.mode } : null;
  C.mode = "part"; C.key = key; C.tour = !!opts.tour || (C.tour && !!opts.step);
  $("cardKind").textContent = entry.kind;
  $("cardTitle").textContent = entry.name;
  $("cardShort").innerHTML = marked(entry.short);
  const stats = $("cardStats"); stats.hidden = false; stats.innerHTML = statsHtml(entry); C.lastStats = performance.now();
  const rel = $("cardRel"); rel.hidden = false;
  rel.innerHTML = presentRel(entry).map(([verb, k]) => `<button class="chip" data-part-link="${k}"><em>${esc(verb)}</em>${esc(GL.PARTS[k].name)}</button>`).join("");
  fillMore(entry.more);
  $("cardMore").open = false;
  const tour = GL.tourFor(W.features()), i = tour.indexOf(key);
  $("cardFoot").hidden = false;
  $("cardPrev").disabled = i <= 0; $("cardNext").disabled = i < 0 || i >= tour.length - 1;
  setBack(prev && prev.key, prev && prev.mode);
  highlight(key);
  showCard(opts);
  if (C.tour || opts.zoom) zoomToPart(key);
}
function openTerm(key, opts) {
  const entry = GL.TERMS[key]; if (!entry) return;
  opts = opts || {};
  const prev = !card.hidden && opts.from ? { key: C.key, mode: C.mode } : null;
  C.mode = "term"; C.key = key;
  $("cardKind").textContent = "Term";
  $("cardTitle").textContent = entry.name;
  $("cardShort").innerHTML = marked(entry.short);
  $("cardStats").hidden = true; $("cardStats").innerHTML = "";
  $("cardRel").hidden = true; $("cardRel").innerHTML = "";
  fillMore(entry.more);
  $("cardMore").open = !!entry.more;
  $("cardFoot").hidden = true;
  setBack(prev && prev.key, prev && prev.mode);
  if (!prev) highlight(null);
  showCard(opts);
}
function closeCard(restoreFocus) {
  card.hidden = true; highlight(null);
  const op = C.opener; C.mode = C.key = null; C.tour = false; C.back = null;
  if (restoreFocus !== false && op && op.isConnected && (C.keyboard || op.tagName === "BUTTON")) op.focus({ preventScroll: true });
}
function revealStage() {
  const stage = svg.parentElement, reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!stage || !stage.scrollIntoView) return;
  const r = stage.getBoundingClientRect();
  if (r.top >= 0 && r.bottom <= window.innerHeight) return; // already in view (always, on desktop; sticky on phones)
  stage.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
}
function stepTour(d) {
  const tour = GL.tourFor(W.features()), i = tour.indexOf(C.key) + d;
  if (i >= 0 && i < tour.length) openPart(tour[i], { step: true });
}
$("cardClose").onclick = () => closeCard();
$("cardNext").onclick = () => stepTour(1);
$("cardPrev").onclick = () => stepTour(-1);
$("cardShow").onclick = () => { if (C.mode === "part") { zoomToPart(C.key); revealStage(); } };
$("tour").onclick = e => { openPart(GL.tourFor(W.features())[0], { opener: e.currentTarget, tour: true }); revealStage(); };
document.addEventListener("click", e => {
  const info = e.target.closest && e.target.closest("[data-term]");
  if (info) { e.preventDefault(); openTerm(info.dataset.term, { opener: info, from: card.contains(info) }); return; }
  const link = e.target.closest && e.target.closest("[data-part-link]");
  if (link) openPart(link.dataset.partLink, { from: true, opener: link });
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && !card.hidden) { e.preventDefault(); closeCard(); } });
