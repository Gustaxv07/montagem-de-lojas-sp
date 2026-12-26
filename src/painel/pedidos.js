import { html } from "../comum/html.js";
import { CONFIG } from "../config.js";
import { emReais } from "../servicos/precos.js";
import { formatarTelefone, linkDoWhatsapp } from "../servicos/whatsapp.js";
import { listarPedidos, mudarSituacao, removerPedido } from "./dados.js";

const INTERVALO_MS = 30000;
const SITUACOES = { novo: "Novo", respondido: "Respondido", fechado: "Fechado" };

const quando = (data) =>
  new Date(data).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

const linkDeResposta = (pedido) =>
  linkDoWhatsapp(
    `Olá, ${pedido.nome}! Aqui é da ${CONFIG.nomeLoja}. Recebi seu pedido ${pedido.codigo}.`,
    `55${pedido.whatsapp}`,
  );

const cartao = (pedido) => html`
  <article class="pedido" data-id="${pedido.id}">
    <header><strong>${pedido.nome}</strong>
      <span class="situacao ${pedido.situacao}">${SITUACOES[pedido.situacao]}</span></header>
    <p class="detalhe">${quando(pedido.criado_em)} · ${pedido.codigo}<br />
      ${formatarTelefone(pedido.whatsapp)}${pedido.cidade && ` · ${pedido.cidade}`}</p>
    <ul>${pedido.itens.map(
      (item) => html`<li>${item.quantidade}x ${item.nome}, ${item.medida}, ${item.cor}</li>`,
    )}</ul>
    <p class="valor">${emReais(Number(pedido.total))}</p>
    <a class="botao principal whatsapp" href="${linkDeResposta(pedido)}" target="_blank" rel="noopener"
      ${pedido.situacao === "novo" && html`data-situacao="respondido"`}>Responder no WhatsApp</a>
    <button class="botao" type="button" data-situacao="${pedido.situacao === "fechado" ? "respondido" : "fechado"}">
      ${pedido.situacao === "fechado" ? "Reabrir pedido" : "Marcar como fechado"}</button>
    <button class="botao remover" type="button" data-remover="${pedido.nome}">Remover pedido</button>
  </article>`;

export function abaPedidos({ area, avisar, falhou }) {
  let fechados = false;
  let ativa = true;

  area.innerHTML = html`
    <button class="botao" type="button" data-filtro></button>
    <div class="pedidos" aria-live="polite"></div>
    <dialog class="confirmar" aria-labelledby="pergunta-remover">
      <form method="dialog">
        <h2 id="pergunta-remover"></h2>
        <p>Ele será apagado de vez. Não dá para desfazer.</p>
        <button class="botao" value="" autofocus>Não, manter</button>
        <button class="botao perigo" value="remover">Sim, remover</button>
      </form>
    </dialog>`;
  const filtro = area.querySelector("[data-filtro]");
  const lista = area.querySelector(".pedidos");
  const confirmacao = area.querySelector("dialog");

  // Fica fora da lista porque ela é refeita a cada atualização automática.
  function confirmarRemocao(nome) {
    confirmacao.querySelector("h2").textContent = `Remover o pedido de ${nome}?`;
    confirmacao.returnValue = "";
    confirmacao.showModal();
    return new Promise((responder) => {
      confirmacao.addEventListener("close", () => responder(confirmacao.returnValue === "remover"), {
        once: true,
      });
    });
  }

  async function carregar() {
    const pedindoFechados = fechados;
    filtro.textContent = fechados ? "Ver pedidos abertos" : "Ver pedidos fechados";
    try {
      const pedidos = await listarPedidos(pedindoFechados);
      if (!ativa || pedindoFechados !== fechados) return;
      const novos = pedidos.filter(({ situacao }) => situacao === "novo").length;
      if (!fechados) document.title = novos ? `(${novos}) Painel Andrexpo` : "Painel Andrexpo";
      avisar("");
      lista.innerHTML = pedidos.length
        ? html`${pedidos.map(cartao)}`
        : html`<p class="vazio">Nenhum pedido ${fechados ? "fechado" : "aberto"}.</p>`;
    } catch (erro) {
      if (ativa) falhou(erro);
    }
  }

  filtro.addEventListener("click", () => {
    fechados = !fechados;
    carregar();
  });
  lista.addEventListener("click", async ({ target }) => {
    const { situacao, remover } = target.dataset;
    if (!situacao && remover === undefined) return;
    const { id } = target.closest("[data-id]").dataset;
    if (!situacao && !(await confirmarRemocao(remover))) return;
    try {
      await (situacao ? mudarSituacao(id, situacao) : removerPedido(id));
      await carregar();
    } catch (erro) {
      falhou(erro);
    }
  });

  const atualizarSeVisivel = () => {
    if (!document.hidden) carregar();
  };
  const relogio = setInterval(atualizarSeVisivel, INTERVALO_MS);
  document.addEventListener("visibilitychange", atualizarSeVisivel);
  carregar();

  return () => {
    ativa = false;
    clearInterval(relogio);
    document.removeEventListener("visibilitychange", atualizarSeVisivel);
  };
}
