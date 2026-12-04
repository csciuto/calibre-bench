"use strict";
// ---------- pointer: pan, pinch, tap to explain, hover to preview ----------
const card = $("card");
// Gestures belong to the whole stage, so a finger landing on a floating panel still counts toward a pinch.
const stage = svg.closest(".stage");
const ptrs = new Map(); let pinch = null, press = null, pinched = false;
function startPinch() {
  if (ptrs.size !== 2) return;
  const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: V.k }; pinched = true;
}
stage.addEventListener("click", e => { if (pinched) { e.preventDefault(); e.stopPropagation(); } }, true); // lifting a pinch off a button isn't a press
const tip = $("tip");
function zoomAt(cx, cy, f) {
  const r = svg.getBoundingClientRect(), px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2;
  const wx = V.cx + px / V.k, wy = V.cy + py / V.k;
  V.k = Math.max(4, Math.min(2000, V.k * f)); V.cx = wx - px / V.k; V.cy = wy - py / V.k; applyView();
}
const partOf = t => (t && t.closest) ? t.closest("[data-part]") : null;
const CROWN_STEP_PX = 14; // screen pixels of drag per crown step
// Parts you operate. Tapping them works them without opening the explainer; the side panel's (i) buttons open it.
const ACTION_HINT = { crown: "Tap to pull out a click · drag up or down to turn", startPusher: "Tap to start or stop", resetPusher: "Tap to reset" };
let tipQuiet = null; // a part you've just used doesn't pop its tooltip until the pointer leaves it
// "?" mode, like a What's This? button: the cursor becomes a question mark and a tap opens the full explanation.
let helpOn = false;
const helpB = $("helpMode");
let navBase = null;
function setHelp(on) {
  if (navBase === null) navBase = $("navHint") ? $("navHint").textContent : "";
  helpOn = on; svg.classList.toggle("helpmode", on); helpB.setAttribute("aria-pressed", on);
  flashHint(on ? "Tap a part to explain it · ? or Esc to stop" : navBase);
}
helpB.onclick = () => setHelp(!helpOn);
document.addEventListener("keydown", e => {
  if (e.key === "?" && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); setHelp(!helpOn); }
  else if (e.key === "Escape" && helpOn && $("card").hidden) setHelp(false);
});
stage.addEventListener("pointerdown", e => {
  if (!svg.contains(e.target)) {
    if (e.pointerType === "touch") { ptrs.set(e.pointerId, [e.clientX, e.clientY]); press = null; startPinch(); }
    return;
  }
  try { svg.setPointerCapture(e.pointerId); } catch (_) {}
  // dragging is for panning and turning the crown, never for selecting label text
  if (e.pointerType === "mouse" && e.button === 0) {
    e.preventDefault(); // this also stops the browser focusing what was clicked, so do that by hand (keys still work)
    svg.classList.add("ptr"); // focused by the mouse: no keyboard focus ring until a key is pressed
    const fp = partOf(e.target); if (fp && fp.getAttribute("tabindex") === "0") try { fp.focus({ preventScroll: true }); } catch (_) {}
  }
  try { const sel = window.getSelection && window.getSelection(); if (sel && sel.rangeCount) sel.removeAllRanges(); } catch (_) {}
  hideTip();
  const pp = partOf(e.target); if (pp && ACTION_HINT[pp.dataset.part]) tipQuiet = pp.dataset.part;
  ptrs.set(e.pointerId, [e.clientX, e.clientY]); svg.classList.add("dragging");
  press = ptrs.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY, part: partOf(e.target), moved: 0, roll: 0 } : null;
  startPinch();
});
stage.addEventListener("pointermove", e => {
  if (!ptrs.has(e.pointerId)) { if (e.pointerType === "mouse" && svg.contains(e.target)) hoverTip(e); return; }
  const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (press && press.id === e.pointerId) press.moved = Math.max(press.moved, Math.hypot(e.clientX - press.x, e.clientY - press.y));
  // dragging on the crown rolls it like a thumb would: up turns it forward, down turns it back
  if (ptrs.size === 1 && press && press.part && press.part.dataset.part === "crown") {
    press.roll += prev[1] - e.clientY;
    while (Math.abs(press.roll) >= CROWN_STEP_PX) { const dir = Math.sign(press.roll); press.roll -= dir * CROWN_STEP_PX; doTurn(dir); }
    return;
  }
  if (ptrs.size === 1 && press) { V.cx -= (e.clientX - prev[0]) / V.k; V.cy -= (e.clientY - prev[1]) / V.k; applyView(); }
  else if (ptrs.size === 2 && pinch) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, pinch.k * d / pinch.d / V.k);
  }
});
const up = e => {
  const wasTap = press && press.id === e.pointerId && press.moved < 6 && e.type === "pointerup";
  const part = press && press.part;
  ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) svg.classList.remove("dragging");
  if (!ptrs.size && pinched) setTimeout(() => { pinched = false; }, 350);
  if (press && press.id === e.pointerId) press = null;
  if (!wasTap) return;
  // "?" mode: a tap explains the part. Otherwise a tap works the parts you operate and leaves the rest alone.
  if (helpOn) { if (part) openPart(part.dataset.part, { opener: part }); else if (!$("card").hidden) closeCard(false); return; }
  if (part && ACTION_HINT[part.dataset.part] && !(e.target.closest && e.target.closest(".labels"))) actOn(part.dataset.part);
  else if (!part && !$("card").hidden) closeCard(false);
};
stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
svg.addEventListener("pointerleave", hideTip);
// Wheel: Ctrl/⌘ + wheel (and trackpad pinch, which arrives as ctrl + wheel) zooms. A plain wheel pans when the
// drawing has its own pane (desktop); when the page itself scrolls (narrow screens) it's left alone so the page scrolls.
const twoPane = () => !window.matchMedia || window.matchMedia("(min-width: 1000px)").matches;
const navHint = $("navHint"); let hintTimer = null;
function flashHint(text) {
  if (!navHint) return;
  if (text) navHint.textContent = text;
  navHint.classList.add("flash"); clearTimeout(hintTimer);
  hintTimer = setTimeout(() => navHint.classList.remove("flash"), 1600);
}
let wheelRoll = 0;
stage.addEventListener("wheel", e => {
  // the wheel over the crown turns it
  const onCrown = partOf(e.target);
  if (onCrown && onCrown.dataset.part === "crown" && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    wheelRoll -= e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    while (Math.abs(wheelRoll) >= CROWN_STEP_PX * 2) { const dir = Math.sign(wheelRoll); wheelRoll -= dir * CROWN_STEP_PX * 2; doTurn(dir); }
    return;
  }
  if (e.ctrlKey || e.metaKey) {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : 1;
    zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * unit * (e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) < 50 ? 0.01 : 0.0015)));
    return;
  }
  if (!twoPane()) return; // let the page scroll
  e.preventDefault();
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? svg.clientHeight : 1;
  const dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * unit, dy = (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * unit;
  V.cx += dx / V.k; V.cy += dy / V.k; applyView();
}, { passive: false });
function zoomCenter(f) { const r = svg.getBoundingClientRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, f); }
$("zoomIn").onclick = () => zoomCenter(1.4);
$("zoomOut").onclick = () => zoomCenter(1 / 1.4);
svg.addEventListener("keydown", e => {
  if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomCenter(1.25); }
  else if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomCenter(0.8); }
});
if (navHint && window.matchMedia && window.matchMedia("(pointer: coarse)").matches) navHint.textContent = "Drag to pan · pinch to zoom";
svg.addEventListener("keydown", () => svg.classList.remove("ptr"), true);
svg.addEventListener("keydown", e => {
  const p = partOf(e.target);
  if (p && p.dataset.part === "crown" && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); doTurn(e.key === "ArrowUp" ? 1 : -1); return; }
  if (e.key !== "Enter" && e.key !== " ") return;
  const part = partOf(e.target); if (!part) return;
  e.preventDefault();
  if (ACTION_HINT[part.dataset.part] && !helpOn) actOn(part.dataset.part); else openPart(part.dataset.part, { opener: part, keyboard: true });
});
if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => { placeFace(); applyView(); }).observe(svg);

let tipKey = null;
function hoverTip(e) {
  const part = partOf(e.target);
  if (!part || part.dataset.part !== tipQuiet) tipQuiet = null;
  if (!part || tipQuiet) return hideTip();
  const key = part.dataset.part, entry = GL.PARTS[key];
  if (tipKey !== key + helpOn) {
    tip.innerHTML = `<b>${esc(entry.name)}</b>${esc(GL.plain(entry.short))}<br><span>${helpOn ? "Click for details and sources"
      : esc((ACTION_HINT[key] ? ACTION_HINT[key] + " · " : "") + "? for details")}</span>`;
    tipKey = key + helpOn;
  }
  tip.hidden = false;
  const pad = 14, w = tip.offsetWidth || 240, h = tip.offsetHeight || 80;
  let x = e.clientX + pad, y = e.clientY + pad;
  if (x + w > window.innerWidth - 8) x = e.clientX - w - pad;
  if (y + h > window.innerHeight - 8) y = e.clientY - h - pad;
  tip.style.left = Math.max(8, x) + "px"; tip.style.top = Math.max(8, y) + "px";
}
function hideTip() { tip.hidden = true; tipKey = null; }
