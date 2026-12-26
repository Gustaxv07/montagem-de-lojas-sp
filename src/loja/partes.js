import { desenhar } from "../comum/desenho.js";
import { html } from "../comum/html.js";
import { descontoPorQuantidade, calcularTotal, emReais, precoBase } from "../servicos/precos.js";
import { listarItens } from "../servicos/pedido.js";

const menorPreco = (produto) =>
  Math.min(...produto.medidas.map(({ nome }) => precoBase(produto.id, nome))) *
  (1 - descontoPorQuantidade(Math.max(...produto.lotes)));

export const linhaDoProduto = (produto) => html`
  <a class="linha-produto" href="#/produto/${produto.id}">
    ${desenhar(produto.desenho, { cor: produto.cores[0], haste: 150 })}
    <span class="linha-texto">
      <strong>${produto.nome}</strong>
      <span>${produto.uso}</span>
      <span class="a-partir">a partir de <b>${emReais(menorPreco(produto))}</b></span>
    </span>
  </a>`;

export function mostrarBarraDoPedido(acao) {
  const itens = listarItens();
  if (!itens.length) return;
  acao.innerHTML = html`
    <a class="botao principal" href="#/pedido">
      <span>Ver meu pedido</span><span>${emReais(calcularTotal(itens))}</span>
    </a>`;
}
