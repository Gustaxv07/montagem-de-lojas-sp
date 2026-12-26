const TROCAS = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

class Html {
  constructor(texto) {
    this.texto = texto;
  }
  toString() {
    return this.texto;
  }
}

function escapar(valor) {
  if (valor instanceof Html) return valor.texto;
  if (Array.isArray(valor)) return valor.map(escapar).join("");
  if (valor === null || valor === undefined || valor === false) return "";
  return String(valor).replace(/[&<>"']/g, (letra) => TROCAS[letra]);
}

// Todo valor inserido com ${} é escapado, menos o que já veio de outro html`...`.
export const html = (partes, ...valores) =>
  new Html(partes.reduce((texto, parte, i) => texto + escapar(valores[i - 1]) + parte));
