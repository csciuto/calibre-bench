"use strict";
// ---------- time and loop ----------
let running = true, speed = 1, last = performance.now();
// speed: a stepper on the watch face, so it's always in reach while you watch
const SPEEDS = [["1/50×", 0.02], ["1/5×", 0.2], ["1×", 1], ["60×", 60], ["600×", 600], ["3600×", 3600]];
let speedI = 2;
function setSpeed(i) {
  speedI = Math.max(0, Math.min(SPEEDS.length - 1, i)); speed = SPEEDS[speedI][1];
  $("speedLbl").textContent = SPEEDS[speedI][0];
  $("slower").disabled = speedI === 0; $("faster").disabled = speedI === SPEEDS.length - 1;
  $("slower").setAttribute("aria-label", speedI > 0 ? `Slower: ${SPEEDS[speedI - 1][0]}` : "Slower");
  $("faster").setAttribute("aria-label", speedI < SPEEDS.length - 1 ? `Faster: ${SPEEDS[speedI + 1][0]}` : "Faster");
}
$("slower").onclick = () => setSpeed(speedI - 1); $("faster").onclick = () => setSpeed(speedI + 1);
setSpeed(speedI);
const runB = $("run");
runB.onclick = () => {
  running = !running; runB.textContent = running ? "❚❚" : "▶";
  runB.setAttribute("aria-label", running ? "Pause" : "Run"); runB.title = running ? "Pause" : "Run"; runB.setAttribute("aria-pressed", running);
};
// the face can fold down to just the time; remembered per browser
const face = $("face"), faceMin = $("faceMin");
function setFaceMin(min) {
  face.classList.toggle("min", min); faceMin.setAttribute("aria-expanded", !min);
  faceMin.textContent = min ? "▸" : "▾"; faceMin.setAttribute("aria-label", min ? "Show the dial" : "Hide the dial"); faceMin.title = faceMin.getAttribute("aria-label");
  try { localStorage.setItem("faceMin", min ? "1" : "0"); } catch (_) {}
}
faceMin.onclick = () => setFaceMin(!face.classList.contains("min"));
try { if (localStorage.getItem("faceMin") === "1") setFaceMin(true); } catch (_) {}
function setNow() { // start a fresh watch at the current time and date, keeping its layout and wind
  const keep = { config: W.config, opts: W.opts, spring: W.springLeft, crown: W.crownPos };
  W = CX.createWatch(P, Object.assign(CX.initFromDate(new Date()), { springLeft: keep.spring }));
  W.setConfig(keep.config);
  for (const [k, v] of Object.entries(keep.opts)) W.setOption(k, v);
  W.setCrown(keep.crown);
  syncControls();
}
$("now").onclick = () => { setNow(); render(); };
const scrub = $("scrub");
scrub.addEventListener("input", () => { const base = Math.floor(W.handTime() / 86400) * 86400; W.setMovementTime(base + +scrub.value); render(); });
const ampI = $("amp");
ampI.addEventListener("input", () => { P.amplitude = +ampI.value; $("ampv").textContent = P.amplitude + "°"; saveLink(); });
$("bph").addEventListener("change", e => {
  P.bph = +e.target.value;
  document.querySelector(".sub").textContent = `Swiss lever · ${P.bph.toLocaleString("en-US")} A/h · plan view, laid flat`;
  rebuild(); saveLink();
});
