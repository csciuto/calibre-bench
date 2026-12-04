"use strict";
// ---------- dial and complication parts (js/dial.js, js/parts.js) ----------
const { dial, hand, buildDial, renderDial } = window.CalibreDial({ CM, CX, GL, P, el, f4, W: () => W });
const { needs, drawRatchet, drawStopLever, drawDialUnder, drawChrono, drawAuto, drawPRDiff, drawCentral, drawProgram, updateCamShape } =
  window.CalibreParts({ CM, CX, GL, P, el, f4, tagPart, dial, G: () => G, X: () => X, R: () => R, W: () => W });

// ---------- train table ----------
const rows = [
  { grp: "Going train" },
  { name: "Barrel", part: "barrel", w: "barrel", mod: () => P.modules.bc, per: p => p.barrel },
  { name: "Center", part: "center", p: "centerP", w: "centerW", mod: () => P.modules.bc + " / " + P.modules.ct, per: p => p.center, target: 3600 },
  { name: "Third", part: "third", p: "thirdP", w: "thirdW", mod: () => P.modules.ct + " / " + P.modules.tf, per: p => p.third },
  { name: "Fourth", part: "fourth", p: "fourthP", w: "fourthW", mod: () => P.modules.tf + " / " + P.modules.fe, per: p => p.fourth, target: 60 },
  { name: "Escape", part: "escape", p: "escP", fixed: "15 club", mod: () => P.modules.fe, per: p => p.esc },
  { grp: "Motion works", part: "motionWorks" },
  { name: "Cannon", part: "cannon", p: "cannon", mod: () => P.modules.cm, per: p => p.center, target: 3600 },
  { name: "Minute wheel", part: "minuteWheel", p: "minuteP", w: "minuteW", mod: () => P.modules.cm + " / " + G.mpMod.toFixed(3), per: p => p.minute },
  { name: "Hour wheel", part: "hourWheel", w: "hourW", mod: () => G.mpMod.toFixed(3), per: p => p.hour, target: 43200 }
];
const isPinion = k => /P$/.test(k) || k === "cannon";
const nameBtn = (label, part) => `<button class="linkish" data-part-link="${part}" aria-label="What is the ${esc(GL.PARTS[part].name)}?">${esc(label)}</button>`;
function renderTable() {
  const p = CM.periods(P), tb = $("train"); tb.innerHTML = "";
  for (const r of rows) {
    const tr = document.createElement("tr");
    if (r.grp) { tr.className = "grp"; tr.innerHTML = `<td colspan="7">${r.part ? nameBtn(r.grp, r.part) : esc(r.grp)}</td>`; tb.appendChild(tr); continue; }
    const inp = k => k ? `<input class="tc" id="t-${k}" type="number" min="5" max="240" step="1" value="${P.teeth[k]}" aria-label="${r.name} ${isPinion(k) ? "pinion" : "wheel"} teeth">` : "";
    const per = r.per(p);
    let pill = '<span class="pill na">—</span>';
    if (r.target) { const ok = Math.abs(per / r.target - 1) < 1e-9; pill = `<span class="pill ${ok ? "ok" : "off"}">${ok ? "exact" : ((per / r.target - 1) * 100).toFixed(2) + "%"}</span>`; }
    tr.innerHTML = `<td>${nameBtn(r.name, r.part)}</td><td>${inp(r.p)}</td><td>${r.fixed ? `<span class="small">${r.fixed}</span>` : inp(r.w)}</td><td class="mono">${r.mod()}</td><td class="mono">${GL.fmtDur(per)}</td><td class="mono">${r.target ? GL.fmtDur(r.target) : ""}</td><td>${pill}</td>`;
    tb.appendChild(tr);
  }
  tb.querySelectorAll("input.tc").forEach(i => i.addEventListener("change", () => {
    const k = i.id.slice(2), v = Math.round(+i.value);
    if (!(v >= 5 && v <= 240)) { i.value = P.teeth[k]; return; }
    P.teeth[k] = v; rebuild();
  }));
  const rate = CM.rateError(P);
  const info = (k, q) => `<button class="info" data-term="${k}" aria-label="${q}">i</button>`;
  $("facts").innerHTML = `<dt>Center → escape ratio${info("ratio", "What is a ratio?")}</dt><dd>${(p.center / p.esc).toFixed(2)} : 1</dd>
    <dt>Beats per center turn${info("beat", "What is a beat?")}</dt><dd>${Math.round(p.center * P.bph / 3600).toLocaleString("en-US")}</dd>
    <dt>Power reserve${info("powerReserve", "What is power reserve?")}</dt><dd>${CM.powerReserveHours(P).toFixed(1)} h on ${P.springTurns} mainspring turns</dd>
    <dt>Lift / lever swing${info("lift", "What is the lift angle?")}</dt><dd>${P.lift}° / ±${(G.L / D2R).toFixed(1)}°</dd>
    <dt>Motion works spacing${info("module", "What is a module?")}</dt><dd>${G.cd.cm.toFixed(3)} mm = ${G.cd.mh.toFixed(3)} mm</dd>
    <dt>Rate from gearing${info("rate", "What is rate?")}</dt><dd>${Math.abs(rate) < 1e-6 ? "0.0" : (rate > 0 ? "+" : "") + rate.toFixed(1)} s/day</dd>`;
}
