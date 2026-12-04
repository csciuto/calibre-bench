// Calibre Bench view: draws the model into the plan SVG and dial, wires up controls,
// and explains every part and term through hover tooltips and a drill-down info card.
"use strict";
const CM = window.CalibreModel, GL = window.CalibreGlossary, CX = window.CalibreComplications;
const D2R = CM.D2R, NS = "http://www.w3.org/2000/svg";
const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
const f4 = n => n.toFixed(4);
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Sources are numbered in the order they're listed in the glossary, matching the Sources list on the page.
const SOURCE_NUM = Object.fromEntries(Object.keys(GL.SOURCES).map((k, i) => [k, i + 1]));
// Turn glossary text with {{markers}} into HTML: numbered source links, [citation needed], [model value], [worked out].
function marked(str) {
  // an {{app}} marker shows nothing, so drop the space in front of it
  return GL.parse(str.replace(/\s+\{\{app\}\}/g, "{{app}}")).map(seg => {
    if (seg.text != null) return esc(seg.text);
    if (seg.cite) return seg.cite.map(id => { const src = GL.SOURCES[id];
      return `<sup class="cite"><a href="${esc(src.url)}" target="_blank" rel="noopener" title="${esc(src.title)}">[${SOURCE_NUM[id]}]</a></sup>`; }).join("");
    if (seg.kind === "app") return "";
    const k = GL.MARKER_KINDS[seg.kind];
    return `<sup class="mk mk-${seg.kind === "?" ? "cn" : seg.kind}" title="${esc(k.title)}">[${esc(k.label)}]</sup>`;
  }).join("");
}

const P = CM.params();
let G = null, X = null, ref = null, handSign = null, st = null, fingerBase = 0;
let W = CX.createWatch(P, CX.initFromDate(new Date()));
