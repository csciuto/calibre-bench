"use strict";
// ---------- complications and crown controls ----------
const cfgWrap = $("cfgRadios");
for (const c of CX.CONFIGS) {
  const lab = document.createElement("label");
  lab.innerHTML = `<input type="radio" name="cfg" value="${c.id}" id="cfg-${c.id}"> ${esc(c.name)}${c.desc ? ` <small class="muted">(${esc(c.desc)})</small>` : ""}${c.id === "complete" ? `<button type="button" class="info" data-term="completeCalendar" aria-label="What is a complete calendar?">i</button>` : ""}`;
  cfgWrap.appendChild(lab);
}
cfgWrap.addEventListener("change", e => { if (e.target.name === "cfg") { W.setConfig(e.target.value); applyFeatures(); } });
for (const id of ["chrOff", "chrOn", "chrFly"]) $(id).addEventListener("change", e => { W.setOption("chrono", e.target.value); applyFeatures(); });
const calWrap = $("calRadios");
for (const c of CX.CAL_TYPES) {
  const lab = document.createElement("label");
  lab.innerHTML = `<input type="radio" name="caltype" value="${c.id}" id="cal-${c.id}"> ${esc(c.name)}`;
  calWrap.appendChild(lab);
}
calWrap.addEventListener("change", e => { W.setOption("calType", e.target.value); applyFeatures(); });
for (const [id, key] of [["optRetro", "retro"], ["optCentral", "central"], ["optPR", "pr"]]) $(id).addEventListener("change", e => { W.setOption(key, e.target.checked); applyFeatures(); });
for (const id of ["windManual", "windAuto"]) $(id).addEventListener("change", e => { W.setOption("auto", e.target.value === "auto"); applyFeatures(); });
const wristWrap = $("wristRadios");
for (const [k, v] of Object.entries(CX.WRIST)) {
  const lab = document.createElement("label");
  lab.innerHTML = `<input type="radio" name="wrist" value="${k}" id="wrist-${k}"> ${esc(v.name)}`;
  wristWrap.appendChild(lab);
}
wristWrap.addEventListener("change", e => { W.setOption("wrist", e.target.value); syncControls(); });
$("corrMonth").onclick = () => { W.correct("month"); render(); };
$("corrYear").onclick = () => { W.correct("year"); render(); };
$("crownSeg").addEventListener("change", e => { W.setCrown(+e.target.value); syncControls(); render(); });
const QNAMES = { date: "advances the date", day: "advances the day", gmt: "moves the GMT hand an hour", calday: "advances the whole calendar a day", moon: "moves the moon on a day", none: "does nothing" };
function crownHint(extra) {
  const f = W.features(), q = CX.quickSet(f);
  let h;
  if (W.crownPos === 0) h = `<b>Pushed in.</b> ` + marked(`Forward winds the mainspring {{wsSet}}${W.springLeft >= P.springTurns - 1e-6 ? (f.auto ? " (full; the bridle slips {{wikiAuto}})" : " (fully wound)") : ""}. Back just slips {{sjxKeyless}}.`);
  else if (W.crownPos === 1) h = `<b>First click.</b> ` + marked(`Forward ${QNAMES[q.fwd || "none"]}. Back ${QNAMES[q.back || "none"]}. {{app}}`) + (W.quickSetRisky() ? ` <span class="warn">${marked("Between about 9 pm and 3 am the date wheels are already engaged; quick-setting could damage a real watch {{wsDanger}}.")}</span>` : "");
  else h = `<b>Pulled out.</b> ` + marked(`The stop lever holds the balance {{mpStop}}. Forward and back move the hands five minutes a tap; hold to spin {{app}}.`);
  $("crownHint").innerHTML = h + ` <span class="small muted">${marked("In the drawing, drag the crown up or down, or scroll over it, to turn it {{app}}.")}</span>` + (extra ? ` <span class="warn">${marked(extra)}</span>` : "");
}
const setDis = (id, dis) => { const inp = $(id); inp.disabled = dis; inp.closest("label").classList.toggle("dis", dis); };
function syncControls() {
  const f = W.features(), ps = CX.crownPositions(f), a = CX.allowed(W.config, f.chrono);
  const cfgInput = $("cfg-" + W.config); if (cfgInput) cfgInput.checked = true;
  setDis("chrOn", !a.chrono); setDis("chrFly", !a.flyback);
  $("chrOff").checked = W.opts.chrono === "off"; $("chrOn").checked = W.opts.chrono === "standard"; $("chrFly").checked = W.opts.chrono === "flyback";
  $("chrNote").innerHTML = marked(a.chrono ? (f.flyback ? "Flyback: press reset while running to restart from zero in one press {{wikiFlyback}}." : "Modeled on the Valjoux 7750: running seconds at 9, 30-minute counter at 12, 12-hour counter at 6 {{mono7750}}.")
    : `Not offered with ${CX.config(W.config).name.toLowerCase()} here. The 7750 family covers date {{grail7753}}, day-date and date + GMT {{mono7750}}, and full calendar with moon {{grail7751}}; time only is this app's choice {{app}}.`);
  for (const c of CX.CAL_TYPES) { setDis("cal-" + c.id, c.id !== "simple" && !a.calType); $("cal-" + c.id).checked = f.calType === c.id; }
  const CAL_NOTES = { simple: "Every month gets 31 days, so it needs correcting after shorter months {{wikiAnnual}}.",
    annual: "Knows 30- and 31-day months, and needs correcting only on 1 March {{wikiAnnual}}.",
    perpetual: "Knows leap years too, and won't need adjusting until 2100 {{wikiAnnual}}." };
  $("calNote").innerHTML = marked(a.calType ? CAL_NOTES[f.calType] : "Needs a layout with a date. {{app}}");
  setDis("optRetro", !a.retro); $("optRetro").checked = f.retro;
  setDis("optCentral", !a.central); $("optCentral").checked = f.central;
  setDis("optPR", !a.pr); $("optPR").checked = f.pr;
  $("windAuto").checked = f.auto; $("windManual").checked = !f.auto;
  $("wristRadios").hidden = !f.auto;
  const wr = $("wrist-" + W.opts.wrist); if (wr) wr.checked = true;
  document.querySelectorAll('#crownSeg input').forEach(inp => { inp.disabled = !ps.includes(+inp.value); inp.checked = +inp.value === W.crownPos; });
  $("moonRow").hidden = !f.moon; $("dayRow").hidden = !f.dayPusher; $("chronoRow").hidden = !f.chrono; $("faceChrono").hidden = !f.chrono; $("corrRow").hidden = !f.program; $("corrYear").hidden = !f.perpetual;
  $("vChr").hidden = !(f.chrono || f.central); $("vChr").textContent = f.chrono ? "Chronograph" : "Center seconds";
  $("vAuto").hidden = !(f.auto || f.pr);
  placeFace();
  crownHint(); saveLink();
}
function applyFeatures() {
  const spot = (CX.dialLayout(W.features()).moon || {}).spot;
  if (spot && spot !== X.dial.moonSpot) rebuild();
  applyVisibility(); updateCamShape(); applyView(); buildDial(); syncControls();
  if (!card.hidden && C.mode === "part" && !GL.present(C.key, W.features())) closeCard(false);
  else if (!card.hidden && C.mode === "part") openPart(C.key, {});
  render();
}
function doTurn(dir) {
  const res = W.turnCrown(dir * (W.crownPos === 2 ? 1 / 12 : 0.5));
  crownHint(res.action === "none" ? "Nothing is connected that way in this position. {{app}}" : res.action === "wind" && res.full ? (res.slipping ? "Full: the slipping bridle lets the spring slide along the barrel wall {{wikiAuto}}." : "The mainspring is full; the crown won't turn further {{app}}.") : "");
  render();
}
for (const [id, dir] of [["turnFwd", 1], ["turnBack", -1]]) {
  const b = $(id); let hold = null, rep = null;
  const stop = () => { clearTimeout(hold); clearInterval(rep); hold = rep = null; };
  b.addEventListener("pointerdown", e => { e.preventDefault(); doTurn(dir); hold = setTimeout(() => { rep = setInterval(() => doTurn(dir), 90); }, 350); });
  for (const ev of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(ev, stop);
  b.addEventListener("click", e => { if (e.detail === 0) doTurn(dir); }); // keyboard
}
const pressed = {};
function pushStart() {
  const starting = !W.chrono.running;
  W.pushStart(); pressed.start = performance.now();
  $("chrMsg").innerHTML = starting ? marked(`Started. The oscillating pinion meshed by turning the seconds wheel ${Math.abs(W.chrono.lastJump).toFixed(2)}° (${W.chrono.lastJumpSeconds >= 0 ? "+" : ""}${W.chrono.lastJumpSeconds.toFixed(3)} s) {{calc}}.`) : "";
  render();
}
function pushReset() {
  pressed.reset = performance.now();
  const wasRunning = W.chrono.running, ok = W.pushReset();
  $("chrMsg").innerHTML = !ok ? marked("Reset does nothing while a standard chronograph runs. Stop it first, or choose flyback {{gpChrono}}.")
    : wasRunning ? marked(`Flyback: back to zero and running again {{wikiFlyback}}. The pinion re-meshed ${Math.abs(W.chrono.lastJumpSeconds).toFixed(2)} s off zero {{calc}}.`) : "";
  render();
}
$("chrStart").onclick = pushStart; $("chrReset").onclick = pushReset;
$("fStart").onclick = pushStart; $("fReset").onclick = pushReset;
// run-down banner: push the crown in and wind to full
$("windUp").onclick = () => {
  if (W.crownPos !== 0) { W.setCrown(0); syncControls(); }
  while (!W.turnCrown(0.5).full);
  crownHint(""); render();
};
// moon: set it with the crown at the first click, turning back; "Match" does the turning for you
let moonKey = "";
const moonKeyNow = () => [W.cal.moon, W.cal.date, W.cal.month, W.cal.year, Math.floor(W.handTime() / 3600)].join("|");
function moonStatus(msg) {
  moonKey = moonKeyNow();
  const m = W.moonCheck(), nm = GL.phaseName, days = a => a.toFixed(1) + " days";
  const dt = m.when.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  $("moonText").innerHTML = `Watch: <b>${nm(m.shown / 29.5)}</b>, ${days(m.shown)} old. Real moon on ${esc(dt)}: <b>${nm(m.realAge / 29.5)}</b>, ${days(m.realAge)} old. `
    + (m.steps === 0 ? marked("Within half a day, as close as a one-tooth-a-day disc gets {{calc}}.") : marked(`${m.steps} turn${m.steps === 1 ? "" : "s"} back at the first click would match it {{calc}}.`))
    + (msg ? ` <span class="ok">${msg}</span>` : "");
  $("moonMatch").disabled = m.steps === 0;
}
$("moonMatch").onclick = () => {
  const n = W.matchMoon();
  render(); moonStatus(n ? `Moved it ${n} day${n === 1 ? "" : "s"}.` : "");
};
$("moonBack").onclick = () => { if (W.crownPos !== 1) { W.setCrown(1); syncControls(); } doTurn(-1); };
$("dayCorrect").onclick = () => { W.dayCorrect(); render(); };
// parts that do something when tapped, besides explaining themselves
function actOn(key) {
  if (key === "crown") { W.cycleCrown(); syncControls(); render(); }
  if (key === "startPusher") pushStart();
  if (key === "resetPusher") pushReset();
}

function rebuild() {
  const view = { ...V };
  G = CM.build(P); X = CX.buildGeometry(P, G, (CX.dialLayout(W.features()).moon || {}).spot); draw(); renderTable();
  ref = CM.refState(P, G);
  const probe = CM.state(P, G, 600);
  handSign = { m: Math.sign(probe.center - ref.center) || 1, h: Math.sign(probe.hour - ref.hour) || 1, s: Math.sign(probe.fourth - ref.fourth) || 1 };
  // the date driving wheel's fingers are mounted so each one meets its target at midnight
  const d24At0 = dialAngles(0).driver24;
  for (const [k, a] of Object.entries(X.dial.fingerAngles)) R.fingers[k].setAttribute("transform", `rotate(${f4(a - d24At0)})`);
  applyVisibility();
  Object.assign(V, view); applySide();
  if (!card.hidden && C.mode === "part") { highlight(C.key); $("cardStats").innerHTML = statsHtml(GL.PARTS[C.key]); }
}
const pad = n => String(Math.floor(n)).padStart(2, "0");
// Dial-side wheel angles from hand time: the cannon pinion carries the minute hand, everything else follows by its mesh.
function dialAngles(Hs) {
  const T = P.teeth, A = P.angles, d = X.dial;
  const cannon = ref.center + handSign.m * Hs / 3600 * 360;
  const minute = CM.meshDrivenFromDriver(cannon, A.mw, T.cannon, T.minuteW);
  const hour = CM.meshDrivenFromDriver(minute, A.mw + 180, T.minuteP, T.hourW);
  const driver24 = CM.meshDrivenFromDriver(hour, -30, T.hourW, d.driver24Z);
  const gmtInter = CM.meshDrivenFromDriver(hour, 230, T.hourW, d.gmtInterZ);
  const gmtWheel = CM.meshDrivenFromDriver(gmtInter, 50, d.gmtInterPZ, d.gmtWheelZ);
  const setting = CM.meshDrivenFromDriver(minute, 165, T.minuteW, CX.KEYLESS.settingWheel);
  return { cannon, minute, hour, driver24, gmtInter, gmtWheel, setting };
}
const hatch = (x0, x1, y0, y1, phase, gap, vertical) => {
  let d = "";
  if (vertical) for (let x = x0 + ((phase % 1) + 1) % 1 * gap; x < x1; x += gap) d += `M${f4(x)} ${f4(y0)}V${f4(y1)}`;
  else for (let y = y0 + ((phase % 1) + 1) % 1 * gap; y < y1; y += gap) d += `M${f4(x0)} ${f4(y)}H${f4(x1)}`;
  return d;
};
function render() {
  st = CM.state(P, G, W.tau);
  const r = W.read(), f = W.features(), dx = X.dial;
  if (f.moon && moonKeyNow() !== moonKey) moonStatus();
  const A = P.angles;
  const rot = (n, a) => R[n].setAttribute("transform", `rotate(${(a % 360).toFixed(4)})`);
  rot("barrel", st.barrel); rot("center", st.center); rot("third", st.third); rot("fourth", st.fourth); rot("esc", st.esc);
  R.escW.setAttribute("transform", `rotate(${(st.escWheelOffset % 360).toFixed(4)})`);
  R.lever.setAttribute("transform", `rotate(${(A.lev + st.lever / D2R).toFixed(4)})`);
  R.bal.setAttribute("transform", `rotate(${(A.lev + 180 - st.theta).toFixed(3)})`);
  const da = dialAngles(r.handTime);
  rot("cannon", da.cannon); rot("mw", da.minute); rot("hour", da.hour);
  R.driver24.setAttribute("transform", `rotate(${f4(da.driver24 % 360)})`);
  R.gmtInter.setAttribute("transform", `rotate(${f4(da.gmtInter % 360)})`);
  R.gmtWheel.setAttribute("transform", `rotate(${f4((da.gmtWheel + handSign.h * r.gmtHours * 15) % 360)})`);
  R.settingWheel.setAttribute("transform", `rotate(${f4(da.setting % 360)})`);
  R.dateRing.setAttribute("transform", `rotate(${f4(r.dateRing)})`);
  R.dayStar.setAttribute("transform", `rotate(${f4(-r.dayStar)})`);
  R.moonDisc.setAttribute("transform", `rotate(${f4(-r.moonDisc)})`);
  // winding and setting
  const pull = dx.stemPull[W.crownPos];
  R.ratchet.setAttribute("transform", `rotate(${f4(r.ratchet % 360)})`);
  R.crownWheel.setAttribute("transform", `rotate(${f4(-r.ratchet * CX.KEYLESS.ratchet / CX.KEYLESS.crownWheel % 360)})`);
  R.quickSet.setAttribute("transform", `rotate(${f4(W.quickTurns * 360 * CX.KEYLESS.slidingPinion / CX.KEYLESS.quickSetWheel % 360)})`);
  R.rocker.setAttribute("transform", `rotate(${W.crownPos === 1 ? W.lastQuick * 25 : 0})`);
  R.stem.setAttribute("transform", `translate(${-pull} 0)`);
  R.knurl.setAttribute("d", hatch(dx.crownX - pull, dx.crownX + 1.6 - pull, dx.stemY - 1.1, dx.stemY + 1.1, -r.crownAngle / 360 * 3, 0.36, false));
  R.windHatch.setAttribute("d", hatch(dx.windPinion[0], dx.windPinion[1], dx.stemY - 0.4, dx.stemY + 0.4, r.ratchet / 360 * CX.KEYLESS.ratchet / CX.KEYLESS.windPinion * 3, 0.22, false));
  R.slide.setAttribute("transform", `translate(${f4(dx.slideEnd[W.crownPos])} 0)`);
  R.slideHatch.setAttribute("d", hatch(-dx.slideLen, -dx.slideLen * 0.62, dx.stemY - 0.42, dx.stemY + 0.42, -r.crownAngle / 360 * 3, 0.22, false));
  const K = dx.keyless, ci = W.crownPos;
  R.settingLever.setAttribute("transform", `rotate(${f4((K.th[ci] - K.th[1]) / D2R)})`);
  R.yoke.setAttribute("transform", `rotate(${f4((K.ph[ci] - K.ph[1]) / D2R)})`);
  const tip = W.hacked() ? X.move.stopTipIn : X.move.stopTipOut, hp = X.move.stopPivot;
  R.stop.setAttribute("d", `M${f4(hp[0])} ${f4(hp[1])}L${f4(tip[0])} ${f4(tip[1])}`);
  R.stopTip.setAttribute("cx", f4(tip[0])); R.stopTip.setAttribute("cy", f4(tip[1]));
  // automatic winding: the rotor swings with the wrist; both reverser wheels follow it, but only the one whose
  // clutch grips passes the motion on, so the reduction wheels only ever turn one way
  if (f.auto) {
    const A = CX.AUTO;
    R.rotor.setAttribute("transform", `rotate(${f4(r.rotor % 360)})`);
    R.rotorPinion.setAttribute("transform", `rotate(${f4(r.rotor % 360)})`);
    const revAng = -r.rotor * A.rotorPinion / A.reverser, pinAng = -r.reduction1 * A.red1[1] / A.reverserPinion;
    R.rev.forEach((v, i) => {
      v.wh.setAttribute("transform", `rotate(${f4((i === 0 ? revAng : -revAng) % 360)})`);
      v.pin.setAttribute("transform", `rotate(${f4(pinAng % 360)})`);
      v.clutch.classList.toggle("on", r.rotorDir === (i === 0 ? 1 : -1));
    });
    R.red1.setAttribute("transform", `rotate(${f4(r.reduction1 % 360)})`);
    R.red2.setAttribute("transform", `rotate(${f4(-r.reduction1 * A.red1[0] / A.red2[1] % 360)})`);
  }
  // power reserve differential: one sun follows the ratchet, the other the barrel drum; the carrier turns by half the difference
  if (f.pr) {
    R.sunA.setAttribute("transform", `rotate(${f4(r.ratchet % 360)})`);
    R.sunB.setAttribute("transform", `rotate(${f4(-r.drum % 360)})`);
    R.carrier.setAttribute("transform", `rotate(${f4(-150 + 120 * r.springFraction)})`);
  }
  // indirect central seconds: pinion on the fourth arbor, large intermediate wheel, pinion on the center
  if (f.central) {
    const c = X.chrono, aFI = Math.atan2(c.csInter[1] - c.drive[1], c.csInter[0] - c.drive[0]) / D2R, aIC = Math.atan2(c.runner[1] - c.csInter[1], c.runner[0] - c.csInter[0]) / D2R;
    const inter = CM.meshDrivenFromDriver(st.fourth, aFI, c.csPinionZ, c.csInterZ);
    R.csDrive.setAttribute("transform", `rotate(${f4(st.fourth % 360)})`);
    R.csIdler.setAttribute("transform", `rotate(${f4(inter % 360)})`);
    R.csWheel.setAttribute("transform", `rotate(${f4(CM.meshDrivenFromDriver(inter, aIC, c.csInterZ, c.csPinionZ) % 360)})`);
  }
  // calendar program: cam shows this month's sector to the grand lever; snail and rack drive the retrograde hand
  if (f.month || f.retro) {
    const pg = X.prog;
    R.dateStar.setAttribute("transform", `rotate(${f4(-r.dateRing)})`);
    if (f.monthStar) R.monthStar.setAttribute("transform", `rotate(${f4(-r.month * 30)})`);
    if (f.program) {
      const n = CX.camSectors(f.calType).length;
      R.cam.setAttribute("transform", `rotate(${f4(-(r.camIndex + 0.5) * 360 / n + 180)})`);
      const tipR = pg.camR - (31 - r.monthLength) * pg.notch, tip = [pg.cam[0] - tipR - 0.15, pg.cam[1]];
      R.grandLever.setAttribute("d", `M${f4(pg.leverPivot[0])} ${f4(pg.leverPivot[1])}L${f4(tip[0] - 0.6)} ${f4(tip[1] + 0.6)}L${f4(tip[0])} ${f4(tip[1])}M${f4(pg.leverPivot[0])} ${f4(pg.leverPivot[1])}L${f4(pg.dateStar[0] - pg.dateStarR - 0.3)} ${f4(pg.dateStar[1] + 1.2)}`);
      R.grandTip.setAttribute("cx", f4(tip[0])); R.grandTip.setAttribute("cy", f4(tip[1]));
    }
    if (f.retro) {
      const fr = pg.snailR0 + (pg.snailR1 - pg.snailR0) * r.retroFraction, fol = [pg.dateStar[0] + fr, pg.dateStar[1]];
      const pv = pg.rackPivot, ang = Math.atan2(fol[1] - pv[1], fol[0] - pv[0]);
      const back = ang + Math.PI, rr = 3.2, s0 = back - 0.35, s1 = back + 0.35;
      R.rack.setAttribute("d", `M${f4(fol[0])} ${f4(fol[1])}L${f4(pv[0])} ${f4(pv[1])}L${f4(pv[0] + rr * Math.cos(back))} ${f4(pv[1] + rr * Math.sin(back))}`);
      let teeth = ""; for (let i = 0; i <= 8; i++) { const a = s0 + (s1 - s0) * i / 8; teeth += `M${f4(pv[0] + rr * Math.cos(a))} ${f4(pv[1] + rr * Math.sin(a))}L${f4(pv[0] + (rr + 0.3) * Math.cos(a))} ${f4(pv[1] + (rr + 0.3) * Math.sin(a))}`; }
      R.rackTeeth.setAttribute("d", teeth);
      R.retroPinion.setAttribute("transform", `rotate(${f4(-120 + 240 * r.retroFraction)})`);
    }
  }
  // chronograph
  if (f.chrono) {
    const c = X.chrono, sgn = handSign.s, osc = W.chrono.running ? c.oscIn : c.oscOut;
    R.chrDrive.setAttribute("transform", `rotate(${f4(st.fourth % 360)})`);
    R.chrOscG.setAttribute("transform", `translate(${f4(osc[0])} ${f4(osc[1])})`);
    // the lower pinion always meshes the fourth wheel; when engaged the upper pinion turns the runner, tooth for tooth
    const aDO = Math.atan2(osc[1] - c.drive[1], osc[0] - c.drive[0]) / D2R, oscA = CM.meshDrivenFromDriver(st.fourth, aDO, c.fourthZ, c.lowerZ) % 360;
    R.chrOsc.setAttribute("transform", `rotate(${f4(oscA)})`);
    R.chrOscUp.setAttribute("transform", `rotate(${f4(oscA)})`);
    R.chrRunner.setAttribute("transform", `rotate(${f4(r.chronoRunnerAngle % 360)})`);
    R.chrMin.setAttribute("transform", `rotate(${f4(-90 + sgn * r.chronoMinutes)})`);
    // the driving wheel turns a tooth per minute (finger, then jumper); the counting wheel follows through the mesh
    const dAng = -(c.chronoSense * (r.chronoMinuteSteps * 360 / c.minDriveZ) + c.minPhase);
    R.chrMinDrive.setAttribute("transform", `rotate(${f4(dAng % 360)})`);
    R.chrMinGear.setAttribute("transform", `rotate(${f4(CM.meshDrivenFromDriver(dAng, 180, c.minDriveZ, 30) % 360)})`);
    R.chrHour.setAttribute("transform", `rotate(${f4(-90 + sgn * r.chronoHours)})`);
    // the hour drive turns with the barrel all the time; the counter only follows it while the chronograph runs
    const aBI = 180, aIH = 90, bAng = -st.barrel;
    const iAng = CM.meshDrivenFromDriver(bAng, aBI, c.barrelZ, c.hourInterZ);
    R.chrHourInter.setAttribute("transform", `rotate(${f4(iAng % 360)})`);
    R.chrHourWheel.setAttribute("transform", `rotate(${f4(CM.meshDrivenFromDriver(iAng, aIH, c.hourInterPZ, c.hourWheelZ) % 360)})`);
    R.hourLock.setAttribute("transform", `rotate(${W.chrono.running || W.chrono.hammer ? 8 : 0})`);
    // three cam positions: reset, running, stopped
    R.chrColumn.setAttribute("transform", `rotate(${X.chrono.camStates[W.chrono.running ? "running" : W.chrono.hammer ? "reset" : "stopped"]})`);
    R.hammer.setAttribute("transform", `rotate(${W.chrono.hammer ? 0 : -7})`);
    R.hourHammer.setAttribute("transform", `rotate(${W.chrono.hammer ? 0 : 8})`);
    const cst = W.chrono.running ? "running" : W.chrono.hammer ? "reset" : "stopped", CFr = X.chrono.followers;
    R.brake.setAttribute("transform", `rotate(${f4(CFr.brake.angle[cst] / D2R)})`);
    R.coupling.setAttribute("transform", `rotate(${f4(CFr.coupling.angle[cst] / D2R)})`);
    const now = performance.now();
    R.startBody.setAttribute("transform", `translate(${now - (pressed.start || -1e9) < 200 ? -0.45 : 0} 0)`);
    R.resetBody.setAttribute("transform", `translate(${now - (pressed.reset || -1e9) < 200 ? -0.45 : 0} 0)`);
    $("chrRead").textContent = $("fChrRead").textContent = GL.fmtChrono(Math.max(0, W.chrono.elapsed));
    $("fStart").textContent = W.chrono.running ? "Stop" : "Start";
    if (W.features().flyback && now - (pressed.reset || -1e9) < 250) { R.hammer.setAttribute("transform", "rotate(0)"); R.hourHammer.setAttribute("transform", "rotate(0)"); }
  }
  // hairspring: inner end turns with the balance, outer end held at the stud
  const N = 11, r0 = 0.42, r1 = 2.75, tw = -st.theta * D2R, base = R.studA - 2 * Math.PI * N; let d = "";
  for (let i = 0; i <= N * 40; i++) { const u = i / (N * 40), a = base + 2 * Math.PI * N * u + tw * (1 - u), r = r0 + (r1 - r0) * u; d += (i ? "L" : "M") + f4(r * Math.cos(a)) + " " + f4(r * Math.sin(a)); }
  R.spring.setAttribute("d", d);
  renderDial(r);
  // The hands only go round 12 hours; the date driving wheel turns once in 24, so the movement knows morning from afternoon.
  const hh = Math.floor(r.hourHand / 30) % 12 + (r.timeOfDay >= 43200 ? 12 : 0);
  $("handsRead").textContent = `${pad(hh)}:${pad(r.minuteHand / 6)}:${pad(r.secondsHand / 6)}`;
  const toMid = 86400 - r.timeOfDay, part = r.timeOfDay < 43200 ? "Morning" : r.timeOfDay < 64800 ? "Afternoon" : "Evening";
  // say plainly when the watch isn't running, so a stopped watch never looks like a frozen page
  const stopped = W.hacked() ? "Stopped: crown pulled out" : W.springLeft <= 1e-9 ? "Stopped: mainspring run down" : "";
  $("ampm").textContent = stopped || (W.features().calendar ? `${part} · date changes in ${Math.floor(toMid / 3600)} h ${pad(toMid % 3600 / 60)} m` : part);
  $("ampm").classList.toggle("stopped", !!stopped);
  const tt = (((W.tau + W.offset) % 86400) + 86400) % 86400;
  $("elapsed").textContent = `True time ${pad(Math.floor(tt / 3600))}:${pad(tt % 3600 / 60)}:${pad(tt % 60)}`;
  const rate = CM.rateError(P);
  $("rate").textContent = Math.abs(rate) < 1e-6 ? "Train ratios exact" : `Train runs ${rate > 0 ? "fast" : "slow"} ${Math.abs(rate).toFixed(0)} s/day`;
  if (document.activeElement !== scrub) scrub.value = Math.floor(((r.handTime % 86400) + 86400) % 86400);
  const state = W.hacked() ? "· stopped by the crown" : W.springLeft <= 1e-9 ? "· out of power" : st.inLift ? "· impulse" : "· locked";
  $("readout").textContent = `beat ${st.beat.toLocaleString("en-US")} · balance ${st.theta.toFixed(0).padStart(4)}° · lever ${(st.lever / D2R).toFixed(1)}° ${state}`;
  $("reserveFill").style.width = (r.springFraction * 100).toFixed(1) + "%";
  $("reserveBar").classList.toggle("low", r.springFraction < 0.1);
  $("faceDown").hidden = W.springLeft > 1e-9;
  $("reserveBar").setAttribute("aria-valuenow", r.reserveHours.toFixed(0)); $("reserveBar").setAttribute("aria-valuemax", (P.springTurns * CM.periods(P).barrel / 3600).toFixed(0));
  $("reserveText").textContent = r.reserveHours.toFixed(1) + " h";
  // live numbers in an open part card, ~8 times a second, skipped while the reader is selecting text
  if (!card.hidden && C.mode === "part" && performance.now() - C.lastStats > 120) {
    const sel = window.getSelection && window.getSelection();
    if (!(sel && !sel.isCollapsed && card.contains(sel.anchorNode)) && !card.contains(document.activeElement && document.activeElement.closest && document.activeElement.closest("#cardStats"))) {
      $("cardStats").innerHTML = statsHtml(GL.PARTS[C.key]);
    }
    C.lastStats = performance.now();
  }
}
