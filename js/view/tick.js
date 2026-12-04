"use strict";
// ---------- the tick ----------
// Off until asked for. Each frame schedules the escapement's sounds for the next tenth of a second of real
// time, at the moments the model gives them, so the sound and the drawing agree at any speed up to 1×.
const SND = { on: false, ctx: null, player: null, upTo: null, times: null, key: "", count: 0 };
$("tick").onclick = () => {
  SND.on = !SND.on;
  $("tick").setAttribute("aria-pressed", SND.on);
  if (SND.on && !SND.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) { SND.ctx = new AC(); SND.player = CalibreSound.createPlayer(SND.ctx); }
  }
  if (SND.on && SND.ctx && SND.ctx.state === "suspended") SND.ctx.resume();
  SND.upTo = null;
};
function scheduleTicks() {
  if (!SND.on || !SND.player || !running || speed > 1 || W.stopped()) { SND.upTo = null; return; }
  const key = P.bph + "/" + P.amplitude;
  if (key !== SND.key) { SND.times = CM.tickSounds(P, G); SND.key = key; }
  const now = W.tau, ahead = 0.1 * speed;
  if (SND.upTo === null || SND.upTo < now || SND.upTo > now + 2 * ahead) SND.upTo = now;      // just switched on, or time jumped
  for (const s of CalibreSound.due(SND.times, P.bph / 3600, SND.upTo, now + ahead)) {
    SND.player.play(s.kind, SND.ctx.currentTime + (s.at - now) / speed);
    SND.count++;
  }
  SND.upTo = now + ahead;
}
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  if (running) W.tick(dt * speed);
  scheduleTicks();
  render();
  requestAnimationFrame(frame);
}

// page notes and the full list of sources
const NOTES = [
  "Every angle on the drawing is computed from one number, the watch's time {{app}}. The balance swings as a harmonic oscillator {{wikiBalWheel}}; while it's within the lift angle its impulse pin works the lever {{ccLift,wikiLever}}, which lets the escape wheel turn half a tooth {{wikiLever}}. Everything upstream turns by exact tooth ratios, and each mesh is phased so the teeth interleave {{calc}}.",
  "Watch teeth have long been cycloidal {{sjxGears}}. Here wheel tips are epicycloids rolled by a circle half the mating pinion's radius, and pinion flanks are radial {{model}}. Sizes are in millimeters, but the tooth counts and modules are illustrative, not taken from a real calibre {{model}}. Pinch or scroll to zoom, drag to pan, and edit tooth counts to break things {{app}}.",
  "How we know: the numbers in brackets link to the sources below. [citation needed] marks statements we couldn't find a source for. [model value] marks numbers chosen for this simulator. [worked out] marks things calculated here and checked by the tests. [owner's observation] marks things seen first-hand on the author's Valjoux 7750. {{app}}"
];
$("notesBody").innerHTML = NOTES.map(n => `<p>${marked(n)}</p>`).join("");
$("sourceList").innerHTML = Object.entries(GL.SOURCES).map(([id, src]) =>
  `<li id="src-${esc(id)}" value="${SOURCE_NUM[id]}"><a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.title)}</a></li>`).join("");

// The address holds the setup (layout, options, beat rate, amplitude, side), so a watch can be sent to someone.
var linkReady = false;   // var: saveLink can be reached before this line runs
function saveLink() {
  if (!linkReady) return;
  const text = CX.encodeSetup({ config: W.config, opts: W.opts, bph: P.bph, amplitude: P.amplitude, side });
  const hash = text ? "#" + text : "";
  if (hash !== location.hash) history.replaceState(null, "", hash || location.pathname + location.search);
}
// Put a setup from link text on the bench. Whether an option fits the layout is the watch's call, as when clicked.
function applySetup(shared) {
  W.setConfig((shared && shared.config) || "date", false);
  for (const [key, off] of [["chrono", "off"], ["calType", "simple"], ["retro", false], ["central", false], ["pr", false], ["auto", false], ["wrist", "off"]]) W.setOption(key, off);
  const bph = (shared && shared.bph) || CX.SETUP_DEFAULT.bph, amp = (shared && shared.amplitude) || CX.SETUP_DEFAULT.amplitude;
  P.bph = bph; $("bph").value = String(bph); document.querySelector(".sub").textContent = `Swiss lever · ${bph.toLocaleString("en-US")} A/h · plan view, laid flat`;
  P.amplitude = amp; ampI.value = String(amp); $("ampv").textContent = amp + "°";
  // the chronograph first: it decides which of the other options the layout still allows
  if (shared) for (const key of ["chrono", "calType", "retro", "central", "pr", "auto", "wrist"]) if (key in shared.opts) W.setOption(key, shared.opts[key]);
  rebuild(); applyFeatures();
  setSide((shared && shared.side) || CX.SETUP_DEFAULT.side);
}
applySetup(CX.decodeSetup(location.hash.slice(1)));
fitAll(); render();
linkReady = true; saveLink();
// a link pasted into a tab that already has the bench open
window.addEventListener("hashchange", () => {
  const text = location.hash.slice(1);
  if (text === CX.encodeSetup({ config: W.config, opts: W.opts, bph: P.bph, amplitude: P.amplitude, side })) return;
  const shared = CX.decodeSetup(text);
  if (shared || text === "") { applySetup(shared); render(); saveLink(); }
});
requestAnimationFrame(frame);
// hook for the smoke test; harmless in the viewer
window.__calibre = { sound: SND, setTime: v => { W.setMovementTime(v); render(); }, pause: () => { if (running) runB.click(); }, params: P, card: C, watch: () => W };
