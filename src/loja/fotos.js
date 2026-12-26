import { buscarMedida } from "../dados/catalogo.js";

const semEspaco = (texto) => texto.toLowerCase().replaceAll(" ", "-");

/** Endereço da foto do produto. Medidas com formato próprio (chave, etiqueta) têm foto própria. */
export function fotoDoProduto(produto, { cor = produto.cores[0], medida } = {}) {
  const propria = medida && buscarMedida(produto, medida)?.foto;
  return `imagens/produtos/${produto.id}-${propria ?? semEspaco(cor)}.webp`;
}
