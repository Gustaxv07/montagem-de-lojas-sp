import { html } from "./html.js";

const icone = (tracos) =>
  html([
    `<svg class="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${tracos}</svg>`,
  ]);

export const ICONES = {
  marca: icone('<path d="M5 4h4v16M9 11h9l3-4"/>'),
  produtos: icone('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>'),
  calcular: icone('<path d="M3 5h18v14H3zM3 12h18M8 5v3M13 5v3M18 5v3M8 12v3M13 12v3M18 12v3"/>'),
  pedido: icone('<path d="M6 4h12v17l-3-2-3 2-3-2-3 2zM9 9h6M9 13h6"/>'),
  conversa: icone('<path d="M4 5h16v11H10l-5 4v-4H4z"/>'),
  voltar: icone('<path d="M15 5l-7 7 7 7"/>'),
};
