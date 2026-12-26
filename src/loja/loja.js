import { html } from "../comum/html.js";
import { CONFIG } from "../config.js";
import { bancoConfigurado, buscarPrecos } from "../servicos/banco.js";
import { usarPrecosDoBanco } from "../servicos/precos.js";
import { telaEnviado } from "./telas/enviado.js";
import { telaInicio } from "./telas/inicio.js";
import { telaLocal } from "./telas/local.js";
import { telaPedido } from "./telas/pedido.js";
import { telaProduto } from "./telas/produto.js";

const TELAS = {
  inicio: telaInicio,
  local: telaLocal,
  produto: telaProduto,
  pedido: telaPedido,
  enviado: telaEnviado,
};

const topo = document.querySelector("#topo");
const tela = document.querySelector("#tela");
const acao = document.querySelector("#acao");

function desenharTopo({ titulo, voltar }) {
  topo.innerHTML = titulo
    ? html`<a class="voltar" href="${voltar}">‹ Voltar</a><h1>${titulo}</h1>`
    : html`<span class="marca">${CONFIG.nomeLoja}</span><span class="marca-local">${CONFIG.cidade}</span>`;
}

function mostrarTela() {
  const [nome, parametro] = location.hash.replace(/^#\/?/, "").split("/");
  const montar = Object.hasOwn(TELAS, nome) ? TELAS[nome] : telaInicio;
  acao.replaceChildren();
  const cabecalho = montar({ tela, acao, parametro });
  if (!cabecalho) {
    location.replace("#/");
    return;
  }
  desenharTopo(cabecalho);
  scrollTo(0, 0);
  tela.focus({ preventScroll: true });
}

async function iniciar() {
  mostrarTela();
  addEventListener("hashchange", mostrarTela);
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
