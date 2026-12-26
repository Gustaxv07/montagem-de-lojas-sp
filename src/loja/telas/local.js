import { html } from "../../comum/html.js";
import { LOCAIS, produtosDoLocal } from "../../dados/catalogo.js";
import { linhaDoProduto, mostrarBarraDoPedido } from "../partes.js";

export function telaLocal({ tela, acao, parametro }) {
  const local = LOCAIS.find(({ id }) => id === parametro);
  if (!local) return null;
  tela.innerHTML = html`<div class="lista">${produtosDoLocal(local.id).map(linhaDoProduto)}</div>`;
  mostrarBarraDoPedido(acao);
  return { titulo: local.nome, voltar: "#/" };
}
