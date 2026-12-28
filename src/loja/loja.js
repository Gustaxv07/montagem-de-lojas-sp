import { html } from "../comum/html.js";
import { ICONES } from "../comum/icones.js";
import { CONFIG } from "../config.js";
import { bancoConfigurado, buscarPrecos } from "../servicos/banco.js";
import { aoMudarPedido, listarItens } from "../servicos/pedido.js";
import { usarPrecosDoBanco } from "../servicos/precos.js";
import { linkDoWhatsapp } from "../servicos/whatsapp.js";
import { ligarPilula, passarPeloEsqueleto, surgir, tirarEsqueleto } from "./movimento.js";
import { criarPainelDoPedido } from "./painel-pedido.js";
import { contarItens } from "./partes.js";
import { telaCalcular } from "./telas/calcular.js";
import { telaCompra } from "./telas/compra.js";
import { telaEnviado } from "./telas/enviado.js";
import { telaInicio } from "./telas/inicio.js";
import { telaPedido } from "./telas/pedido.js";
import { telaPrivacidade } from "./telas/privacidade.js";
import { telaProduto } from "./telas/produto.js";

const TELAS = {
  "": telaInicio,
  calcular: telaCalcular,
  produto: telaProduto,
  pedido: telaPedido,
  enviado: telaEnviado,
  compra: telaCompra,
  privacidade: telaPrivacidade,
};

const topo = document.querySelector("#topo");
const menu = document.querySelector("#menu");
const tela = document.querySelector("#tela");
const acao = document.querySelector("#acao");
const whatsapp = document.querySelector("#whatsapp");
const pedido = document.querySelector("#pedido");

let nomeAtual = null;
let rolagemDoInicio = 0;
let painel = null;

function desenharTopo(titulo) {
  topo.innerHTML = titulo
    ? html`<a class="voltar" href="#/">${ICONES.voltar}Voltar</a><h1><span class="txt">${titulo}</span></h1>`
    : html`<a class="marca" href="#/">${ICONES.marca}${CONFIG.nomeLoja}</a><span class="marca-local">${CONFIG.cidade}</span>`;
}

// No celular o pedido é o botão redondo ao lado do menu; no computador, o último item do menu.
function criarMenu() {
  const link = (destino, icone, rotulo) => html`
    <a href="#/${destino}" data-destino="${destino}"><span class="rotulo">${icone}<span>${rotulo}</span></span></a>`;
  menu.innerHTML = html`
    ${link("", ICONES.produtos, "Produtos")}
    ${link("calcular", ICONES.calcular, "Calcular")}
    <button class="abre-pedido" type="button" aria-haspopup="dialog" aria-expanded="false">
      <span class="rotulo">${ICONES.pedido}<span>Pedido</span><b class="conta"></b></span></button>`;
  pedido.innerHTML = html`${ICONES.pedido}<b class="conta"></b>`;
}

function marcarMenu(nome) {
  for (const link of menu.querySelectorAll("a")) {
    if (link.dataset.destino === nome) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

function atualizarContador() {
  const itens = listarItens();
  for (const botao of [pedido, menu.querySelector(".abre-pedido")]) {
    const conta = botao.querySelector(".conta");
    const mudou = conta.textContent !== String(itens.length);
    conta.textContent = itens.length;
    conta.hidden = !itens.length;
    botao.setAttribute("aria-label", itens.length ? `Pedido, ${contarItens(itens)}` : "Pedido vazio");
    if (mudou && itens.length) surgir(conta);
  }
}

const abrirPedido = (botao, posicao) => painel.abrir(botao, { mostrarItem: posicao });

function mudarDeTela() {
  mostrarTela();
  painel.fechar({ devolverFoco: false });
  tela.focus({ preventScroll: true });
  if (nomeAtual === "produto") passarPeloEsqueleto(document.body);
  else surgir(tela);
}

// Endereços: #/tela/parametro?opcao=valor
function mostrarTela() {
  const [caminho, busca] = location.hash.replace(/^#\/?/, "").split("?");
  const [pedida, parametro] = caminho.split("/");
  const nome = Object.hasOwn(TELAS, pedida) ? pedida : "";
  if (nomeAtual === "") rolagemDoInicio = tela.dataset.rolagem ?? 0;

  tirarEsqueleto(document.body);
  acao.replaceChildren();
  const opcoes = Object.fromEntries(new URLSearchParams(busca));
  const cabecalho = TELAS[nome]({ tela, acao, parametro, opcoes, abrirPedido });
  if (!cabecalho) {
    location.replace("#/");
    return;
  }
  document.body.dataset.tela = nome || "inicio";
  desenharTopo(cabecalho.titulo);
  marcarMenu(nome);
  if (!painel.estaAberto()) tela.focus({ preventScroll: true });
  scrollTo(0, nome === "" && nomeAtual !== "" ? rolagemDoInicio : 0);
  nomeAtual = nome;
}

async function iniciar() {
  history.scrollRestoration = "manual";
  whatsapp.href = linkDoWhatsapp("Olá! Vim pelo site.");
  whatsapp.innerHTML = ICONES.whatsapp;
  // Guarda onde o cliente parou na lista, para o "Voltar" devolver ao mesmo ponto.
  addEventListener("click", () => (tela.dataset.rolagem = scrollY), { capture: true });
  addEventListener("hashchange", mudarDeTela);
  criarMenu();
  atualizarContador();
  aoMudarPedido(atualizarContador);
  painel = criarPainelDoPedido(document.querySelector("#painel"), {
    botoesFixos: [pedido, menu.querySelector(".abre-pedido")],
  });
  mostrarTela();
  ligarPilula(menu);
  if (!bancoConfigurado()) return;
  try {
    usarPrecosDoBanco(await buscarPrecos());
    const digitando = document.activeElement?.matches("input");
    if (!digitando) mostrarTela();
    painel.atualizar();
  } catch (erro) {
    console.warn("Usando os preços do catálogo:", erro);
  }
}

iniciar();
