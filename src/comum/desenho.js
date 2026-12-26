import { html } from "./html.js";

let contador = 0;

const centimetros = (medida) => Number(/(\d+) cm/.exec(medida)?.[1] ?? 15);

export const comprimentoDaHaste = (medida) => centimetros(medida) * 5.6 + 20;

// A parede e a chapa são desenhadas de frente e inclinadas juntas; as hastes saem no outro sentido.
const naParede = (conteudo) => html`<g transform="translate(14 44) skewY(-14)">${conteudo}</g>`;
const saindoDaParede = (conteudo, y = 66) =>
  html`<g transform="translate(66 ${y}) rotate(14)">${conteudo}</g>`;

const painel = html`
  <rect class="parede" width="104" height="122" />
  <path class="ranhura" d="M0 14h104v9H0zM0 78h104v9H0z" />`;

const chapa = (metal, altura) => html`
  <path class="contorno" fill="${metal}" d="M34 4q0-4 4-4h28q4 0 4 4v18H34z" />
  <circle class="furo-chapa" cx="52" cy="9" r="3" />
  <path class="dobra" d="M34 22h36l4 7H30z" />
  <path class="contorno" fill="${metal}" d="M30 29h44v${altura}q0 4-4 4H34q-4 0-4-4z" />`;

const chapaDaRegua = (metal) => html`
  <path class="contorno" fill="${metal}" d="M30 26l12-14h44L74 26z" />
  <rect class="contorno" fill="${metal}" x="30" y="26" width="44" height="50" rx="2" />`;

const haste = (metal, espessura = 8) => html`
  <path class="ponta-borda" d="M-1 0q14 0 24-9" stroke-width="${espessura + 2}" />
  <rect class="haste" y="${-espessura / 2}" height="${espessura}" rx="2" fill="${metal}" />
  <path class="ponta" d="M-2 0q15 0 25-9" stroke-width="${espessura - 1}" />`;

const etiqueta = html`
  <g class="acompanha"><rect class="etiqueta" x="-6" y="-46" width="46" height="28" rx="3" />
    <text class="preco-etiqueta" x="17" y="-27">R$</text></g>`;

const esferas = (quantidade) =>
  Array.from(
    { length: quantidade },
    (_, i) => html`<circle class="esfera" cx="${22 + (i * 200) / quantidade}" cy="-9" r="8" />`,
  );

const DESENHOS = {
  "gancho-painel": (m) => html`
    ${naParede(html`${painel}${chapa(m, 46)}`)}${saindoDaParede(haste(m))}`,
  "gancho-reforcado": (m) => html`
    ${naParede(html`${painel}${chapa(m, 64)}`)}${saindoDaParede(haste(m, 14))}`,
  "gancho-duplo": (m) => html`
    ${naParede(html`${painel}${chapa(m, 54)}`)}
    ${saindoDaParede(html`<rect class="haste" y="-20" height="5" rx="2" fill="${m}" />${haste(m)}${etiqueta}`, 74)}`,
  "gancho-regua": (m) => html`
    ${naParede(html`<path class="ranhura" d="M0 26l12-14h104L104 26z" />
      <rect class="parede" y="26" width="104" height="30" />${chapaDaRegua(m)}`)}
    ${saindoDaParede(haste(m))}`,
  rt: (m, medida) => html`
    ${naParede(html`${painel}${chapa(m, 58)}`)}
    ${saindoDaParede(html`<g class="${medida?.startsWith("Inclinado") && "inclinado"}">
      <rect class="haste" y="-7" height="14" rx="2" fill="${m}" />
      <rect class="acompanha contorno" y="-19" width="9" height="38" rx="4" fill="${m}" /></g>`)}`,
  cascata: (m, medida) => html`
    ${naParede(html`${painel}${chapa(m, 58)}`)}
    ${saindoDaParede(html`<rect class="contorno" y="-5" width="222" height="11" rx="3" fill="${m}" />
      ${esferas(parseInt(medida ?? "8", 10))}`)}`,
  barra: (m) => html`
    <g transform="translate(18 62) rotate(12)">
      <rect class="contorno" width="296" height="30" rx="6" fill="${m}" />
      ${Array.from({ length: 12 }, (_, i) => html`<rect class="preto" x="${10 + i * 24}" y="-24" width="9" height="30" rx="4.5" />`)}
      <rect class="preto" x="2" y="-2" width="288" height="8" rx="3" />
      <ellipse class="preto" cx="296" cy="15" rx="9" ry="16" />
    </g>`,
  trava: (m, medida) =>
    medida === "Chave magnética"
      ? html`<rect x="120" y="50" width="100" height="70" rx="14" fill="${m}" class="contorno" />
          <circle cx="170" cy="85" r="19" class="furo" />`
      : html`<g transform="rotate(10 170 85)"><rect class="arame" x="20" y="81" width="296" height="8" rx="4" />
          <rect x="140" y="52" width="66" height="66" rx="12" fill="${m}" class="contorno" />
          <circle cx="173" cy="85" r="13" class="furo" /></g>`,
  ponteira: (m, medida) =>
    medida === "Porta-etiqueta"
      ? html`<rect class="etiqueta" x="100" y="40" width="140" height="90" rx="8" />
          <text class="preco-etiqueta grande" x="170" y="96">R$</text>`
      : html`<g transform="rotate(10 170 85)"><rect class="arame" x="20" y="81" width="200" height="8" rx="4" />
          <rect x="200" y="71" width="78" height="28" rx="14" fill="${m}" class="contorno" /></g>`,
};

const TEM_COTA = new Set(["gancho-painel", "gancho-reforcado", "gancho-duplo", "gancho-regua", "rt"]);

const cota = (medida) =>
  saindoDaParede(html`
    <g class="cota"><rect class="haste" y="35" height="2" /><path d="M0 28v16" />
      <path class="acompanha" d="M0 28v16" />
      <text class="acompanha" x="-6" y="62">${centimetros(medida)} cm</text></g>`);

export function desenhar(tipo, { medida, cor = "Zincado", haste: comprimento } = {}) {
  const id = `metal-${++contador}`;
  const largura = comprimento ?? comprimentoDaHaste(medida);
  const miniatura = !medida && TEM_COTA.has(tipo);
  return html`
    <svg class="desenho" viewBox="${miniatura ? "8 14 262 146" : "0 0 340 178"}" data-cor="${cor.split(" ")[0]}"
      style="--haste:${largura}" aria-hidden="true">
      <defs><linearGradient id="${id}" x2="0" y2="1">
        <stop offset="0" class="tom-claro" /><stop offset=".5" class="tom-medio" />
        <stop offset="1" class="tom-escuro" />
      </linearGradient></defs>
      ${DESENHOS[tipo](`url(#${id})`, medida)}
      ${medida && TEM_COTA.has(tipo) && cota(medida)}
    </svg>`;
}
