import { html } from "../../comum/html.js";
import { ICONES } from "../../comum/icones.js";
import { CONFIG } from "../../config.js";
import { buscarProduto, LOCAIS, pesquisar, PRODUTOS, produtosDoLocal } from "../../dados/catalogo.js";
import { listarItens, repetirUltimoPedido, ultimoPedido } from "../../servicos/pedido.js";
import { calcularItem } from "../../servicos/precos.js";
import { formatarTelefone, linkDoWhatsapp } from "../../servicos/whatsapp.js";
import { ligarBusca, linhaDaBusca } from "../busca.js";
import { ligarPilula, passarPeloEsqueleto, tirarEsqueleto } from "../movimento.js";
import { ligarPalco } from "../palco.js";
import { cartaoDoProduto, trocarCorDoCartao } from "../partes.js";

const MENSAGEM_AJUDA = "Olá! Não sei qual gancho serve na minha parede. Posso mandar uma foto?";
const EXEMPLO = { produtoId: "gancho-painel-canaletado", medida: "15 cm", cor: "Zincado" };
const QUANTIDADES_DO_EXEMPLO = [1, 25, 50, 100, 200, 500];

// Continua valendo quando o cliente abre um produto e volta.
let localEscolhido = "";

const capa = html`
  <section class="capa">
    <div class="capa-cena"><img src="imagens/capa.webp" alt="Parede de loja com ganchos e produtos pendurados" /></div>
    <div class="capa-texto">
      <div class="capa-frase">
        <h1>Sua loja montada, gancho por gancho.</h1>
        <p>Ganchos e expositores com preço na hora e pedido pelo WhatsApp.</p>
      </div>
      <a class="botao claro" href="#/calcular">Montar minha parede</a>
    </div>
  </section>`;

const botaoDoLocal = ({ id, curto }) => html`
  <button type="button" data-local="${id}" aria-pressed="${String(id === localEscolhido)}"><span class="rotulo">${curto}</span></button>`;

const produtosEscolhidos = () => (localEscolhido ? produtosDoLocal(localEscolhido) : PRODUTOS);

const catalogo = () => html`
  <section class="catalogo">
    ${linhaDaBusca("Onde você vai pendurar?")}
    <div class="locais">${[{ id: "", curto: "Todos" }, ...LOCAIS].map(botaoDoLocal)}</div>
    <div class="grade" data-grade>${produtosEscolhidos().map(cartaoDoProduto)}</div>
    <a class="ajuda" href="${linkDoWhatsapp(MENSAGEM_AJUDA)}">Não sabe qual serve? Mande uma foto</a>
  </section>`;

const convite = html`
  <section class="convite">
    <h2>Quantos ganchos cabem na sua parede?</h2>
    <p>Diga a largura e a altura. O site monta a parede em 3D e faz a conta.</p>
    <a class="botao claro" href="#/calcular">Montar minha parede</a>
  </section>`;

const precoPorQuantidade = () => {
  const degraus = QUANTIDADES_DO_EXEMPLO.map((quantidade) => ({
    quantidade,
    unitario: calcularItem({ ...EXEMPLO, quantidade }).unitario,
  }));
  return html`
    <section class="precos">
      <h2>Quanto mais leva, menos paga</h2>
      <p>Preço de cada gancho para painel de ${EXEMPLO.medida}, zincado.</p>
      <ul>${degraus.map(
        ({ quantidade, unitario }) => html`
          <li><b>${unitario.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</b>
            <i style="--parte: ${(unitario / degraus[0].unitario).toFixed(2)}"></i>
            <span>${quantidade}</span></li>`,
      )}</ul>
      <p class="legenda">Quantidade de peças</p>
    </section>`;
};

const comoComprar = html`
  <section><h2>Como comprar</h2>
    <ol class="passos">
      <li><strong>Escolha</strong> o produto, a medida e a quantidade.</li>
      <li><strong>Envie</strong> o pedido pronto pelo WhatsApp.</li>
      <li><strong>Combine</strong> o pagamento e a entrega com a loja.</li>
    </ol></section>`;

const contato = html`
  <footer class="contato"><strong class="marca">${ICONES.marca}${CONFIG.nomeLoja}</strong>
    <p>${Object.values(CONFIG.vendedor).filter(Boolean).map((linha) => html`${linha}<br />`)}
      ${!CONFIG.vendedor.endereco && html`${CONFIG.cidade}<br />`}${CONFIG.horario}</p>
    <a href="${linkDoWhatsapp("Olá! Vim pelo site.")}">WhatsApp ${formatarTelefone(CONFIG.whatsapp)}</a>
    <nav aria-label="Informações"><a href="#/compra">Termos e trocas</a><a href="#/privacidade">Privacidade</a></nav>
  </footer>`;

const paginaInicial = () => html`
  ${capa}
  ${!listarItens().length &&
  ultimoPedido().length > 0 &&
  html`<button class="botao repetir" type="button" data-repetir>Repetir meu último pedido</button>`}
  ${catalogo()}${convite}${precoPorQuantidade()}${comoComprar}${contato}`;

const NADA = (texto) =>
  html`<p class="vazio">Não achei “${texto}”. Tente “painel”, “régua” ou “15 cm”.</p>`;

export function telaInicio({ tela }) {
  tela.innerHTML = paginaInicial();
  const grade = tela.querySelector("[data-grade]");
  const locais = tela.querySelector(".locais");
  const busca = ligarBusca(tela.querySelector(".catalogo"), mostrarProdutos);

  function mostrarProdutos() {
    const texto = busca.texto();
    tirarEsqueleto(grade);
    const produtos = texto ? pesquisar(texto) : produtosEscolhidos();
    grade.innerHTML = produtos.length ? html`${produtos.map(cartaoDoProduto)}` : NADA(texto);
    for (const botao of tela.querySelectorAll("[data-local]")) {
      botao.setAttribute("aria-pressed", String(!texto && botao.dataset.local === localEscolhido));
    }
  }

  ligarPilula(locais);
  // "load" e "error" não sobem pela página; por isso a escuta na captura.
  for (const evento of ["load", "error"]) {
    grade.addEventListener(evento, ({ target }) => target.classList.add("pronta"), { capture: true });
  }
  tela.querySelector(".catalogo").addEventListener("click", ({ target }) => {
    const botao = target.closest("button");
    if (!botao) return;
    if ("local" in botao.dataset) {
      if (botao.getAttribute("aria-pressed") === "true") return;
      localEscolhido = botao.dataset.local;
      busca.fechar();
      mostrarProdutos();
      passarPeloEsqueleto(grade);
    } else if ("escolherCor" in botao.dataset) {
      trocarCorDoCartao(botao, buscarProduto(botao.closest(".cartao").dataset.produto));
    }
  });
  tela.querySelector("[data-repetir]")?.addEventListener("click", () => {
    repetirUltimoPedido();
    location.hash = "#/pedido";
  });

  const opcoes = { sombraNaParede: false, margem: 1, giro: 0.35, entrada: 0.3 };
  ligarPalco(tela.querySelector(".capa-cena"), opcoes, (estudio, { criarVitrine }) => {
    const vitrine = criarVitrine();
    estudio.mostrar(vitrine, vitrine.enquadrar);
  });
  return {};
}
