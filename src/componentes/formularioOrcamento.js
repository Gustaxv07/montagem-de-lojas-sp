// ============================================================================
// FORMULÁRIO DE ORÇAMENTO, LISTA INLINE E MODAL DE CONFIRMAÇÃO WHATSAPP
// ----------------------------------------------------------------------------
// Gerencia:
// - Edição completa da lista na visão Orçamento (`#lista-orcamento-inline`)
// - Resumo de peças e estimativa (`#resumo-orcamento-inline`)
// - Máscara ao vivo e validação acessível de `#formulario-orcamento`
// - Montagem do payload de 8 chaves (`montarPayloadPlanilha`)
// - Envio `POST` `no-cors` ao Google Sheets + histórico + modal WhatsApp
// ============================================================================

import { buscarProdutoPorId } from "../dados/catalogo.js";
import { obterConfiguracao } from "../servicos/configuracao.js";
import { estadoLista } from "../servicos/estadoLista.js";
import { formatarMoedaBRL, resumirDescontoProgressivo } from "../servicos/precos.js";
import {
  enviarOrcamentoPlanilha,
  formatarMascaraWhatsapp,
  gerarLinkWhatsapp,
  gerarTextoWhatsapp,
  montarPayloadPlanilha,
  validarWhatsappBrasileiro,
} from "../servicos/integracoes.js";
import { renderizarIlustracaoProduto } from "./ilustracaoProduto.js";

function escaparHtml(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function copiarTextoSeguro(texto) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      // Cai para fallback de textarea caso clipboard exija permissão
    }
  }
  if (typeof document !== "undefined") {
    const area = document.createElement("textarea");
    area.value = texto;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let copiado = false;
    try {
      copiado = document.execCommand("copy");
    } catch {
      copiado = false;
    }
    document.body.removeChild(area);
    return copiado;
  }
  return false;
}

/**
 * Inicializa a visão Orçamento: lista editável inline, resumo, formulário e modal.
 *
 * @param {object} [opcoes]
 * @param {(msg: string) => void} [opcoes.aoNotificarToast]
 * @returns {{ renderizarListaInline: () => void }}
 */
export function inicializarFormularioOrcamento({ aoNotificarToast } = {}) {
  const contLista =
    typeof document !== "undefined"
      ? document.getElementById("lista-orcamento-inline")
      : null;
  const contResumo =
    typeof document !== "undefined"
      ? document.getElementById("resumo-orcamento-inline")
      : null;
  const formulario =
    typeof document !== "undefined"
      ? document.getElementById("formulario-orcamento")
      : null;

  const campoNome = document.getElementById("nome");
  const campoWhatsapp = document.getElementById("whatsapp");
  const campoCidade = document.getElementById("cidade");
  const campoSegmento = document.getElementById("segmento");
  const campoTipoServico = document.getElementById("tipoServico");
  const campoObservacoes = document.getElementById("observacoes");
  const feedbackFormulario = document.getElementById("feedback-formulario");
  const btnEnviar = document.getElementById("btn-enviar-orcamento");

  const modalSucesso = document.getElementById("modal-sucesso");
  const textoModalSucesso = document.getElementById("texto-modal-sucesso");
  const linkWhatsappModal = document.getElementById("link-whatsapp-modal");
  const btnCopiarResumo = document.getElementById("btn-copiar-resumo");
  const btnFecharModal = document.getElementById("btn-fechar-modal-sucesso");

  let ultimoTextoResumo = "";
  let enviando = false;

  function renderizarListaInline() {
    const itens = estadoLista.obterItens();
    const totais = estadoLista.obterTotais();

    if (contLista) {
      if (itens.length === 0) {
        contLista.innerHTML = `
          <div class="orcamento-lista-vazia">
            <strong>Sua lista está vazia no momento</strong>
            <p>
              Você pode adicionar ganchos, barras ou kits no Catálogo e nas Ferramentas, ou preencher seus dados ao lado para solicitar atendimento direto pelo WhatsApp.
            </p>
          </div>
        `;
      } else {
        contLista.innerHTML = `
          <div class="orcamento-lista-topo">
            <span>${totais.totalLinhas} ${totais.totalLinhas === 1 ? "item" : "itens"} selecionados</span>
            <button type="button" class="btn-texto-perigo" data-inline-limpar>
              Limpar lista
            </button>
          </div>

          <ul class="orcamento-itens">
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
                const desconto = resumirDescontoProgressivo(item.qty);

                return `
                  <li class="orcamento-item" data-item-key="${escaparHtml(item.key)}">
                    <div class="orcamento-item-thumb">${svgMini}</div>
                    <div class="orcamento-item-corpo">
                      <div class="orcamento-item-topo">
                        <div>
                          <strong class="orcamento-item-nome">${escaparHtml(item.productName)}</strong>
                          <span class="orcamento-item-meta">${escaparHtml(item.size)} · ${escaparHtml(item.finish)}</span>
                        </div>
                        <button
                          type="button"
                          class="btn-remover-item"
                          data-inline-remover
                          data-item-key="${escaparHtml(item.key)}"
                          aria-label="Remover ${escaparHtml(item.productName)}"
                        >
                          Remover
                        </button>
                      </div>

                      <div class="orcamento-item-base">
                        <div class="controle-qtd">
                          <button
                            type="button"
                            class="btn-qtd"
                            data-inline-delta="-1"
                            data-item-key="${escaparHtml(item.key)}"
                            aria-label="Diminuir quantidade de ${escaparHtml(item.productName)}"
                          >−</button>
                          <input
                            type="number"
                            class="input-qtd mono"
                            min="1"
                            step="1"
                            value="${item.qty}"
                            data-inline-qty
                            data-item-key="${escaparHtml(item.key)}"
                            aria-label="Quantidade de ${escaparHtml(item.productName)}"
                          />
                          <button
                            type="button"
                            class="btn-qtd"
                            data-inline-delta="1"
                            data-item-key="${escaparHtml(item.key)}"
                            aria-label="Aumentar quantidade de ${escaparHtml(item.productName)}"
                          >+</button>
                        </div>

                        <div class="orcamento-item-valores">
                          <strong class="mono">${formatarMoedaBRL(subMin)} a ${formatarMoedaBRL(subMax)}</strong>
                          <span>
                            ${formatarMoedaBRL(item.unitMin)}–${formatarMoedaBRL(item.unitMax)}/un.
                            ${desconto.percentual > 0 ? `(${desconto.textoCurto})` : ""}
                          </span>
                        </div>
                      </div>
                    </div>
                  </li>
                `;
              })
              .join("")}
          </ul>
        `;
      }
    }

    if (contResumo) {
      if (totais.totalPecas === 0) {
        contResumo.innerHTML = `
          <div class="resumo-linha">
            <span>Modo de cotação</span>
            <strong>Atendimento direto sem pré-seleção</strong>
          </div>
          <p class="resumo-observacao">
            Ao enviar, geramos uma mensagem pronta para o WhatsApp da Andrexpo e registramos seu pedido.
          </p>
        `;
      } else {
        contResumo.innerHTML = `
          <div class="resumo-linha">
            <span>Total de peças</span>
            <strong class="mono">${totais.totalPecas} un. (${totais.totalLinhas} ${totais.totalLinhas === 1 ? "item" : "itens"})</strong>
          </div>
          <div class="resumo-linha resumo-linha-destaque">
            <span>Estimativa atacado</span>
            <strong class="mono">${formatarMoedaBRL(totais.totalMin)} a ${formatarMoedaBRL(totais.totalMax)}</strong>
          </div>
          <p class="resumo-observacao">
            Valores de referência com desconto progressivo por lote. Confirme disponibilidade e frete no WhatsApp.
          </p>
        `;
      }
    }
  }

  function exibirFeedback(mensagem, tipo = "erro") {
    if (!feedbackFormulario) return;
    feedbackFormulario.textContent = mensagem;
    feedbackFormulario.classList.remove("sucesso", "erro");
    feedbackFormulario.classList.add(tipo);
    feedbackFormulario.hidden = !mensagem;
  }

  function limparErroCampo(campo) {
    if (!campo) return;
    campo.removeAttribute("aria-invalid");
  }

  function validarFormulario() {
    const erros = [];
    let primeiroInvalido = null;

    const marcar = (campo, valido, mensagemErro) => {
      if (!campo) return;
      if (valido) {
        campo.removeAttribute("aria-invalid");
      } else {
        campo.setAttribute("aria-invalid", "true");
        erros.push(mensagemErro);
        if (!primeiroInvalido) primeiroInvalido = campo;
      }
    };

    const nomeVal = (campoNome?.value || "").trim();
    const zapVal = (campoWhatsapp?.value || "").trim();
    const cidadeVal = (campoCidade?.value || "").trim();
    const segmentoVal = (campoSegmento?.value || "").trim();
    const tipoVal = (campoTipoServico?.value || "").trim();

    marcar(campoNome, nomeVal.length >= 2, "Informe seu nome ou nome da loja.");
    marcar(
      campoWhatsapp,
      validarWhatsappBrasileiro(zapVal),
      "Informe um WhatsApp válido com DDD (10 ou 11 dígitos)."
    );
    marcar(campoCidade, cidadeVal.length >= 2, "Informe sua cidade ou bairro.");
    marcar(campoSegmento, segmentoVal.length > 0, "Selecione o segmento da loja.");
    marcar(campoTipoServico, tipoVal.length > 0, "Selecione o tipo de pedido.");

    if (erros.length > 0) {
      exibirFeedback(erros[0], "erro");
      if (primeiroInvalido && typeof primeiroInvalido.focus === "function") {
        primeiroInvalido.focus();
      }
      return null;
    }

    exibirFeedback("", "erro");

    return {
      nome: nomeVal,
      whatsapp: formatarMascaraWhatsapp(zapVal) || zapVal,
      cidade: cidadeVal,
      segmento: segmentoVal,
      tipoServico: tipoVal,
      observacoes: (campoObservacoes?.value || "").trim(),
    };
  }

  function abrirModalSucesso(textoWhatsapp, linkWhatsapp, envioPlanilha) {
    ultimoTextoResumo = textoWhatsapp;

    if (textoModalSucesso) {
      textoModalSucesso.textContent = textoWhatsapp;
    }

    if (linkWhatsappModal) {
      if (linkWhatsapp) {
        linkWhatsappModal.href = linkWhatsapp;
        linkWhatsappModal.removeAttribute("aria-disabled");
        linkWhatsappModal.removeAttribute("tabindex");
      } else {
        linkWhatsappModal.href = "#";
        linkWhatsappModal.setAttribute("aria-disabled", "true");
        linkWhatsappModal.setAttribute("tabindex", "-1");
      }
    }

    if (!linkWhatsapp) {
      exibirFeedback(
        "Número de WhatsApp da loja não configurado/inválido em config.js. Copie o resumo manualmente.",
        "erro"
      );
    } else if (envioPlanilha?.enviado) {
      exibirFeedback("Orçamento registrado! Agora é só abrir o WhatsApp.", "sucesso");
    } else {
      exibirFeedback("Resumo pronto! Clique no botão verde para enviar no WhatsApp.", "sucesso");
    }

    if (modalSucesso) {
      modalSucesso.hidden = false;
      if (btnFecharModal) btnFecharModal.focus();
    }
  }

  function fecharModalSucesso() {
    if (!modalSucesso) return;
    modalSucesso.hidden = true;
  }

  if (contLista) {
    contLista.addEventListener("click", (evento) => {
      const btnDelta = evento.target.closest("[data-inline-delta]");
      if (btnDelta) {
        const key = btnDelta.getAttribute("data-item-key");
        const delta = Number(btnDelta.getAttribute("data-inline-delta"));
        if (key && Number.isFinite(delta)) {
          estadoLista.alterarQuantidade(key, delta);
        }
        return;
      }

      const btnRemover = evento.target.closest("[data-inline-remover]");
      if (btnRemover) {
        const key = btnRemover.getAttribute("data-item-key");
        if (key) {
          estadoLista.removerItem(key);
          if (typeof aoNotificarToast === "function") {
            aoNotificarToast("Item removido do orçamento.");
          }
        }
        return;
      }

      if (evento.target.closest("[data-inline-limpar]")) {
        estadoLista.limparLista();
        if (typeof aoNotificarToast === "function") {
          aoNotificarToast("Lista de orçamento limpa.");
        }
      }
    });

    contLista.addEventListener("change", (evento) => {
      const inputQtd = evento.target.closest("[data-inline-qty]");
      if (!inputQtd) return;
      const key = inputQtd.getAttribute("data-item-key");
      const valor = Math.floor(Number(inputQtd.value));
      if (!key || !Number.isFinite(valor) || valor < 1) {
        renderizarListaInline();
        return;
      }
      estadoLista.definirQuantidade(key, valor);
    });
  }

  if (campoWhatsapp) {
    campoWhatsapp.addEventListener("input", () => {
      const mascarado = formatarMascaraWhatsapp(campoWhatsapp.value);
      if (campoWhatsapp.value !== mascarado) {
        campoWhatsapp.value = mascarado;
      }
      limparErroCampo(campoWhatsapp);
    });
  }

  [campoNome, campoCidade, campoSegmento, campoTipoServico].forEach((campo) => {
    if (!campo) return;
    campo.addEventListener("input", () => limparErroCampo(campo));
    campo.addEventListener("change", () => limparErroCampo(campo));
  });

  if (formulario) {
    formulario.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      if (enviando) return;

      const dadosCliente = validarFormulario();
      if (!dadosCliente) return;

      enviando = true;
      const textoOriginalBtn = btnEnviar ? btnEnviar.textContent : "";
      if (btnEnviar) {
        btnEnviar.disabled = true;
        btnEnviar.textContent = "Preparando orçamento...";
      }

      try {
        const cfg = obterConfiguracao();
        const itens = estadoLista.obterItens();
        const totais = estadoLista.obterTotais();

        const payload = montarPayloadPlanilha(dadosCliente, itens);
        const resultadoPlanilha = await enviarOrcamentoPlanilha(
          payload,
          cfg.googleSheetsWebAppUrl
        );

        const textoWhatsapp = gerarTextoWhatsapp(dadosCliente, itens, totais, cfg);
        const linkWhatsapp = gerarLinkWhatsapp(cfg.whatsappNumero, textoWhatsapp);

        estadoLista.registrarEnvio({
          ...payload,
          enviadoPlanilha: Boolean(resultadoPlanilha.enviado),
          linkWhatsapp,
        });

        abrirModalSucesso(textoWhatsapp, linkWhatsapp, resultadoPlanilha);
      } finally {
        enviando = false;
        if (btnEnviar) {
          btnEnviar.disabled = false;
          btnEnviar.textContent = textoOriginalBtn || "Enviar orçamento via WhatsApp";
        }
      }
    });
  }

  if (linkWhatsappModal) {
    linkWhatsappModal.addEventListener("click", (evento) => {
      if (linkWhatsappModal.getAttribute("aria-disabled") === "true") {
        evento.preventDefault();
        if (typeof aoNotificarToast === "function") {
          aoNotificarToast("WhatsApp da loja indisponível. Use o botão Copiar resumo.");
        }
      }
    });
  }

  if (btnCopiarResumo) {
    btnCopiarResumo.addEventListener("click", async () => {
      if (!ultimoTextoResumo) return;
      const ok = await copiarTextoSeguro(ultimoTextoResumo);
      if (typeof aoNotificarToast === "function") {
        aoNotificarToast(
          ok
            ? "Resumo do orçamento copiado!"
            : "Não foi possível copiar automaticamente."
        );
      }
    });
  }

  if (btnFecharModal) {
    btnFecharModal.addEventListener("click", fecharModalSucesso);
  }

  if (modalSucesso) {
    modalSucesso.addEventListener("click", (evento) => {
      if (evento.target === modalSucesso) {
        fecharModalSucesso();
      }
    });
  }

  if (typeof document !== "undefined") {
    document.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape" && modalSucesso && !modalSucesso.hidden) {
        fecharModalSucesso();
      }
    });
  }

  estadoLista.assinar(() => {
    renderizarListaInline();
  });
  renderizarListaInline();

  return { renderizarListaInline };
}
