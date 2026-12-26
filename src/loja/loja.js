import { html } from "../comum/html.js";
import { ICONES } from "../comum/icones.js";
import { CONFIG } from "../config.js";
import { bancoConfigurado, buscarPrecos } from "../servicos/banco.js";
import { listarItens } from "../servicos/pedido.js";
import { usarPrecosDoBanco } from "../servicos/precos.js";
import { linkDoWhatsapp } from "../servicos/whatsapp.js";
import { telaCalcular } from "./telas/calcular.js";
import { telaEnviado } from "./telas/enviado.js";
import { telaInicio } from "./telas/inicio.js";
import { telaPedido } from "./telas/pedido.js";
import { telaProduto } from "./telas/produto.js";

const TELAS = {
  "": telaInicio,
  calcular: telaCalcular,
  produto: telaProduto,
  pedido: telaPedido,
  enviado: telaEnviado,
};

const topo = document.querySelector("#topo");
const menu = document.querySelector("#menu");
const tela = document.querySelector("#tela");
const acao = document.querySelector("#acao");
const whatsapp = document.querySelector("#whatsapp");

let nomeAtual = null;
let rolagemDoInicio = 0;

function desenharTopo(titulo) {
  topo.innerHTML = titulo
    ? html`<a class="voltar" href="#/">${ICONES.voltar}Voltar</a><h1>${titulo}</h1>`
    : html`<a class="marca" href="#/">${ICONES.marca}${CONFIG.nomeLoja}</a><span class="marca-local">${CONFIG.cidade}</span>`;
}

function desenharMenu(nome) {
  const quantidade = listarItens().length;
  const link = (destino, icone, rotulo, conta) => html`
    <a href="#/${destino}" ${destino === nome && html`aria-current="page"`}>
      ${icone}<span>${rotulo}</span>${conta > 0 && html`<b>${conta}</b>`}</a>`;
  menu.innerHTML = html`
    ${link("", ICONES.produtos, "Produtos")}
    ${link("calcular", ICONES.calcular, "Calcular")}
    ${link("pedido", ICONES.pedido, "Pedido", quantidade)}`;
}

// Endereços: #/tela/parametro?opcao=valor
function mostrarTela() {
  const [caminho, busca] = location.hash.replace(/^#\/?/, "").split("?");
  const [pedida, parametro] = caminho.split("/");
  const nome = Object.hasOwn(TELAS, pedida) ? pedida : "";
  if (nomeAtual === "") rolagemDoInicio = tela.dataset.rolagem ?? 0;

  acao.replaceChildren();
  const opcoes = Object.fromEntries(new URLSearchParams(busca));
  const cabecalho = TELAS[nome]({ tela, acao, parametro, opcoes });
  if (!cabecalho) {
    location.replace("#/");
    return;
  }
  document.body.dataset.tela = nome || "inicio";
  desenharTopo(cabecalho.titulo);
  desenharMenu(nome);
  tela.focus({ preventScroll: true });
  scrollTo(0, nome === "" && nomeAtual !== "" ? rolagemDoInicio : 0);
  nomeAtual = nome;
}

async function iniciar() {
  history.scrollRestoration = "manual";
  whatsapp.href = linkDoWhatsapp("Olá! Vim pelo site.");
  whatsapp.innerHTML = ICONES.whatsapp;
  // Guarda onde o cliente parou na lista, para o "Voltar" devolver ao mesmo ponto.
  addEventListener("click", () => (tela.dataset.rolagem = scrollY), { capture: true });
  addEventListener("hashchange", mostrarTela);
  mostrarTela();
  if (!bancoConfigurado()) return;
  try {
    usarPrecosDoBanco(await buscarPrecos());
    const digitando = document.activeElement?.matches("input");
    if (!digitando) mostrarTela();
  } catch (erro) {
    console.warn("Usando os preços do catálogo:", erro);
  }
}

iniciar();
