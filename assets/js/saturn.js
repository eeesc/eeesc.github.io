// Obrys Saturnu stoupá pasáží podle toho, jak čtenář scrolluje, a text ho obtéká.
// Řádky rozměřuje Pretext 1.0.0 (github.com/chenglou/pretext, licence MIT, složka pretext/).
// Slova zůstávají v běžném toku stránky, takže jdou označit, kopírovat i předčítat.
import { prepareRichInline, layoutNextRichInlineLineRange, materializeRichInlineLineRange } from "./pretext/rich-inline.js";

const MEZERA = 12; // volné místo mezi Saturnem a slovy
const NAKLON = (-20 * Math.PI) / 180; // náklon prstenců
const PRSTENCE = 2.2, VNITRNI = 1.5, POHLED = 0.3; // vnější a vnitřní okraj vůči planetě; zploštění podle úhlu pohledu
const MIN_SIRKA = 90; // užší kousek řádku vedle Saturnu se nechá prázdný

// Přední půlka prstenců vede přes planetu, zadní je za ní schovaná. Masky fungují na světlém i tmavém pozadí.
function drawing(id) {
  const box = 'x="-3" y="-3" width="6" height="6"';
  const ring = (a) => `M${-a} 0A${a} ${a * POHLED} 0 0 `;
  const half = (a, front) => `${ring(a)}${front ? 0 : 1} ${a} 0`;
  const back = (a, front) => `A${a} ${a * POHLED} 0 0 ${front ? 1 : 0} ${-a} 0`;
  const band = (front) => `${half(PRSTENCE, front)}L${VNITRNI} 0${back(VNITRNI, front)}Z`;
  const lines = (front) => `${half(PRSTENCE, front)}${half(VNITRNI, front)}`;
  const turn = `transform="rotate(${(NAKLON * 180) / Math.PI})"`;
  return `<svg viewBox="-2.4 -2.4 4.8 4.8" fill="none" stroke="currentColor">
    <mask id="${id}a" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="#fff" stroke="none"/><path d="${band(true)}" ${turn} fill="#000" stroke="none"/></mask>
    <mask id="${id}b" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="#fff" stroke="none"/><circle r="1" fill="#000" stroke="none"/></mask>
    <circle r="1" mask="url(#${id}a)"/>
    <g mask="url(#${id}b)"><path d="${lines(false)}" ${turn}/></g>
    <path d="${lines(true)}" ${turn}/>
  </svg>`;
}

let count = 0;
function start(block) {
  const paragraphs = [...block.querySelectorAll("p")].map((el) => ({ el, original: [...el.childNodes] }));
  const ring = document.createElement("div");
  ring.className = "saturn-ring";
  ring.setAttribute("aria-hidden", "true");
  ring.innerHTML = drawing(`saturn${count++}`);
  // R je poloměr planety, V polovina výšky celého obrysu
  let W = 0, H = 0, R = 0, V = 0, cx = 0, active = false, queued = false;

  function restore() {
    active = false;
    ring.remove();
    block.style.height = block.style.marginBottom = "";
    for (const p of paragraphs) { p.el.replaceChildren(...p.original); p.el.style.paddingTop = ""; p.key = null; }
  }

  // Text odstavce po kouscích se stejným písmem; tučné a odkazy si pamatují svůj obal
  function read(p) {
    const items = [], wraps = [];
    const walker = document.createTreeWalker(p.el, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode, chain = [];
      for (let e = node.parentElement; e !== p.el; e = e.parentElement) chain.push(e);
      const c = getComputedStyle(node.parentElement);
      items.push({ text: node.data, font: `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}` });
      wraps.push(chain);
    }
    const c = getComputedStyle(p.el);
    p.prepared = prepareRichInline(items);
    p.wraps = wraps;
    p.line = parseFloat(c.lineHeight);
    p.before = parseFloat(c.marginTop);
    p.after = parseFloat(c.marginBottom);
  }

  // Kam sahá Saturn i s mezerou doleva a doprava ve výšce dy od středu
  function reach(dy) {
    const out = [], r = R + MEZERA;
    if (Math.abs(dy) < r) { const x = Math.sqrt(r * r - dy * dy); out.push(-x, x); }
    const a = R * PRSTENCE + MEZERA, b = R * PRSTENCE * POHLED + MEZERA, c = Math.cos(NAKLON), s = Math.sin(NAKLON);
    const A = (c * c) / (a * a) + (s * s) / (b * b), B = 2 * dy * c * s * (1 / (a * a) - 1 / (b * b));
    const D = B * B - 4 * A * (dy * dy * ((s * s) / (a * a) + (c * c) / (b * b)) - 1);
    if (D > 0) out.push((-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A));
    return out;
  }

  // Volná místa na řádku mezi y a y + výška, když je střed Saturnu ve výšce cy
  function slots(y, height, cy) {
    const free = height * 0.22; // nad písmeny a pod nimi je v řádku volno
    const xs = [];
    for (let i = 0; i <= 8; i++) xs.push(...reach(y + free + ((height - 2 * free) * i) / 8 - cy));
    if (!xs.length) return [[0, W]];
    const out = [[0, Math.floor(cx + Math.min(...xs))], [Math.ceil(cx + Math.max(...xs)), W]].filter(([a, b]) => b - a >= MIN_SIRKA);
    return out.length ? out : [[0, W]];
  }

  // Saturn zabírá v každé poloze jinak řádků. Rozdíl se rozloží mezi odstavce, aby dole nezela díra.
  function balanced(cy) {
    const first = layout(cy), extra = Math.max(0, H - first.height) / paragraphs.length;
    if (extra < 1) return { ...first, extra: 0 };
    const second = layout(cy, extra);
    return second.height <= H + 1 ? { ...second, extra } : { ...first, extra: 0 };
  }

  function layout(cy, extra = 0) {
    let y = 0;
    const result = paragraphs.map((p, i) => {
      if (i) y += Math.max(paragraphs[i - 1].after, p.before) + extra;
      const lines = [];
      let cursor, done = false;
      while (!done) {
        const line = [];
        for (const [a, b] of slots(y, p.line, cy)) {
          const range = layoutNextRichInlineLineRange(p.prepared, b - a, cursor);
          if (!range) { done = true; break; }
          // Slovo, které se vedle Saturnu nevejde, se nerozdělí, ale přejde na další řádek
          if (range.end.graphemeIndex && line.length) continue;
          line.push({ a, b, range });
          cursor = range.end;
        }
        if (line.length) { lines.push(line); y += p.line; }
      }
      return lines;
    });
    return { result, height: y };
  }

  // Mezera, která na obrazovce nic nezabírá, ale při kopírování oddělí slova
  function gap() {
    const space = document.createElement("i");
    space.textContent = " ";
    return space;
  }

  function paint(p, lines) {
    const key = JSON.stringify(lines);
    if (key === p.key) return;
    p.key = key;
    const out = document.createDocumentFragment();
    for (const line of lines) {
      const row = document.createElement("span");
      row.className = "saturn-line";
      line.forEach(({ a, b, range }, i) => {
        const part = document.createElement("span");
        part.style.width = `${b - a}px`;
        part.style.marginLeft = `${i ? a - line[i - 1].b : a}px`;
        for (const f of materializeRichInlineLineRange(p.prepared, range).fragments) {
          let node = document.createTextNode((f.gapBefore ? " " : "") + f.text);
          for (const e of p.wraps[f.itemIndex]) { const copy = e.cloneNode(false); copy.append(node); node = copy; }
          part.append(node);
        }
        if (i === line.length - 1) part.style.marginRight = `${W - b}px`; // řádek vyplní celou šířku, další tak začne pod ním
        row.append(part);
        if (i < line.length - 1) row.append(gap());
      });
      out.append(row, gap());
    }
    p.el.replaceChildren(out);
  }

  function update() {
    queued = false;
    if (!active) return;
    const s = getSelection();
    if (s && !s.isCollapsed && s.containsNode(block, true)) return; // neruší označování textu
    const vh = innerHeight, top = block.getBoundingClientRect().top;
    const t = Math.min(1, Math.max(0, (0.75 * vh - top) / (H + 0.45 * vh)));
    const cy = Math.round((H - V + t * (2 * V - H)) * 2) / 2;
    ring.style.transform = `translate(${cx - 2.4 * R}px, ${cy - 2.4 * R}px)`;
    const { result, extra } = balanced(cy);
    result.forEach((lines, i) => {
      paint(paragraphs[i], lines);
      paragraphs[i].el.style.paddingTop = i && extra ? `${extra}px` : "";
    });
  }
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };

  function setup() {
    restore();
    if (still.matches) return;
    W = Math.floor(block.clientWidth);
    const narrow = W < 480;
    R = narrow ? 22 : 30;
    V = R + 2;
    cx = narrow ? W - 26 : Math.round(W * 0.58);
    paragraphs.forEach(read);
    // Výška se zafixuje podle nejdelší varianty, aby text pod pasáží neposkakoval
    H = layout(-1e4).height;
    for (let cy = V, end = H; cy <= end; cy += 7) H = Math.max(H, layout(cy).height);
    block.style.height = `${H}px`;
    block.style.marginBottom = `${paragraphs.at(-1).after}px`;
    ring.style.width = ring.style.height = `${4.8 * R}px`;
    block.append(ring);
    active = true;
    update();
  }

  const still = matchMedia("(prefers-reduced-motion: reduce), print");
  still.addEventListener("change", setup);
  addEventListener("beforeprint", restore);
  addEventListener("afterprint", setup);
  addEventListener("scroll", request, { passive: true });
  let width = 0;
  new ResizeObserver(() => {
    if (block.clientWidth !== width) { width = block.clientWidth; setup(); } else request();
  }).observe(block);
}

for (const block of document.querySelectorAll(".saturn")) {
  try { start(block); } catch (e) { console.error("saturn", e); }
}
