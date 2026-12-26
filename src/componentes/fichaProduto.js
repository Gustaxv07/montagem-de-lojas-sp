// ============================================================================
// FICHA DETALHADA DO PRODUTO (BOTTOM SHEET MOBILE / MODAL DESKTOP)
// ----------------------------------------------------------------------------
// Permite configurar medida, acabamento, lote com desconto progressivo ou
// quantidade exata com visualização ampliada em SVG atualizada ao vivo.
// ============================================================================

import {
  buscarProdutoPorId,
  buscarTamanhoDoProduto,
  obterAcabamentosDoTamanho,
  obterLotesDoTamanho,
} from "../dados/catalogo.js";
import {
  ajustarLoteParaProduto,
  calcularPrecoUnitario,
  formatarMoedaBRL,
  resumirDescontoProgressivo,
} from "../servicos/precos.js";
import { adicionarItem } from "../servicos/estadoLista.js";
import { renderizarIlustracaoProduto } from "./ilustracaoProduto.js";

function escaparHtml(texto) {
  return String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatarFaixa(min, max) {
  if (Math.abs(max - min) < 0.01) {
    return formatarMoedaBRL(min);
  }
  return `${formatarMoedaBRL(min)} a ${formatarMoedaBRL(max)}`;
}

/**
 * Inicializa a ficha deslizante/modal de configuração detalhada de produto.
 *
 * @param {object} [opcoes]
 * @param {(mensagem: string) => void} [opcoes.aoNotificarToast]
 * @returns {{ abrirFicha: (productId: string, preselecao?: object) => void, fecharFicha: () => void }}
 */
export function inicializarFichaProduto({ aoNotificarToast } = {}) {
  const container = document.getElementById("ficha-produto");
  let produtoAtual = null;
  let sizeAtual = "";
  let finishAtual = "";
  let qtyAtual = 100;
  let elementoFocoAnterior = null;

  function renderizarConteudo() {
    if (!container || !produtoAtual) return;

    const tamanhoObj = buscarTamanhoDoProduto(produtoAtual, sizeAtual);
    sizeAtual = tamanhoObj ? tamanhoObj.label : produtoAtual.sizes[0]?.label || "";

    const acabamentosValidos = obterAcabamentosDoTamanho(produtoAtual, sizeAtual);
    if (!acabamentosValidos.includes(finishAtual)) {
      finishAtual = acabamentosValidos[0] || produtoAtual.finishes?.[0] || "Zincado";
    }

    const lotesValidos = obterLotesDoTamanho(produtoAtual, sizeAtual);
    const temLoteFixo = Boolean(
      tamanhoObj && Array.isArray(tamanhoObj.fixedPacks) && tamanhoObj.fixedPacks.length > 0
    );

    if (temLoteFixo) {
      qtyAtual = ajustarLoteParaProduto(produtoAtual, sizeAtual, qtyAtual).quantidade;
    } else {
      qtyAtual = Math.max(1, Math.floor(Number(qtyAtual) || 1));
    }

    const calc = calcularPrecoUnitario({
      produto: produtoAtual,
      tamanho: sizeAtual,
      acabamento: finishAtual,
      quantidade: qtyAtual,
      respeitarFixedPacks: temLoteFixo,
    });
    const resumoDesconto = resumirDescontoProgressivo(calc.quantidadeEfetiva);

    const svgAmpliado = renderizarIlustracaoProduto({
      mountType: produtoAtual.mountType,
      sizeLabel: sizeAtual,
      finish: finishAtual,
      largura: 280,
      altura: 150,
      mostrarCota: true,
      classeExtra: "ficha-svg-ampliado",
    });

    const tamanhosHtml = produtoAtual.sizes
      .map((tam) => {
        const ativo = tam.label === sizeAtual;
        return `
          <button
            type="button"
            class="chip ${ativo ? "ativo" : ""}"
            data-ficha-tamanho="${escaparHtml(tam.label)}"
            aria-pressed="${ativo ? "true" : "false"}"
          >
            ${escaparHtml(tam.label)}
          </button>
        `;
      })
      .join("");

    const acabamentosHtml = acabamentosValidos
      .map((acab) => {
        const ativo = acab === finishAtual;
        return `
          <button
            type="button"
            class="chip ${ativo ? "ativo" : ""}"
            data-ficha-acabamento="${escaparHtml(acab)}"
            aria-pressed="${ativo ? "true" : "false"}"
          >
            ${escaparHtml(acab)}
          </button>
        `;
      })
      .join("");

    const lotesHtml = lotesValidos
      .map((lote) => {
        const ativo = lote === calc.quantidadeEfetiva;
        const desc = resumirDescontoProgressivo(lote);
        return `
          <button
            type="button"
            class="chip chip-lote-ficha ${ativo ? "ativo" : ""}"
            data-ficha-lote="${lote}"
            aria-pressed="${ativo ? "true" : "false"}"
          >
            <span class="mono">${lote} un.</span>
            ${desc.percentual > 0 ? `<small>(-${desc.percentual}%)</small>` : ""}
          </button>
        `;
      })
      .join("");

    container.innerHTML = `
      <div class="ficha-painel" role="document">
        <div class="ficha-alca" aria-hidden="true"></div>
        <div class="ficha-cabecalho">
          <div>
            <span class="selo selo-petroleo">${escaparHtml(produtoAtual.badge)}</span>
            <h2 id="ficha-titulo" class="ficha-titulo">${escaparHtml(produtoAtual.name)}</h2>
          </div>
          <button type="button" id="btn-fechar-ficha" class="btn-fechar-icone" aria-label="Fechar ficha do produto">
            &times;
          </button>
        </div>

        <div class="ficha-corpo">
          <div class="ficha-palco">
            ${svgAmpliado}
            <p class="ficha-descricao">${escaparHtml(produtoAtual.use)}</p>
          </div>

          <div class="ficha-controles">
            <div class="ficha-bloco">
              <span class="ficha-rotulo">1. Medida / Modelo</span>
              <div class="ficha-opcoes">${tamanhosHtml}</div>
            </div>

            <div class="ficha-bloco">
              <span class="ficha-rotulo">2. Acabamento</span>
              <div class="ficha-opcoes">${acabamentosHtml}</div>
            </div>

            <div class="ficha-bloco">
              <span class="ficha-rotulo">3. Lote com desconto progressivo</span>
              <div class="ficha-opcoes">${lotesHtml}</div>
            </div>

            <div class="ficha-bloco ficha-qtd-linha">
              <label for="ficha-quantidade" class="ficha-rotulo">Quantidade exata (peças)</label>
              <div class="ficha-stepper">
                <button type="button" class="btn-stepper" data-ficha-delta="-10" aria-label="Diminuir 10 unidades">-10</button>
                <input
                  type="number"
                  id="ficha-quantidade"
                  class="ficha-input-qtd mono"
                  min="1"
                  step="1"
                  value="${calc.quantidadeEfetiva}"
                  ${temLoteFixo ? "readonly" : ""}
                />
                <button type="button" class="btn-stepper" data-ficha-delta="10" aria-label="Aumentar 10 unidades">+10</button>
              </div>
              ${
                temLoteFixo
                  ? `<p class="ficha-aviso-lote">Este item é vendido nos pacotes padrão acima (${lotesValidos.join(", ")} un.).</p>`
                  : `<p class="ficha-aviso-lote">${escaparHtml(resumoDesconto.textoCompleto)}</p>`
              }
            </div>

            <div class="ficha-resumo-preco">
              <div>
                <span class="ficha-resumo-rotulo">Valor unitário estimado</span>
                <strong class="ficha-unit-valor mono">${formatarFaixa(calc.unitMin, calc.unitMax)}</strong>
              </div>
              <div class="ficha-resumo-total">
                <span class="ficha-resumo-rotulo">Total (${calc.quantidadeEfetiva} pçs)</span>
                <strong class="ficha-total-valor mono">${formatarFaixa(calc.subtotalMin, calc.subtotalMax)}</strong>
              </div>
            </div>
          </div>
        </div>

        <div class="ficha-rodape">
          <button type="button" id="btn-ficha-adicionar" class="btn btn-primario btn-ficha-adicionar">
            Adicionar ao orçamento (${calc.quantidadeEfetiva} un.)
          </button>
        </div>
      </div>
    `;
  }

  function fecharFicha() {
    if (!container || container.hidden) return;
    container.hidden = true;
    container.innerHTML = "";
    produtoAtual = null;
    if (elementoFocoAnterior && typeof elementoFocoAnterior.focus === "function") {
      elementoFocoAnterior.focus();
      elementoFocoAnterior = null;
    }
  }

  function abrirFicha(productId, preselecao = {}) {
    if (!container) return;
    const produto = buscarProdutoPorId(productId);
    if (!produto) return;

    elementoFocoAnterior = document.activeElement;
    produtoAtual = produto;

    const tamanhoObj = buscarTamanhoDoProduto(produto, preselecao.size || produto.defaultSize);
    sizeAtual = tamanhoObj ? tamanhoObj.label : produto.sizes[0]?.label || "";

    const acabamentosValidos = obterAcabamentosDoTamanho(produto, sizeAtual);
    finishAtual = acabamentosValidos.includes(preselecao.finish)
      ? preselecao.finish
      : acabamentosValidos[0] || produto.finishes?.[0] || "Zincado";

    const qtdPadrao = preselecao.qty || produto.defaultPack || 100;
    qtyAtual = Math.max(1, Math.floor(Number(qtdPadrao) || 1));

    renderizarConteudo();
    container.hidden = false;

    const btnFechar = container.querySelector("#btn-fechar-ficha");
    if (btnFechar) btnFechar.focus();
  }

  if (container) {
    container.addEventListener("click", (evento) => {
      // Clicar fora do painel fecha o modal/bottom-sheet
      if (evento.target === container) {
        fecharFicha();
        return;
      }

      if (evento.target.closest("#btn-fechar-ficha")) {
        fecharFicha();
        return;
      }

      const btnTam = evento.target.closest("[data-ficha-tamanho]");
      if (btnTam) {
        sizeAtual = btnTam.dataset.fichaTamanho || sizeAtual;
        renderizarConteudo();
        return;
      }

      const btnAcab = evento.target.closest("[data-ficha-acabamento]");
      if (btnAcab) {
        finishAtual = btnAcab.dataset.fichaAcabamento || finishAtual;
        renderizarConteudo();
        return;
      }

      const btnLote = evento.target.closest("[data-ficha-lote]");
      if (btnLote) {
        const lote = Number(btnLote.dataset.fichaLote);
        if (Number.isFinite(lote) && lote >= 1) {
          qtyAtual = lote;
          renderizarConteudo();
        }
        return;
      }

      const btnDelta = evento.target.closest("[data-ficha-delta]");
      if (btnDelta && produtoAtual) {
        const tamanhoObj = buscarTamanhoDoProduto(produtoAtual, sizeAtual);
        const lotes = obterLotesDoTamanho(produtoAtual, sizeAtual);
        const temLoteFixo = Boolean(
          tamanhoObj && Array.isArray(tamanhoObj.fixedPacks) && tamanhoObj.fixedPacks.length > 0
        );
        const delta = Number(btnDelta.dataset.fichaDelta) || 0;

        if (temLoteFixo && lotes.length > 0) {
          const idxAtual = lotes.indexOf(qtyAtual);
          const proxIdx = delta > 0 ? Math.min(lotes.length - 1, idxAtual + 1) : Math.max(0, idxAtual - 1);
          qtyAtual = lotes[proxIdx >= 0 ? proxIdx : 0];
        } else {
          qtyAtual = Math.max(1, qtyAtual + delta);
        }
        renderizarConteudo();
        return;
      }

      if (evento.target.closest("#btn-ficha-adicionar") && produtoAtual) {
        const tamanhoObj = buscarTamanhoDoProduto(produtoAtual, sizeAtual);
        const temLoteFixo = Boolean(
          tamanhoObj && Array.isArray(tamanhoObj.fixedPacks) && tamanhoObj.fixedPacks.length > 0
        );
        const calc = calcularPrecoUnitario({
          produto: produtoAtual,
          tamanho: sizeAtual,
          acabamento: finishAtual,
          quantidade: qtyAtual,
          respeitarFixedPacks: temLoteFixo,
        });

        adicionarItem({
          productId: produtoAtual.id,
          size: sizeAtual,
          finish: finishAtual,
          qty: calc.quantidadeEfetiva,
          respeitarFixedPacks: temLoteFixo,
        });

        const msg = `${calc.quantidadeEfetiva}x ${produtoAtual.name} (${sizeAtual} · ${finishAtual}) adicionado ao orçamento.`;
        fecharFicha();
        if (typeof aoNotificarToast === "function") {
          aoNotificarToast(msg);
        }
      }
    });

    container.addEventListener("change", (evento) => {
      const input = evento.target.closest("#ficha-quantidade");
      if (!input) return;
      const num = Math.floor(Number(input.value));
      qtyAtual = Number.isFinite(num) && num >= 1 ? num : 1;
      renderizarConteudo();
    });
  }

  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && container && !container.hidden) {
      fecharFicha();
    }
  });

  return {
    abrirFicha,
    fecharFicha,
  };
}
