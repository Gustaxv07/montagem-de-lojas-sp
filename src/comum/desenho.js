import { html } from "./html.js";

const INICIO_HASTE = 58;
const ALTURA_HASTE = 84;
let contador = 0;

const centimetros = (medida) => Number(/(\d+) cm/.exec(medida)?.[1] ?? 15);

export const comprimentoDaHaste = (medida) => centimetros(medida) * 5.6 + 20;

const parede = html`
  <rect class="parede" x="14" y="12" width="32" height="150" />
  <path class="ranhura" d="M46 40h-12v8h12zM46 78h-12v8h12zM46 116h-12v8h12z" />`;

const haste = (metal, y = ALTURA_HASTE, espessura = 7) => html`
  <rect class="haste" x="${INICIO_HASTE}" y="${y - espessura / 2}" height="${espessura}" fill="${metal}" />
  <path class="ponta" d="M-2 ${y} q12 0 18 -15" stroke-width="${espessura}" />`;

const chapa = (metal, altura) => html`
  <rect x="46" y="${ALTURA_HASTE - altura / 2}" width="12" height="${altura}" rx="2" fill="${metal}" class="contorno" />
  <path class="gancho-chapa" d="M48 ${ALTURA_HASTE - altura / 2 + 4}h-11v-8" />`;

const esferas = (quantidade) =>
  Array.from({ length: quantidade }, (_, i) => {
    const x = INICIO_HASTE + 18 + (i * 200) / quantidade;
    return html`<circle cx="${x}" cy="${ALTURA_HASTE - 9}" r="8" class="esfera" />`;
  });

const DESENHOS = {
  "gancho-painel": (m) => html`${parede}${chapa(m, 52)}${haste(m)}`,
  "gancho-reforcado": (m) => html`${parede}${chapa(m, 76)}${haste(m, ALTURA_HASTE, 12)}`,
  "gancho-duplo": (m) => html`${parede}${chapa(m, 64)}${haste(m)}
    <rect class="haste" x="${INICIO_HASTE}" y="59" height="4" fill="${m}" />
    <g class="acompanha"><rect class="etiqueta" x="-4" y="38" width="46" height="28" rx="3" />
      <text class="preco-etiqueta" x="19" y="57">R$</text></g>`,
  "gancho-regua": (m) => html`
    <rect class="parede" x="22" y="72" width="26" height="26" rx="2" />
    <path class="gancho-regua" d="M16 104V64h40v40" />${haste(m)}`,
  rt: (m, medida) => html`${parede}${chapa(m, 70)}
    <g class="${medida?.startsWith("Inclinado") ? "inclinado" : ""}">
      <rect class="haste" x="${INICIO_HASTE}" y="77" height="13" fill="${m}" />
      <rect class="acompanha contorno" x="0" y="66" width="8" height="35" rx="4" fill="${m}" />
    </g>`,
  cascata: (m, medida) => html`${parede}${chapa(m, 70)}
    <g class="inclinado"><rect x="${INICIO_HASTE}" y="80" width="212" height="10" rx="3" fill="${m}" />
      ${esferas(parseInt(medida ?? "8", 10))}</g>`,
  barra: (m) => html`
    <rect x="20" y="62" width="300" height="24" rx="5" fill="${m}" class="contorno" />
    ${Array.from({ length: 12 }, (_, i) => html`<rect class="pino" x="${32 + i * 24.4}" y="68" width="8" height="46" rx="4" />`)}`,
  trava: (m, medida) =>
    medida === "Chave magnética"
      ? html`<rect x="120" y="50" width="100" height="70" rx="14" fill="${m}" class="contorno" />
          <circle cx="170" cy="85" r="19" class="furo" />`
      : html`<rect class="arame" x="20" y="81" width="280" height="8" rx="4" />
          <rect x="150" y="54" width="66" height="62" rx="12" fill="${m}" class="contorno" />
          <circle cx="183" cy="85" r="12" class="furo" />`,
  ponteira: (m, medida) =>
    medida === "Porta-etiqueta"
      ? html`<rect class="etiqueta" x="100" y="40" width="140" height="90" rx="8" />
          <text class="preco-etiqueta grande" x="170" y="96">R$</text>`
      : html`<rect class="arame" x="20" y="81" width="200" height="8" rx="4" />
          <rect x="200" y="71" width="78" height="28" rx="14" fill="${m}" class="contorno" />`,
};

const TEM_COTA = new Set(["gancho-painel", "gancho-reforcado", "gancho-duplo", "gancho-regua", "rt"]);

const cota = (medida) => html`
  <g class="cota"><rect class="haste" x="${INICIO_HASTE}" y="141" height="2" /><path d="M${INICIO_HASTE} 134v16" />
    <path class="acompanha" d="M0 134v16" />
    <text x="${INICIO_HASTE + 8}" y="170">${medida}</text></g>`;

export function desenhar(tipo, { medida, cor = "Zincado", haste: comprimento } = {}) {
  const id = `metal-${++contador}`;
  const largura = comprimento ?? comprimentoDaHaste(medida);
  const miniatura = !medida && TEM_COTA.has(tipo);
  return html`
    <svg class="desenho" viewBox="${miniatura ? "8 14 250 146" : "0 0 340 178"}" data-cor="${cor.split(" ")[0]}"
      style="--haste:${largura}" aria-hidden="true">
      <defs><linearGradient id="${id}" x2="0" y2="1">
        <stop offset="0" class="tom-claro" /><stop offset=".5" class="tom-medio" />
        <stop offset="1" class="tom-escuro" />
      </linearGradient></defs>
      ${DESENHOS[tipo](`url(#${id})`, medida)}
      ${medida && TEM_COTA.has(tipo) && cota(medida)}
    </svg>`;
}
