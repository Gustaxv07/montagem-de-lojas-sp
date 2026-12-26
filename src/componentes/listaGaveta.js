// ============================================================================
// GAVETA RÁPIDA DO PEDIDO, BARRA FLUTUANTE E TOAST DE CONFIRMAÇÃO
// ----------------------------------------------------------------------------
// Controla:
// - Contadores no cabeçalho (`#contador-lista-topo`) e abas (`#badge-orcamento-*`)
// - Barra flutuante discreta (`#barra-pedido-flutuante`) fora da visão Orçamento
// - Gaveta lateral/inferior (`#gaveta-lista` + `#backdrop-gaveta`) com ajuste rápido
// - Toast de feedback (`#toast-aviso`)
// ============================================================================

import { buscarProdutoPorId } from "../dados/catalogo.js";
import { estadoLista } from "../servicos/estadoLista.js";
import { formatarMoedaBRL } from "../servicos/precos.js";
import { renderizarIlustracaoProduto } from "./ilustracaoProduto.js";

let temporizadorToast = null;
let temporizadorOcultarToast = null;

function escaparHtml(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Exibe uma mensagem rápida no toast inferior (`#toast-aviso`).
 * Respeita `[hidden]` e a classe `.visivel` definidos em `base.css`.
 *
 * @param {string} mensagem
 * @param {number} [duracaoMs=2800]
 */
export function mostrarToast(mensagem, duracaoMs = 2800) {
  if (typeof document === "undefined" || !mensagem) return;
  const toast = document.getElementById("toast-aviso");
  if (!toast) return;

  if (temporizadorToast) clearTimeout(temporizadorToast);
  if (temporizadorOcultarToast) clearTimeout(temporizadorOcultarToast);

  toast.textContent = String(mensagem);
  toast.hidden = false;

  // Garante transição suave após remover `hidden`
  requestAnimationFrame(() => {
    toast.classList.add("visivel");
  });

  temporizadorToast = setTimeout(() => {
    toast.classList.remove("visivel");
    temporizadorOcultarToast = setTimeout(() => {
      toast.hidden = true;
    }, 220);
  }, duracaoMs);
}

/**
 * Inicializa os contadores, a barra flutuante e a gaveta rápida do pedido.
 *
 * @param {object} [opcoes]
 * @param {() => void} [opcoes.aoIrParaOrcamento]
 * @param {(msg: string) => void} [opcoes.aoNotificarToast]
 * @returns {{
 *   abrirGaveta: () => void,
 *   fecharGaveta: () => void,
 *   atualizarBarraFlutuante: (visaoAtual: string) => void
 * }}
 */
export function inicializarListaGaveta({
  aoIrParaOrcamento,
  aoNotificarToast,
} = {}) {
  const btnAbrirTopo =
    typeof document !== "undefined" ? document.getElementById("botao-abrir-lista") : null;
  const contadorTopo =
    typeof document !== "undefined" ? document.getElementById("contador-lista-topo") : null;
  const badgeDesktop =
    typeof document !== "undefined"
      ? document.getElementById("badge-orcamento-desktop")
      : null;
  const badgeMobile =
    typeof document !== "undefined"
      ? document.getElementById("badge-orcamento-mobile")
      : null;
  const barraFlutuante =
    typeof document !== "undefined"
      ? document.getElementById("barra-pedido-flutuante")
      : null;
  const gaveta =
    typeof document !== "undefined" ? document.getElementById("gaveta-lista") : null;
  const backdrop =
    typeof document !== "undefined" ? document.getElementById("backdrop-gaveta") : null;

  let visaoAtual = "catalogo";
  let gavetaAberta = false;

  function atualizarContadores(totais) {
    const qtdLinhas = totais.totalLinhas || 0;
    const qtdPecas = totais.totalPecas || 0;
    const vazio = qtdPecas === 0;

    if (contadorTopo) {
      contadorTopo.textContent = String(qtdLinhas);
      contadorTopo.setAttribute("data-vazio", String(vazio));
      contadorTopo.title = `${qtdPecas} peças na lista`;
    }

    if (badgeDesktop) {
      badgeDesktop.textContent = String(qtdLinhas);
      badgeDesktop.setAttribute("data-vazio", String(vazio));
      badgeDesktop.title = `${qtdPecas} peças na lista`;
    }

    if (badgeMobile) {
      badgeMobile.textContent = String(qtdLinhas);
      badgeMobile.hidden = vazio;
      badgeMobile.title = `${qtdPecas} peças na lista`;
    }
  }

  function renderizarBarraFlutuante(totais) {
    if (!barraFlutuante) return;

    const deveMostrar = totais.totalPecas > 0 && visaoAtual !== "orcamento";
    barraFlutuante.hidden = !deveMostrar;
    if (!deveMostrar) {
      barraFlutuante.innerHTML = "";
      return;
    }

    const textoItens =
      totais.totalLinhas === 1 ? "1 item" : `${totais.totalLinhas} itens`;
    const textoPecas =
      totais.totalPecas === 1 ? "1 pç" : `${totais.totalPecas} pçs`;

    barraFlutuante.innerHTML = `
      <div class="barra-flutuante-conteudo">
        <div class="barra-flutuante-resumo">
          <strong class="mono">${textoItens} · ${textoPecas}</strong>
          <span>${formatarMoedaBRL(totais.totalMin)} a ${formatarMoedaBRL(totais.totalMax)}</span>
        </div>
        <div class="barra-flutuante-acoes">
          <button type="button" class="btn btn-primario btn-pequeno" data-barra-abrir-gaveta>
            Ver pedido →
          </button>
        </div>
      </div>
    `;
  }

  function renderizarGaveta(itens, totais) {
    if (!gaveta) return;

    const vazio = itens.length === 0;

    gaveta.innerHTML = `
      <div class="gaveta-cabecalho">
        <div>
          <h2 id="gaveta-titulo" class="gaveta-titulo">Sua Lista de Orçamento</h2>
          <p class="gaveta-subtitulo">
            ${
              vazio
                ? "Nenhum item adicionado ainda."
                : `${totais.totalLinhas} ${totais.totalLinhas === 1 ? "item" : "itens"} · ${totais.totalPecas} peças`
            }
          </p>
        </div>
        <button
          type="button"
          class="btn-fechar-overlay"
          data-gaveta-fechar
          aria-label="Fechar lista de pedido"
        >
          ✕
        </button>
      </div>

      <div class="gaveta-corpo">
        ${
          vazio
            ? `
          <div class="gaveta-vazia">
            <p>Adicione ganchos, barras ou kits do catálogo para montar seu orçamento atacado.</p>
          </div>
        `
            : `
          <ul class="gaveta-lista-itens">
            ${itens
              .map((item) => {
                const prod = buscarProdutoPorId(item.productId);
                const svgMini = renderizarIlustracaoProduto({
                  mountType: prod?.mountType || "slatwall",
                  sizeLabel: item.size,
                  finish: item.finish,
                  largura: 76,
                  altura: 52,
                  mostrarCota: false,
                });
                const subMin = Number(item.unitMin || 0) * Number(item.qty || 1);
                const subMax = Number(item.unitMax || 0) * Number(item.qty || 1);

                return `
                  <li class="gaveta-item" data-item-key="${escaparHtml(item.key)}">
                    <div class="gaveta-item-thumb">${svgMini}</div>
                    <div class="gaveta-item-info">
                      <strong class="gaveta-item-nome">${escaparHtml(item.productName)}</strong>
                      <span class="gaveta-item-meta">${escaparHtml(item.size)} · ${escaparHtml(item.finish)}</span>
                      <span class="gaveta-item-preco mono">${formatarMoedaBRL(subMin)} a ${formatarMoedaBRL(subMax)}</span>
                      <div class="gaveta-item-controles">
                        <div class="controle-qtd">
                          <button
                            type="button"
                            class="btn-qtd"
                            data-gaveta-delta="-1"
                            data-item-key="${escaparHtml(item.key)}"
                            aria-label="Diminuir quantidade de ${escaparHtml(item.productName)}"
                          >−</button>
                          <span class="qtd-valor mono">${item.qty}</span>
                          <button
                            type="button"
                            class="btn-qtd"
                            data-gaveta-delta="1"
                            data-item-key="${escaparHtml(item.key)}"
                            aria-label="Aumentar quantidade de ${escaparHtml(item.productName)}"
                          >+</button>
                        </div>
                        <button
                          type="button"
                          class="btn-remover-item"
                          data-gaveta-remover
                          data-item-key="${escaparHtml(item.key)}"
                        >
                          Remover
                        </button>
                      </div>
                    </div>
                  </li>
                `;
              })
              .join("")}
          </ul>
        `
        }
      </div>

      <div class="gaveta-rodape">
        ${
          vazio
            ? ""
            : `
          <div class="gaveta-total-linha">
            <span>Estimativa total (${totais.totalPecas} pçs)</span>
            <strong class="mono">${formatarMoedaBRL(totais.totalMin)} a ${formatarMoedaBRL(totais.totalMax)}</strong>
          </div>
        `
        }
        <div class="gaveta-botoes-rodape">
          ${
            vazio
              ? ""
              : `
            <button type="button" class="btn btn-fantasma btn-pequeno" data-gaveta-limpar>
              Limpar lista
            </button>
          `
          }
          <button type="button" class="btn btn-primario" data-gaveta-orcamento>
            Ir para orçamento →
          </button>
        </div>
      </div>
    `;
  }

  function abrirGaveta() {
    if (!gaveta || !backdrop) return;
    gavetaAberta = true;
    renderizarGaveta(estadoLista.obterItens(), estadoLista.obterTotais());
    backdrop.hidden = false;
    gaveta.hidden = false;
    requestAnimationFrame(() => {
      backdrop.classList.add("aberto");
      gaveta.classList.add("aberta");
    });
    const btnFechar = gaveta.querySelector("[data-gaveta-fechar]");
    if (btnFechar) btnFechar.focus();
  }

  function fecharGaveta() {
    if (!gaveta || !backdrop) return;
    gavetaAberta = false;
    backdrop.classList.remove("aberto");
    gaveta.classList.remove("aberta");
    backdrop.hidden = true;
    gaveta.hidden = true;
  }

  function atualizarTudo(snapshot = null) {
    const itens = snapshot?.itens || estadoLista.obterItens();
    const totais = snapshot?.totais || estadoLista.obterTotais();

    atualizarContadores(totais);
    renderizarBarraFlutuante(totais);
    if (gavetaAberta) {
      renderizarGaveta(itens, totais);
    }
  }

  function atualizarBarraFlutuante(novaVisao) {
    if (typeof novaVisao === "string" && novaVisao.length > 0) {
      visaoAtual = novaVisao;
    }
    renderizarBarraFlutuante(estadoLista.obterTotais());
  }

  if (btnAbrirTopo) {
    btnAbrirTopo.addEventListener("click", abrirGaveta);
  }

  if (backdrop) {
    backdrop.addEventListener("click", fecharGaveta);
  }

  if (barraFlutuante) {
    barraFlutuante.addEventListener("click", (evento) => {
      if (evento.target.closest("[data-barra-abrir-gaveta]")) {
        abrirGaveta();
      }
    });
  }

  if (gaveta) {
    gaveta.addEventListener("click", (evento) => {
      if (evento.target.closest("[data-gaveta-fechar]")) {
        fecharGaveta();
        return;
      }

      const btnDelta = evento.target.closest("[data-gaveta-delta]");
      if (btnDelta) {
        const key = btnDelta.getAttribute("data-item-key");
        const delta = Number(btnDelta.getAttribute("data-gaveta-delta"));
        if (key && Number.isFinite(delta)) {
          estadoLista.alterarQuantidade(key, delta);
        }
        return;
      }

      const btnRemover = evento.target.closest("[data-gaveta-remover]");
      if (btnRemover) {
        const key = btnRemover.getAttribute("data-item-key");
        if (key) {
          estadoLista.removerItem(key);
          if (typeof aoNotificarToast === "function") {
            aoNotificarToast("Item removido da lista.");
          }
        }
        return;
      }

      if (evento.target.closest("[data-gaveta-limpar]")) {
        estadoLista.limparLista();
        if (typeof aoNotificarToast === "function") {
          aoNotificarToast("Lista limpa.");
        }
        return;
      }

      if (evento.target.closest("[data-gaveta-orcamento]")) {
        fecharGaveta();
        if (typeof aoIrParaOrcamento === "function") {
          aoIrParaOrcamento();
        }
      }
    });
  }

  if (typeof document !== "undefined") {
    document.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape" && gavetaAberta) {
        fecharGaveta();
      }
    });
  }

  estadoLista.assinar(atualizarTudo);
  atualizarTudo();

  return {
    abrirGaveta,
    fecharGaveta,
    atualizarBarraFlutuante,
  };
}
