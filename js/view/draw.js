"use strict";
// ---------- drawing ----------
const svg = $("plan"); let R = {}, labG;
function tagPart(node, key, focusable) {
  const e = GL.PARTS[key];
  node.setAttribute("data-part", key);
  if (focusable) {
    node.setAttribute("tabindex", "0");
    node.setAttribute("role", "button");
    node.setAttribute("aria-label", `${e.name}. ${GL.plain(e.short)}`);
  } else node.setAttribute("aria-hidden", "true");
  return node;
}
function draw() {
  svg.innerHTML = ""; R = {};
  const defs = el("defs", {}, svg);
  const pat = el("pattern", { id: "mm", width: 1, height: 1, patternUnits: "userSpaceOnUse" }, defs);
  el("path", { d: "M1 0L0 0 0 1", class: "gl", fill: "none" }, pat);
  const pat5 = el("pattern", { id: "mm5", width: 5, height: 5, patternUnits: "userSpaceOnUse" }, defs);
  el("rect", { width: 5, height: 5, fill: "url(#mm)" }, pat5);
  el("path", { d: "M5 0L0 0 0 5", class: "glm", fill: "none" }, pat5);
  el("rect", { x: -110, y: -60, width: 220, height: 140, fill: "url(#mm5)", "aria-hidden": "true" }, svg);
  const scene = el("g", {}, svg), g = G, s = g.shapes, A = P.angles, sw = "0.9";
  R.scene = scene;
  const at = p => `translate(${f4(p[0])} ${f4(p[1])})`;
  const grp = (p, key) => { const o = el("g", { transform: at(p) }, scene); if (key) tagPart(o, key, true); return el("g", {}, o); };

  for (const [a, b] of [[g.barrel, g.center], [g.center, g.third], [g.third, g.fourth], [g.fourth, g.esc], [g.esc, g.balance], [g.mc, g.mw]])
    el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: "center", "stroke-width": "0.6" }, scene);
  el("line", { x1: g.center[0], y1: g.center[1], x2: g.mc[0], y2: g.mc[1], class: "lead", "stroke-width": "1" }, scene);

  // barrel with mainspring
  R.barrel = grp(g.barrel, "barrel");
  el("path", { d: s.barrelW.ring, class: "wheel", "stroke-width": sw }, R.barrel);
  const drumR = s.barrelW.R * 0.80;
  el("path", { d: CM.circ(drumR), class: "wheel", "stroke-width": sw }, R.barrel);
  let sp = "";
  for (let i = 0; i <= 360; i++) { const u = i / 360, a = u * 2 * Math.PI * P.springTurns, r = 0.9 + u * (drumR - 1.05); sp += (i ? "L" : "M") + f4(r * Math.cos(a)) + " " + f4(r * Math.sin(a)); }
  el("path", { d: sp, class: "spring", "stroke-width": "0.8" }, R.barrel);
  el("path", { d: CM.circ(0.75), class: "steel", "stroke-width": sw }, R.barrel);
  el("path", { d: "M-0.25 -0.25H0.25V0.25H-0.25Z", class: "hole", "stroke-width": sw }, R.barrel);
  drawRatchet(scene);

  const arbor = (key, pos, wheel, pin) => {
    R[key] = grp(pos, key);
    if (wheel) { el("path", { d: wheel.ring, class: "wheel", "stroke-width": sw }, R[key]); el("path", { d: wheel.arms, class: "wheel", "stroke-width": sw }, R[key]); }
    if (pin) el("path", { d: pin.d, class: "pinion", "stroke-width": sw }, R[key]);
    el("path", { d: CM.circ(0.12), class: "hole", "stroke-width": sw }, R[key]);
  };
  arbor("center", g.center, s.centerW, s.centerP);
  arbor("third", g.third, s.thirdW, s.thirdP);
  arbor("fourth", g.fourth, s.fourthW, s.fourthP);

  R.esc = grp(g.esc, "escape");
  R.escW = el("g", {}, R.esc);
  el("path", { d: s.escW.ring, class: "wheel", "stroke-width": sw }, R.escW);
  el("path", { d: s.escW.arms, class: "wheel", "stroke-width": sw }, R.escW);
  el("path", { d: s.escP.d, class: "pinion", "stroke-width": sw }, R.esc);
  el("path", { d: CM.circ(0.1), class: "hole", "stroke-width": sw }, R.esc);

  // pallet lever in its own frame: x toward the balance, origin at the pivot
  R.lever = grp(g.pallet, "lever");
  // stones from the model: locking face with draw, impulse face across the inner end (Abbeyclock's construction)
  const stone = q => ({ d: "M" + q.map(v => f4(v[0]) + " " + f4(v[1])).join("L") + "Z",
    base: [(q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2] });
  const sIn = stone(g.stones.A), sOut = stone(g.stones.B), fx = P.palletToBalance - P.rollerR;
  const body = `M${f4(sIn.base[0])} ${f4(sIn.base[1] - 0.12)}L0.05 -0.28 L${f4(fx - 0.45)} -0.17 L${f4(fx + 0.05)} -0.36 L${f4(fx + 0.18)} -0.30 L${f4(fx - 0.05)} -0.13 L${f4(fx - 0.05)} 0.13 L${f4(fx + 0.18)} 0.30 L${f4(fx + 0.05)} 0.36 L${f4(fx - 0.45)} 0.17 L0.05 0.28 L${f4(sOut.base[0])} ${f4(sOut.base[1] + 0.12)} L${f4(sOut.base[0] + 0.2)} ${f4(sOut.base[1] - 0.1)} L-0.1 0 L${f4(sIn.base[0] + 0.2)} ${f4(sIn.base[1] + 0.1)}Z`;
  el("path", { d: body, class: "steel", "stroke-width": sw }, R.lever);
  el("path", { d: sIn.d, class: "jewel" }, R.lever);
  el("path", { d: sOut.d, class: "jewel" }, R.lever);
  el("line", { x1: fx - 0.55, y1: 0, x2: fx - 0.2, y2: 0, stroke: "var(--steel)", "stroke-width": "1.6" }, R.lever);
  el("path", { d: CM.circ(0.12), class: "hole", "stroke-width": sw }, R.lever);
  const lv = A.lev * D2R;
  for (const sg of [-1, 1]) { // banking pins just outside the lever's full swing
    const a = lv + sg * (g.L + 0.175), r = 1.7;
    el("path", { d: CM.circ(0.09), class: "steel", "stroke-width": sw, transform: at(CM.add(g.pallet, [r * Math.cos(a), r * Math.sin(a)])) }, scene);
  }

  // hairspring (its own part, behind the balance) and balance
  const bo = el("g", { transform: at(g.balance) }, scene), BR = P.balanceR;
  const hs = tagPart(el("g", {}, bo), "hairspring", true);
  el("circle", { r: 2.85, class: "hit" }, hs);
  R.spring = el("path", { class: "spring", "stroke-width": "0.9" }, hs);
  R.studA = (A.lev + 60) * D2R;
  el("path", { d: CM.circ(0.16), class: "steel", "stroke-width": sw, transform: at(CM.polar(2.75, R.studA)) }, hs);
  const balPart = tagPart(el("g", {}, bo), "balance", true);
  R.bal = el("g", {}, balPart);
  el("path", { d: CM.circ(BR) + CM.circ(BR - 0.32), class: "wheel", "stroke-width": sw, "fill-rule": "evenodd" }, R.bal);
  el("path", { d: CM.armsPath(3, 0.3, BR - 0.28, 0.13, 0.1, Math.PI / 6), class: "wheel", "stroke-width": sw }, R.bal);
  for (let i = 0; i < 4; i++) el("path", { d: CM.circ(0.24), class: "wheel", "stroke-width": sw, transform: at(CM.polar(BR - 0.5, Math.PI / 4 + i * Math.PI / 2)) }, R.bal);
  el("path", { d: CM.circ(P.rollerR + 0.1), class: "steel", "stroke-width": sw }, R.bal);
  el("path", { d: `M${P.rollerR - 0.08} -0.07H${P.rollerR + 0.16}V0.07H${P.rollerR - 0.08}Z`, class: "jewel" }, R.bal);
  el("path", { d: CM.circ(0.36), class: "steel", "stroke-width": sw }, R.bal);
  el("path", { d: CM.circ(0.08), class: "hole", "stroke-width": sw }, R.bal);

  drawStopLever(scene);
  drawDialUnder(scene);
  // motion works, dial side
  R.hour = grp(g.mc, "hourWheel");
  el("path", { d: s.hourW.ring, class: "wheel", "stroke-width": sw }, R.hour);
  el("path", { d: s.hourW.arms, class: "wheel", "stroke-width": sw }, R.hour);
  R.mw = grp(g.mw, "minuteWheel");
  el("path", { d: s.minuteW.ring, class: "wheel", "stroke-width": sw }, R.mw);
  el("path", { d: s.minuteW.arms, class: "wheel", "stroke-width": sw }, R.mw);
  el("path", { d: s.minuteP.d, class: "pinion", "stroke-width": sw }, R.mw);
  el("path", { d: CM.circ(0.12), class: "hole", "stroke-width": sw }, R.mw);
  R.cannon = grp(g.mc, "cannon");
  el("path", { d: s.cannon.d, class: "pinion", "stroke-width": sw }, R.cannon);
  el("path", { d: CM.circ(0.18), class: "hole", "stroke-width": sw }, R.cannon);
  drawChrono(scene);
  drawCentral(scene);
  drawAuto(scene);
  drawPRDiff(scene);
  drawProgram(scene);

  R.dialLayer = el("g", {}, svg);
  drawLabels();
}

// Callout labels: text in two rows above and below the train, each with a leader to its part.
function calloutSpecs() {
  const g = G, s = g.shapes, T = P.teeth, top = g.barrel[1] - 7.6;
  return [
    { key: "barrel", at: [g.barrel[0] - 5.5, top], side: "top", sub: `${T.barrel} teeth`, c: g.barrel, r: s.barrelW.Ra },
    { key: "center", at: [g.center[0] - 5.5, top], side: "top", sub: "1 turn an hour", c: g.center, r: s.centerW.Ra },
    { key: "escape", at: [g.esc[0] - 5.0, top], side: "top", sub: `${T.esc} teeth`, c: g.esc, r: P.escTipR },
    { key: "balance", at: [g.balance[0] - 0.6, top], side: "top", sub: `${(P.bph / 7200).toFixed(1)} Hz`, c: g.balance, r: P.balanceR },
    { key: "third", at: [g.third[0] - 2.5, g.third[1] + 4.7], side: "bottom", sub: `${T.thirdW}/${T.thirdP}`, c: g.third, r: s.thirdW.Ra },
    { key: "fourth", at: [g.fourth[0] + 1.1, g.fourth[1] + 5.6], side: "bottom", sub: "1 turn a minute", c: g.fourth, r: s.fourthW.Ra },
    { key: "lever", at: [g.pallet[0] - 1.0, g.balance[1] + 6.3], side: "bottom", sub: "", c: g.pallet, r: 0 },
    { key: "ratchet", at: [g.barrel[0] - 10.6, g.barrel[1] + 4.2], side: "bottom", sub: "wound by the crown", c: g.barrel, r: X.move.ratchetR },
    { key: "stopLever", at: [g.balance[0] + 1.0, g.balance[1] + 8.4], side: "bottom", sub: "stops the balance", c: X.move.stopTipOut, r: 0 },
    { key: "crown", at: [X.dial.crownX - 1.2, X.dial.stemY + 2.6], side: "bottom", sub: "tap to pull · drag to turn", c: [X.dial.crownX + 0.8, X.dial.stemY + 1.15], r: 0 },
    { key: "crownWheel", at: [X.dial.crownX - 1.2, X.dial.crownWheel[1] - 3.4], side: "top", sub: "", c: X.dial.crownWheel, r: X.dial.crownWheelR },
    { key: "motionWorks", at: [g.mc[0] - 3.2, g.mc[1] + X.dial.ringOut + 1.2], side: "bottom", sub: "under the dial", c: g.mc, r: s.hourW.Ra },
    { key: "dateRing", need: "date", at: [g.mc[0] + X.dial.ringOut + 0.9, g.mc[1] + 0.4], side: "bottom", sub: "1 to 31", c: g.mc, r: X.dial.ringOut },
    { key: "driver24", need: "calendar", at: [g.mc[0] + X.dial.ringOut + 0.9, g.mc[1] - 3.6], side: "top", sub: "1 turn a day", c: X.dial.driver24, r: X.dial.driver24R },
    { key: "dayStar", need: "day", at: [g.mc[0] + X.dial.ringOut + 0.9, g.mc[1] - 7.9], side: "top", sub: "", c: X.dial.dayStar, r: X.dial.dayDiscR + 0.5 },
    { key: "moonDisc", need: "moon", at: [g.mc[0] + X.dial.ringOut + 0.9, g.mc[1] + 5.0], side: "bottom", sub: "59 teeth", c: X.dial.moonDisc, r: X.dial.moonR },
    { key: "gmtWheel", need: "gmt", at: [g.mc[0] + X.dial.ringOut + 0.9, g.mc[1] + 8.8], side: "bottom", sub: "1 turn a day", c: g.mc, r: X.dial.gmtWheelR },
    { key: "chronoRunner", need: "chrono", at: [X.chrono.runner[0] - 6.5, X.chrono.runner[1] - 6.2], side: "top", sub: "stopwatch seconds", c: X.chrono.runner, r: X.chrono.wheelR },
    { key: "switchCam", need: "chrono", at: [X.chrono.column[0] - 3.2, X.chrono.runner[1] - 6.2], side: "top", sub: "start, stop, reset", c: X.chrono.column, r: X.chrono.columnR },
    { key: "startPusher", need: "chrono", at: [X.chrono.pushStart[0] + 2.2, X.chrono.pushStart[1] - 0.5], side: "bottom", sub: "tap to press", c: [X.chrono.pushStart[0] + 1.6, X.chrono.pushStart[1]], r: 0 },
    { key: "resetPusher", need: "chrono", at: [X.chrono.pushReset[0] + 2.2, X.chrono.pushReset[1] - 0.5], side: "bottom", sub: "tap to press", c: [X.chrono.pushReset[0] + 1.6, X.chrono.pushReset[1]], r: 0 },
    { key: "minuteCounter", need: "chrono", at: [X.chrono.minCounter[0] - 1.5, X.chrono.minCounter[1] - 3.6], side: "top", sub: "30 minutes", c: X.chrono.minCounter, r: X.chrono.minCounterR },
    { key: "hourCounter", need: "chrono", at: [X.chrono.hourInter[0] - X.chrono.hourInterR - 5.5, X.chrono.hourInter[1] - 2.4], side: "top", sub: "12 hours, from the barrel", c: X.chrono.hourCounter, r: X.chrono.hourCounterR },
    { key: "hammer", need: "chrono", at: [X.chrono.hammerPivot[0] - 2.0, X.chrono.hammerPivot[1] + 2.4], side: "bottom", sub: "seconds and minutes", c: X.chrono.hammerPivot, r: 0.55 },
    { key: "hourHammer", need: "chrono", at: [X.chrono.hourHammerPivot[0] - 1.0, X.chrono.hourHammerPivot[1] + 2.0], side: "bottom", sub: "", c: X.chrono.hourHammerPivot, r: 0.55 },
    { key: "rotor", need: "auto", at: [X.auto.rotor[0] - X.auto.rotorR - 1, X.auto.rotor[1] + X.auto.rotorR * 0.75], side: "bottom", sub: "automatic winding", c: X.auto.rotor, r: X.auto.rotorR * 0.4 },
    { key: "prDiff", need: "pr", at: [X.auto.diff[0] - 11, X.auto.diff[1] + 2.4], side: "bottom", sub: "drives the reserve hand", c: X.auto.diff, r: X.auto.sunA },
    { key: "secondsWheel", need: "central", at: [X.chrono.runner[0] - 6.5, X.chrono.runner[1] - 6.2], side: "top", sub: "seconds on the center", c: X.chrono.runner, r: 0.6 },
    { key: "monthStar", need: "monthStar", at: [X.prog.cam[0] + X.prog.camR + 1.2, X.prog.cam[1] + 0.6], side: "bottom", sub: "12 teeth", c: X.prog.cam, r: X.prog.camR },
    { key: "programCam", need: "program", at: [X.prog.cam[0] + X.prog.camR + 1.2, X.prog.cam[1] + 0.6], side: "bottom", sub: "month lengths", c: X.prog.cam, r: X.prog.camR },
    { key: "grandLever", need: "program", at: [X.prog.leverPivot[0] - 3.2, X.prog.leverPivot[1] + 3.0], side: "bottom", sub: "", c: X.prog.leverPivot, r: 0 },
    { key: "dateStar", need: "dateStar", at: [X.prog.dateStar[0] - 9.5, X.prog.dateStar[1] - 3.6], side: "top", sub: "31 points", c: X.prog.dateStar, r: X.prog.dateStarR },
    { key: "rack", need: "retro", at: [X.prog.rackPivot[0] + 1.2, X.prog.rackPivot[1] - 2.2], side: "top", sub: "retrograde date", c: X.prog.rackPivot, r: 0 }
  ];
}
// Most useful labels first: when labels would collide, the later ones wait until you zoom in.
const LABEL_PRIORITY = ["crown", "barrel", "balance", "escape", "center", "dateRing", "chronoRunner", "secondsWheel", "rotor", "programCam", "monthStar", "motionWorks", "fourth", "third", "lever",
  "prDiff", "dateStar", "rack", "grandLever",
  "dayStar", "moonDisc", "gmtWheel", "startPusher", "resetPusher", "driver24", "switchCam", "stopLever", "ratchet", "crownWheel", "minuteCounter", "hourCounter", "hammer", "hourHammer"];
function drawLabels() {
  labG = el("g", { class: "labels" }, svg);
  const specs = calloutSpecs().sort((a, b) => LABEL_PRIORITY.indexOf(a.key) - LABEL_PRIORITY.indexOf(b.key));
  for (const L of specs) {
    const gL = tagPart(el("g", { "data-side": L.side, "data-x": L.at[0], "data-y": L.at[1] }, labG), L.key, false);
    if (L.need) needs(gL, L.need);
    const dx = L.at[0] - L.c[0], dy = L.at[1] - L.c[1], n = Math.hypot(dx, dy) || 1;
    const tip = [L.c[0] + dx / n * L.r, L.c[1] + dy / n * L.r];
    el("line", { x1: L.at[0], y1: L.at[1], x2: tip[0], y2: tip[1], class: "leader" }, gL);
    el("circle", { cx: tip[0], cy: tip[1], r: 0.09, class: "leader-dot" }, gL);
    el("text", { class: "lab" }, gL).textContent = GL.PARTS[L.key].name;
    if (L.sub) el("text", { class: "lab2" }, gL).textContent = L.sub;
  }
}

function featureOn(n, f) {
  if (n === "quick") return f.date || f.day || f.gmt;
  if (n === "dateStar") return f.month || f.retro;
  if (n === "autoOrPr") return f.auto || f.pr;
  return !!f[n];
}
function applyVisibility() {
  const f = W.features();
  svg.querySelectorAll("[data-needs]").forEach(n => {
    const on = featureOn(n.getAttribute("data-needs"), f);
    if (on) n.removeAttribute("display"); else n.setAttribute("display", "none");
    const parts = n.matches("[data-part]") ? [n, ...n.querySelectorAll("[data-part]")] : [...n.querySelectorAll("[data-part]")];
    for (const p of parts) if (p.getAttribute("role") === "button") { if (on) p.setAttribute("tabindex", "0"); else p.removeAttribute("tabindex"); }
  });
}
