import { html } from "../comum/html.js";
import { buscarProduto } from "../dados/catalogo.js";
import { CONFIG } from "../config.js";
import { calcularItem, emReais } from "../servicos/precos.js";
import { formatarTelefone, linkDoWhatsapp } from "../servicos/whatsapp.js";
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
    <span class="vitrine"><img src="${fotoDoProduto(produto, { cor })}" alt="${produto.nome}, ${cor}" width="560" height="455" loading="lazy" /></span>
    <strong><span class="txt">${produto.nome}</span></strong>
    <span class="uso"><span class="txt">${produto.uso}</span></span>
    <span class="preco"><b><span class="txt">${emReais(valor)}</span></b> <span class="txt">cada, levando ${quantidade}</span></span>`;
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

const vendedor = () => {
  const { nome, documento, endereco, email } = CONFIG.vendedor;
  return [nome && nome !== CONFIG.nomeLoja && nome, documento, endereco || CONFIG.cidade, email].filter(Boolean);
};

export const dadosDoVendedor = () => html`
  <p><strong>${CONFIG.nomeLoja}</strong>${vendedor().map((linha) => html`<br />${linha}`)}<br />
    <a href="${linkDoWhatsapp("Olá! Vim pelo site.")}">WhatsApp ${formatarTelefone(CONFIG.whatsapp)}</a></p>`;

export const contarItens = ({ length }) => (length === 1 ? "1 item" : `${length} itens`);

export const linhaDoItem = (item, indice) => {
  const { nome } = buscarProduto(item.produtoId);
  return html`
    <li>
      <img class="vitrine" src="${fotoDoProduto(buscarProduto(item.produtoId), item)}" alt="" width="112" height="91" />
      <span class="item-texto"><strong>${item.quantidade}x ${nome}</strong>
        <span>${item.medida}, ${item.cor}</span></span>
      <span class="item-lado"><b>${emReais(calcularItem(item).total)}</b>
        <button type="button" data-tirar="${indice}" aria-label="Tirar ${nome}, ${item.medida}, ${item.cor}">Tirar</button></span>
    </li>`;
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
