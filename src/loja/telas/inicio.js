import { desenhar } from "../../comum/desenho.js";
import { html } from "../../comum/html.js";
import { LOCAIS, pesquisar, produtosDoLocal } from "../../dados/catalogo.js";
import { listarItens, repetirUltimoPedido, ultimoPedido } from "../../servicos/pedido.js";
import { linkDoWhatsapp } from "../../servicos/whatsapp.js";
import { linhaDoProduto, mostrarBarraDoPedido } from "../partes.js";

const MENSAGEM_AJUDA =
  "Olá! Não sei qual gancho serve na minha parede. Posso mandar uma foto?";

function destinoDoLocal(local) {
  const produtos = produtosDoLocal(local.id);
  return produtos.length === 1 ? `#/produto/${produtos[0].id}` : `#/local/${local.id}`;
}

const blocoDoLocal = (local) => html`
  <a class="bloco" href="${destinoDoLocal(local)}">
    ${desenhar(produtosDoLocal(local.id)[0].desenho, {
      cor: produtosDoLocal(local.id)[0].cores[0],
      haste: 170,
    })}
    <strong>${local.nome}</strong>
    <span>${local.dica}</span>
  </a>`;

const escolhas = () => html`
  <h1 class="pergunta">Onde você vai pendurar?</h1>
  <div class="blocos">${LOCAIS.map(blocoDoLocal)}</div>
  ${!listarItens().length &&
  ultimoPedido().length > 0 &&
  html`<button class="botao" type="button" data-repetir>Repetir meu último pedido</button>`}
  <a class="ajuda" href="${linkDoWhatsapp(MENSAGEM_AJUDA)}">Não sabe qual? Mande uma foto</a>`;

function resultados(texto) {
  const produtos = pesquisar(texto);
  return produtos.length
    ? html`<div class="lista">${produtos.map(linhaDoProduto)}</div>`
    : html`<p class="vazio">Não achei “${texto}”. Tente “painel”, “régua” ou “15 cm”.</p>`;
}

export function telaInicio({ tela, acao }) {
  tela.innerHTML = html`
    <input class="busca" type="search" placeholder="Buscar produto" aria-label="Buscar produto" />
    <div data-conteudo aria-live="polite">${escolhas()}</div>`;

  const conteudo = tela.querySelector("[data-conteudo]");
  tela.querySelector(".busca").addEventListener("input", ({ target }) => {
    const texto = target.value.trim();
    conteudo.innerHTML = texto ? resultados(texto) : escolhas();
  });
  conteudo.addEventListener("click", ({ target }) => {
    if (!target.closest("[data-repetir]")) return;
    repetirUltimoPedido();
    location.hash = "#/pedido";
  });

  mostrarBarraDoPedido(acao);
  return {};
}
