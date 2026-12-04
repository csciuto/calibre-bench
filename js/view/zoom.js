"use strict";
// ---------- view (pan / zoom) ----------
const V = { cx: 10, cy: 3, k: 20 };
// The model is drawn from the back. Front is that drawing mirrored; Face is Front with the dial on top.
let side = "back";
const dialEl = $("dial");   // kept by reference: redrawing the plan detaches it while it's on the plan
const mirrored = () => side !== "back";
function applySide() {
  const m = mirrored(), flip = m ? "scale(-1 1)" : "", onPlan = side === "face";
  R.scene.setAttribute("transform", flip);
  svg.classList.toggle("fromback", !m);
  for (const n of labG.querySelectorAll("line,circle")) n.setAttribute("transform", flip);
  for (const t of labG.querySelectorAll("text")) t.setAttribute("text-anchor", m ? "end" : "start");
  if (onPlan) {
    // sized so the dial's date window lands on the ring's
    const w = X.dial.dialScale * 100;
    for (const [k, v] of Object.entries({ x: -G.mc[0] - w / 2, y: G.mc[1] - w / 2, width: w, height: w })) dialEl.setAttribute(k, f4(v));
    R.dialLayer.appendChild(dialEl);
  } else if (dialEl.parentNode !== $("face")) {
    for (const k of ["x", "y", "width", "height"]) dialEl.removeAttribute(k);
    $("face").insertBefore(dialEl, $("ampm"));
  }
  if (onPlan) labG.setAttribute("display", "none"); else labG.removeAttribute("display");
  $("face").classList.toggle("onplan", onPlan);
  for (const [id, v] of [["sideBack", "back"], ["sideFront", "front"], ["sideFace", "face"]]) $(id).setAttribute("aria-pressed", side === v);
  applyView();
}
function setSide(next) {
  const was = mirrored();
  side = next; saveLink();
  if (mirrored() !== was) V.cx = -V.cx;
  applySide();
  if (next === "face") { const r = X.dial.dialScale * 50; fitBox(G.mc[0] - r, G.mc[1] - r, G.mc[0] + r, G.mc[1] + r); }
}
function applyView() {
  const w = svg.clientWidth || 800, h = svg.clientHeight || 500;
  svg.setAttribute("viewBox", `${V.cx - w / 2 / V.k} ${V.cy - h / 2 / V.k} ${w / V.k} ${h / V.k}`);
  if (!labG) return;
  const fs = 11.5 / V.k, fs2 = 10 / V.k;
  for (const g of labG.children) {
    const x = (mirrored() ? -1 : 1) * g.dataset.x, y = +g.dataset.y, top = g.dataset.side === "top";
    const [a, b] = g.querySelectorAll("text");
    const y1 = top ? y - (b ? fs * 1.35 + fs2 * 0.35 : fs * 0.35) : y + fs * 1.05;
    a.setAttribute("x", x); a.setAttribute("y", y1); a.setAttribute("font-size", fs);
    if (b) { b.setAttribute("x", x); b.setAttribute("y", y1 + fs * 1.15); b.setAttribute("font-size", fs2); }
  }
  cullLabels(fs);
}
// Hide labels that would overlap a more important one or run off the drawing. Needs layout (skipped where there is none).
function cullLabels(fs) {
  const vb = svg.viewBox && svg.viewBox.baseVal, kept = [], pad = fs * 0.25;
  // the toolbar and the readout sit over the drawing; a label under them counts as off the edge
  const tools = document.querySelector(".tools"), ro = document.querySelector(".readout");
  const topIn = ((tools ? tools.offsetHeight : 0) + 10) / V.k, botIn = ((ro ? ro.offsetHeight : 0) + 10) / V.k;
  // so does the floating watch face
  const sr = svg.getBoundingClientRect(), fr = $("face").getBoundingClientRect();
  const toX = px => vb.x + (px - sr.left) / V.k, toY = py => vb.y + (py - sr.top) / V.k;
  const panel = vb && vb.width ? { x0: toX(fr.left - 6), x1: toX(fr.right + 6), y0: toY(fr.top - 6), y1: toY(fr.bottom + 6) } : null;
  for (const g of labG.children) {
    g.removeAttribute("visibility");
    if (g.getAttribute("display") === "none") continue;
    let box = null;
    for (const t of g.querySelectorAll("text")) {
      let b; try { b = t.getBBox(); } catch (_) { return; }
      if (!b || (!b.width && !b.height)) continue;
      box = box ? { x0: Math.min(box.x0, b.x), y0: Math.min(box.y0, b.y), x1: Math.max(box.x1, b.x + b.width), y1: Math.max(box.y1, b.y + b.height) }
                : { x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height };
    }
    if (!box) continue;
    const off = vb && vb.width && (box.x1 > vb.x + vb.width || box.x0 < vb.x || box.y0 < vb.y + topIn || box.y1 > vb.y + vb.height - botIn
      || (panel && box.x0 < panel.x1 && box.x1 > panel.x0 && box.y0 < panel.y1 && box.y1 > panel.y0));
    const hit = kept.some(k => box.x0 < k.x1 + pad && box.x1 > k.x0 - pad && box.y0 < k.y1 + pad && box.y1 > k.y0 - pad);
    if (off || hit) g.setAttribute("visibility", "hidden"); else kept.push(box);
  }
}
// The watch face sits under the toolbar. The toolbar grows a second row when the Chronograph and Winding
// buttons both show, so the face moves down with it instead of covering the Back / Front / Face buttons.
function placeFace() {
  const fc = document.getElementById("face"), tools = document.querySelector(".tools");
  if (!fc || !tools) return;
  const wide = !window.matchMedia || window.matchMedia("(min-width: 1000px)").matches;   // narrow: CSS puts the face along the bottom
  fc.style.top = wide ? (tools.offsetTop + tools.offsetHeight + 8) + "px" : "";
}
// Fit a box (mm) into the drawing, keeping clear of the toolbar on top and the readout below.
function fitBox(x0, y0, x1, y1, covered) {
  if (mirrored()) [x0, x1] = [-x1, -x0];
  const w = svg.clientWidth || 800, h = svg.clientHeight || 500;
  const tools = document.querySelector(".tools"), top = (tools ? tools.offsetHeight : 40) + 14, side = 12;
  let bottom = Math.max(38, (covered || 0) + 12);
  // keep the drawing clear of the watch face where there's room to (wide stages)
  // the face's placement follows the same breakpoint as the CSS (window width, not drawing width)
  const wide = !window.matchMedia || window.matchMedia("(min-width: 1000px)").matches;
  const fc = document.getElementById("face"), left = fc && wide ? fc.offsetLeft + fc.offsetWidth + 10 : side;
  if (fc && !wide) bottom = Math.max(bottom, h - fc.offsetTop + 8); // narrow: the face sits along the bottom
  const aw = Math.max(80, w - left - side), ah = Math.max(80, h - top - bottom);
  V.k = Math.min(aw / (x1 - x0), ah / (y1 - y0));
  V.cx = (x0 + x1) / 2 - (left - side) / 2 / V.k;
  V.cy = (y0 + y1) / 2 - (top - bottom) / 2 / V.k;
  applyView();
}
// the drawing's extent for the parts this watch has, in mm
function extent() {
  const f = W.features(), top = (f.chrono || f.central) ? X.chrono.runner[1] - 8.2 : G.barrel[1] - 9.2;
  const left = (f.auto || f.pr) ? X.auto.rotor[0] - X.auto.rotorR - 1.5 : X.dial.crownX - 2.4;
  const right = (f.month || f.retro) ? X.prog.cam[0] + X.prog.camR + 9 : Math.max(G.balance[0] + P.balanceR + 1.6, G.mc[0] + X.dial.ringOut + 8.5);
  const bottom = Math.max(G.mc[1] + X.dial.ringOut + 3.6, f.pr ? X.auto.diff[1] + 5 : -1e9);
  return [left, top, right, bottom];
}
const fitAll = () => { const e = extent(); fitBox(e[0], e[1], e[2], e[3]); };
const fitEsc = () => fitBox(G.esc[0] - 2.8, G.esc[1] - 3.6, G.balance[0] + 1.6, G.balance[1] + 2.4);
const fitMw = () => { const f = W.features(); fitBox(X.dial.crownX - 2.4, G.mc[1] - X.dial.ringOut - 0.6 - (f.month || f.retro ? 4 : 0), (f.month || f.retro) ? X.prog.cam[0] + X.prog.camR + 9 : G.mc[0] + X.dial.ringOut + 8.5, G.mc[1] + X.dial.ringOut + 3.6); };
const fitAuto = () => fitBox(X.auto.rotor[0] - X.auto.rotorR - 1.5, X.auto.rotor[1] - X.auto.rotorR - 1, X.auto.rotor[0] + X.auto.rotorR + 1.5, X.auto.diff[1] + 5);
const fitChr = () => fitBox(X.chrono.hourInter[0] - X.chrono.hourInterR - 4, X.chrono.runner[1] - 8.2, X.chrono.pushStart[0] + 9, X.chrono.hourHammerPivot[1] + 3.6);
function partFocus(key) { // center and radius (mm) to zoom to for a part
  const g = G, s = g.shapes;
  return ({ barrel: [g.barrel, s.barrelW.Ra], center: [g.center, s.centerW.Ra], third: [g.third, s.thirdW.Ra],
    fourth: [g.fourth, s.fourthW.Ra], escape: [g.esc, P.escTipR + 0.6], lever: [g.pallet, 2.6],
    balance: [g.balance, P.balanceR], hairspring: [g.balance, 3.0], motionWorks: [CM.add(g.mc, [-0.9, 0.5]), 3.6],
    cannon: [g.mc, 1.6], minuteWheel: [g.mw, 2.2], hourWheel: [g.mc, s.hourW.Ra],
    crown: [[X.dial.crownX + 2.5, X.dial.stemY], 3.2], windingPinion: [[X.dial.windPinion[0] + 0.6, X.dial.stemY], 2.0],
    slidingPinion: [[X.dial.slideEnd[1] - 0.6, X.dial.stemY], 2.0], crownWheel: [X.dial.crownWheel, 2.2], ratchet: [g.barrel, X.move.ratchetR + 0.4],
    settingLever: [[X.dial.crownX + 4, X.dial.stemY + 1], 3.2], settingWheel: [X.dial.settingWheel, 1.6], quickSet: [X.dial.quickSet, 1.6],
    stopLever: [X.move.stopTipOut, 2.4], driver24: [X.dial.driver24, X.dial.driver24R + 0.8], dateRing: [g.mc, X.dial.ringOut],
    dayStar: [X.dial.dayStar, 2.4], moonDisc: [X.dial.moonDisc, X.dial.moonR + 0.2], gmtInter: [X.dial.gmtInter, 1.4], gmtWheel: [g.mc, X.dial.gmtWheelR + 0.4],
    oscPinion: [X.chrono.oscIn, 1.4], chronoRunner: [X.chrono.runner, X.chrono.runnerR],
    switchCam: [X.chrono.cam, 1.6], startPusher: [X.chrono.pushStart, 1.8], resetPusher: [X.chrono.pushReset, 1.8],
    hammer: [X.chrono.hammerPivot, 3.2], hourHammer: [X.chrono.hourHammerPivot, 2.4], hourLock: [X.chrono.hourLockPivot, 1.8], hourDrive: [X.chrono.hourInter, X.chrono.hourInterR + 0.3], brake: [X.chrono.brakePivot, 2.4], minuteCounter: [X.chrono.minCounter, 2.0], hourCounter: [X.chrono.hourCounter, 2.0],
    rotor: [X.auto.rotor, X.auto.rotorR], reverserWheels: [CM.add(X.auto.rotor, [0, 1.6]), 4.6],
    autoReduction: [CM.add(X.auto.red1, [0.6, 0.6]), 3.0], prDiff: [X.auto.diff, 3.8], secondsDrive: [X.chrono.oscIn, 4.2], secondsWheel: [X.chrono.runner, X.chrono.wheelR],
    programCam: [X.prog.cam, X.prog.camR], grandLever: [CM.add(X.prog.leverPivot, [4.5, -1.3]), 5],
    dateStar: [X.prog.dateStar, X.prog.dateStarR + 0.3], snail: [X.prog.dateStar, 2.4], rack: [CM.add(X.prog.rackPivot, [-3, 1]), 4.5] })[key];
}
function zoomToPart(key) {
  const f = partFocus(key); if (!f) return;
  const r = Math.max(2.4, f[1] * 1.3);
  // on a phone the card sits over the bottom of the drawing: aim for the part of it still showing
  let covered = 0;
  if (!card.hidden) {
    const sr = svg.getBoundingClientRect(), cr = card.getBoundingClientRect();
    if (cr.left < sr.right && cr.right > sr.left && cr.top < sr.bottom) covered = Math.min(sr.height * 0.6, sr.bottom - Math.max(cr.top, sr.top));
  }
  fitBox(f[0][0] - r, f[0][1] - r, f[0][0] + r, f[0][1] + r, covered);
}
$("vFit").onclick = fitAll; $("vEsc").onclick = fitEsc; $("vMw").onclick = fitMw; $("vChr").onclick = fitChr; $("vAuto").onclick = fitAuto;
$("sideBack").onclick = () => setSide("back"); $("sideFront").onclick = () => setSide("front"); $("sideFace").onclick = () => setSide("face");
