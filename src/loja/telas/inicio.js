import { desenhar } from "../../comum/desenho.js";
import { html } from "../../comum/html.js";
import { ICONES } from "../../comum/icones.js";
import { CONFIG } from "../../config.js";
import { buscarProduto, LOCAIS, pesquisar, PRODUTOS, produtosDoLocal } from "../../dados/catalogo.js";
import { listarItens, repetirUltimoPedido, ultimoPedido } from "../../servicos/pedido.js";
import { calcularItem, emReais } from "../../servicos/precos.js";
import { formatarTelefone, linkDoWhatsapp } from "../../servicos/whatsapp.js";
import { cartaoDoProduto, etiqueta, trocarCorDoCartao } from "../partes.js";
import { desenharParede } from "./calcular.js";

const MENSAGEM_AJUDA = "Olá! Não sei qual gancho serve na minha parede. Posso mandar uma foto?";
const CAPA = { produtoId: "gancho-painel-canaletado", medida: "20 cm", cor: "Branco", quantidade: 100 };
const EXEMPLO = { produtoId: "gancho-painel-canaletado", medida: "15 cm", cor: "Zincado" };
const QUANTIDADES_DO_EXEMPLO = [1, 25, 50, 100, 200, 500];

// Continua valendo quando o cliente abre um produto e volta.
let localEscolhido = "";

const capa = () => html`
  <section class="capa">
    <h1>Ganchos e expositores para a sua loja</h1>
    <p>Veja o preço na hora e peça pelo WhatsApp.</p>
    <a href="#/produto/${CAPA.produtoId}?${new URLSearchParams({ medida: CAPA.medida, cor: CAPA.cor })}"
      aria-label="Ver gancho para painel de ${CAPA.medida}">
      ${desenhar(buscarProduto(CAPA.produtoId).desenho, { ...CAPA, recorte: "16 14 178 70" })}
      ${etiqueta(calcularItem(CAPA).unitario, `gancho ${CAPA.medida}, levando ${CAPA.quantidade}`)}
    </a>
  </section>`;

const botaoDoLocal = ({ id, curto, desenho, cor }) => html`
  <button type="button" data-local="${id}" aria-pressed="${String(id === localEscolhido)}">
    <span class="vitrine">${desenho ? desenhar(desenho, { cor, medida: "10 cm" }) : ICONES.produtos}</span>${curto}
  </button>`;

const locais = () =>
  LOCAIS.map(({ id, curto }) => ({
    id,
    curto,
    desenho: produtosDoLocal(id)[0].desenho,
    cor: id === "acessorios" ? "Vermelho" : "Cromado",
  }));

const produtosEscolhidos = () => (localEscolhido ? produtosDoLocal(localEscolhido) : PRODUTOS);

const catalogo = () => html`
  <section class="catalogo">
    <h2>Onde você vai pendurar?</h2>
    <div class="locais">${[{ id: "", curto: "Todos" }, ...locais()].map(botaoDoLocal)}</div>
    <div class="grade" data-grade>${produtosEscolhidos().map(cartaoDoProduto)}</div>
    <a class="ajuda" href="${linkDoWhatsapp(MENSAGEM_AJUDA)}">Não sabe qual serve? Mande uma foto</a>
  </section>`;

const convite = html`
  <section class="convite">
    <div><h2>Quantos ganchos cabem na sua parede?</h2>
      <p>Diga a largura e a altura. O site faz a conta.</p>
      <a class="botao principal" href="#/calcular">Calcular minha parede</a></div>
    ${desenharParede({ colunas: 10, linhas: 4 })}
  </section>`;

const precoPorQuantidade = () => html`
  <section class="precos">
    <h2>Quanto mais leva, menos paga</h2>
    <p>Preço de cada gancho para painel de ${EXEMPLO.medida}, zincado:</p>
    <ul>${QUANTIDADES_DO_EXEMPLO.map(
      (quantidade) => html`<li><b>${emReais(calcularItem({ ...EXEMPLO, quantidade }).unitario)}</b>
        ${quantidade === 1 ? "1 peça" : `${quantidade} peças`}</li>`,
    )}</ul>
  </section>`;

const comoComprar = html`
  <section><h2>Como comprar</h2>
    <ol class="passos">
      <li><strong>Escolha</strong> o produto, a medida e a quantidade.</li>
      <li><strong>Envie</strong> o pedido pronto pelo WhatsApp.</li>
      <li><strong>Combine</strong> o pagamento e a entrega com a loja.</li>
    </ol></section>`;

const contato = html`
  <footer class="contato"><strong class="marca">${ICONES.marca}${CONFIG.nomeLoja}</strong>
    <p>${CONFIG.cidade}<br />${CONFIG.horario}</p>
    <a href="${linkDoWhatsapp("Olá! Vim pelo site.")}">WhatsApp ${formatarTelefone(CONFIG.whatsapp)}</a>
  </footer>`;

const paginaInicial = () => html`
  ${capa()}
  ${!listarItens().length &&
  ultimoPedido().length > 0 &&
  html`<button class="botao repetir" type="button" data-repetir>Repetir meu último pedido</button>`}
  ${catalogo()}${convite}${precoPorQuantidade()}${comoComprar}${contato}`;

function resultados(texto) {
  const produtos = pesquisar(texto);
  return produtos.length
    ? html`<div class="grade">${produtos.map(cartaoDoProduto)}</div>`
    : html`<p class="vazio">Não achei “${texto}”. Tente “painel”, “régua” ou “15 cm”.</p>`;
}

export function telaInicio({ tela }) {
  tela.innerHTML = html`
    <div class="faixa-busca"><input class="busca" type="search" placeholder="Buscar produto ou medida" aria-label="Buscar produto ou medida" /></div>
    <div data-conteudo></div>`;
  const conteudo = tela.querySelector("[data-conteudo]");

  const mostrar = (texto) => {
    conteudo.innerHTML = texto ? resultados(texto) : paginaInicial();
  };

  function escolherLocal(id) {
    localEscolhido = id;
    for (const botao of conteudo.querySelectorAll("[data-local]")) {
      botao.setAttribute("aria-pressed", String(botao.dataset.local === id));
    }
    conteudo.querySelector("[data-grade]").innerHTML = html`${produtosEscolhidos().map(cartaoDoProduto)}`;
  }

  tela.querySelector(".busca").addEventListener("input", ({ target }) => mostrar(target.value.trim()));
  conteudo.addEventListener("click", ({ target }) => {
    const botao = target.closest("button");
    if (!botao) return;
    if ("local" in botao.dataset) escolherLocal(botao.dataset.local);
    if (botao.dataset.escolherCor) {
      trocarCorDoCartao(botao, buscarProduto(botao.closest(".cartao").dataset.produto));
    }
    if ("repetir" in botao.dataset) {
      repetirUltimoPedido();
      location.hash = "#/pedido";
    }
  });

  mostrar("");
  return {};
}
