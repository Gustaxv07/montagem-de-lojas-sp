import { html } from "../comum/html.js";
import { calcularItem, emReais } from "../servicos/precos.js";
import { fotoDoProduto } from "./fotos.js";

export const amostraDeCor = (cor) => html`<i class="amostra" data-cor="${cor.split(" ")[0]}"></i>`;

function menorPreco(produto, cor) {
  const quantidade = Math.max(...produto.lotes);
  const precos = produto.medidas
    .filter(({ cores }) => !cores || cores.includes(cor))
    .map(({ nome }) => calcularItem({ produtoId: produto.id, medida: nome, cor, quantidade }).unitario);
  return { valor: Math.min(...precos), quantidade };
}

const linkDoCartao = (produto, cor) => `#/produto/${produto.id}?${new URLSearchParams({ cor })}`;

const miolo = (produto, cor) => {
  const { valor, quantidade } = menorPreco(produto, cor);
  return html`
    <img class="vitrine" src="${fotoDoProduto(produto, { cor })}" alt="${produto.nome}, ${cor}" width="560" height="455" loading="lazy" />
    <strong>${produto.nome}</strong>
    <span class="uso">${produto.uso}</span>
    <span class="preco"><b>${emReais(valor)}</b> cada, levando ${quantidade}</span>`;
};

export const cartaoDoProduto = (produto) => {
  const [cor] = produto.cores;
  return html`
    <article class="cartao" data-produto="${produto.id}">
      <a href="${linkDoCartao(produto, cor)}">${miolo(produto, cor)}</a>
      <div class="amostras" role="group" aria-label="Cores de ${produto.nome}">
        ${produto.cores.map(
          (opcao) => html`<button type="button" data-escolher-cor="${opcao}" title="${opcao}"
            aria-label="${opcao}" aria-pressed="${String(opcao === cor)}">${amostraDeCor(opcao)}</button>`,
        )}
      </div>
    </article>`;
};

export function trocarCorDoCartao(botao, produto) {
  const cartao = botao.closest(".cartao");
  const cor = botao.dataset.escolherCor;
  const link = cartao.querySelector("a");
  link.href = linkDoCartao(produto, cor);
  link.innerHTML = miolo(produto, cor);
  for (const outro of cartao.querySelectorAll("button")) {
    outro.setAttribute("aria-pressed", String(outro === botao));
  }
}
