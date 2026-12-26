// ============================================================================
// FERRAMENTA 1: RÉGUA VISUAL DE TAMANHOS (5cm a 30cm)
// ----------------------------------------------------------------------------
// Permite comparar na tela do celular a profundidade real dos ganchos
// (5, 10, 15, 20, 25 e 30 cm), quantas cartelas ~3 cm cabem na haste,
// exemplos de produtos indicados e preço unitário no lote de 100 unidades.
// ============================================================================

import {
  buscarProdutoPorId,
  buscarTamanhoDoProduto,
  obterAcabamentosDoTamanho,
} from "../dados/catalogo.js";
import { calcularPrecoUnitario, formatarMoedaBRL } from "../servicos/precos.js";
import { estadoLista } from "../servicos/estadoLista.js";
import { renderizarIlustracaoProduto } from "../componentes/ilustracaoProduto.js";

const MODELOS_REGUA = [
  {
    id: "gancho-painel-canaletado",
    rotulo: "Painel (L)",
    subrotulo: "Ø 4,76mm · 3–5 kg",
    carga: "3 a 5 kg por gancho",
  },
  {
    id: "gancho-regua",
    rotulo: "Régua (U)",
    subrotulo: "Ø 4,76mm · 3–5 kg",
    carga: "3 a 5 kg por gancho",
  },
  {
    id: "reforcado-6mm",
    rotulo: "Reforçado 6mm",
    subrotulo: "Ø 6,0mm · 8–12 kg",
    carga: "8 a 12 kg por gancho",
  },
];

const ACABAMENTOS_REGUA = ["Branco", "Zincado", "Cromado"];

const MEDIDAS_REGUA = [
  {
    cm: 5,
    label: "5cm",
    ideal: "Chaveiros, anéis, brincos, presilhas e cartelas mini",
    dica: "Frente bem próxima ao painel, ótimo para balcão e itens pequenos.",
  },
  {
    cm: 10,
    label: "10cm",
    ideal: "Cabos curtos, fones, lacres, meias e blisters leves",
    dica: "Medida compacta para corredores estreitos e boa rotação.",
  },
  {
    cm: 15,
    label: "15cm",
    ideal: "Capinhas de celular, películas, papelaria e cartelas padrão",
    dica: "Tamanho campeão de vendas: equilibra estoque e visibilidade.",
  },
  {
    cm: 20,
    label: "20cm",
    ideal: "Embalagens médias, cosméticos, kits e acessórios de informática",
    dica: "Acomoda mais unidades por gancho sem sobrar muito na frente.",
  },
  {
    cm: 25,
    label: "25cm",
    ideal: "Blisters largos, ferramentas embaladas e itens de pet shop",
    dica: "Indicado para reduzir reposição na prateleira ao longo do dia.",
  },
  {
    cm: 30,
    label: "30cm",
    ideal: "Estoque profundo, ferragens pesadas, peças e embalagens grandes",
    dica: "Em MDF sem friso, prefira painel com canaleta em alumínio.",
  },
];

function extrairCm(label) {
  const match = String(label || "").match(/(\d+)/);
  return match ? Number(match[1]) : 15;
}

/**
 * Gera a grade milimetrada/centimetrada de 0 a 30 cm em SVG para servir de escala
 * visual abaixo da ilustração do gancho selecionado.
 */
function renderizarEscalaCmSvg(cmAtivo) {
  const larguraTotal = 320;
  const margemEsq = 24;
  const margemDir = 16;
  const larguraUtil = larguraTotal - margemEsq - margemDir;
  const passoPorCm = larguraUtil / 30;

  let marcas = "";
  for (let cm = 0; cm <= 30; cm += 1) {
    const x = (margemEsq + cm * passoPorCm).toFixed(1);
    const ehMultiplo5 = cm % 5 === 0;
    const alturaTraco = ehMultiplo5 ? 14 : 7;
    const ativo = cm <= cmAtivo;
    const corTraco = ativo ? "var(--accent)" : "#A1A1AA";

    marcas += `<line x1="${x}" y1="8" x2="${x}" y2="${8 + alturaTraco}" stroke="${corTraco}" stroke-width="${ehMultiplo5 ? "1.6" : "1"}" />`;
    if (ehMultiplo5) {
      marcas += `<text x="${x}" y="34" text-anchor="middle" font-family="var(--font-mono)" font-size="10" font-weight="${cm === cmAtivo ? "700" : "500"}" fill="${cm === cmAtivo ? "var(--accent-text)" : "var(--ink-secondary)"}">${cm}</text>`;
    }
  }

  const larguraBarra = (cmAtivo * passoPorCm).toFixed(1);

  return `
    <svg class="regua-escala-svg" viewBox="0 0 ${larguraTotal} 42" role="img" aria-label="Escala graduada destacando ${cmAtivo} centímetros de 30 possíveis">
      <rect x="${margemEsq}" y="4" width="${larguraUtil}" height="4" rx="2" fill="var(--surface-muted)" />
      <rect x="${margemEsq}" y="4" width="${larguraBarra}" height="4" rx="2" fill="var(--accent)" />
      ${marcas}
      <text x="${larguraTotal - 4}" y="34" text-anchor="end" font-family="var(--font-mono)" font-size="9" fill="var(--ink-tertiary)">cm</text>
    </svg>
  `;
}

/**
 * Inicializa a Ferramenta 1: Régua Visual de Tamanhos (5cm a 30cm).
 *
 * @param {object} [opcoes]
 * @param {HTMLElement} [opcoes.container]
 * @param {(msg: string) => void} [opcoes.aoNotificarToast]
 * @returns {{ definirPreselecao: (preset?: { productId?: string, size?: string, finish?: string }) => void }}
 */
export function inicializarReguaTamanhos({ container, aoNotificarToast } = {}) {
  const raiz =
    container ||
    (typeof document !== "undefined" ? document.getElementById("ferramenta-regua") : null);

  const estado = {
    productId: "gancho-painel-canaletado",
    size: "15cm",
    finish: "Zincado",
  };

  /**
   * Garante que a medida e o acabamento selecionados sejam sempre válidos
   * para o modelo escolhido (ex.: `reforcado-6mm` não possui `5cm`).
   */
  function normalizarEstadoParaModelo() {
    const modeloExiste = MODELOS_REGUA.some((m) => m.id === estado.productId);
    if (!modeloExiste) {
      estado.productId = "gancho-painel-canaletado";
    }

    const produto = buscarProdutoPorId(estado.productId);
    if (!produto) return;

    const medidaExata = produto.sizes.find((s) => s.label === estado.size);
    if (medidaExata) {
      estado.size = medidaExata.label;
    } else if (estado.size === "5cm" && produto.sizes.some((s) => s.label === "10cm")) {
      estado.size = "10cm";
    } else {
      const tamanhoValido = buscarTamanhoDoProduto(produto, estado.size);
      estado.size = tamanhoValido ? tamanhoValido.label : produto.defaultSize || "15cm";
    }

    const acabamentosValidos = obterAcabamentosDoTamanho(produto, estado.size);
    if (!acabamentosValidos.includes(estado.finish)) {
      estado.finish = acabamentosValidos.includes("Zincado")
        ? "Zincado"
        : acabamentosValidos[0] || "Zincado";
    }
  }

  function renderizar() {
    if (!raiz) return;
    normalizarEstadoParaModelo();

    const produto = buscarProdutoPorId(estado.productId);
    const modeloInfo =
      MODELOS_REGUA.find((m) => m.id === estado.productId) || MODELOS_REGUA[0];
    const cmAtivo = extrairCm(estado.size);
    const medidaInfo =
      MEDIDAS_REGUA.find((m) => m.label === estado.size) || MEDIDAS_REGUA[2];

    const medidasDisponiveisSet = new Set((produto?.sizes || []).map((s) => s.label));
    const minCmPermitido = produto?.id === "reforcado-6mm" ? 10 : 5;
    const cartelas = Math.max(1, Math.floor(cmAtivo / 3));

    const calculoLote100 = calcularPrecoUnitario({
      produto,
      tamanho: estado.size,
      acabamento: estado.finish,
      quantidade: 100,
    });

    const svgProduto = renderizarIlustracaoProduto({
      mountType: produto?.mountType || "slatwall",
      sizeLabel: estado.size,
      finish: estado.finish,
      largura: 290,
      altura: 145,
      mostrarCota: true,
      classeExtra: "regua-ilustracao-svg",
    });

    raiz.innerHTML = `
      <div class="ferramenta-cartao">
        <div class="ferramenta-cabecalho">
          <div>
            <span class="selo selo-petroleo">PROPORÇÃO REAL EM CM</span>
            <h3 class="ferramenta-titulo">Régua Visual de Tamanhos (5cm a 30cm)</h3>
            <p class="ferramenta-subtitulo">
              Compare a profundidade da haste antes de comprar e veja quantas cartelas cabem em cada gancho.
            </p>
          </div>
          <span class="selo selo-neutro mono">${modeloInfo.carga}</span>
        </div>

        <div class="regua-controles-grid">
          <div class="campo-bloco">
            <span class="campo-rotulo">1. Tipo de encaixe</span>
            <div class="grupo-chips" role="group" aria-label="Tipo de encaixe na régua">
              ${MODELOS_REGUA.map(
                (mod) => `
                <button
                  type="button"
                  class="chip ${estado.productId === mod.id ? "ativo" : ""}"
                  data-regua-modelo="${mod.id}"
                  aria-pressed="${estado.productId === mod.id}"
                >
                  ${mod.rotulo}
                </button>
              `
              ).join("")}
            </div>
          </div>

          <div class="campo-bloco">
            <span class="campo-rotulo">2. Acabamento</span>
            <div class="grupo-chips" role="group" aria-label="Acabamento na régua">
              ${ACABAMENTOS_REGUA.map(
                (acab) => `
                <button
                  type="button"
                  class="chip chip-acabamento ${estado.finish === acab ? "ativo" : ""}"
                  data-regua-acabamento="${acab}"
                  aria-pressed="${estado.finish === acab}"
                >
                  <span class="bolinha-cor bolinha-${acab.toLowerCase()}" aria-hidden="true"></span>
                  ${acab}
                </button>
              `
              ).join("")}
            </div>
          </div>
        </div>

        <div class="campo-bloco">
          <div class="regua-topo-medida">
            <span class="campo-rotulo">3. Comprimento da haste</span>
            <strong class="regua-valor-ativo mono">${estado.size} · ${estado.finish}</strong>
          </div>

          <div class="regua-botoes-medida" role="group" aria-label="Medidas da régua em centímetros">
            ${MEDIDAS_REGUA.map((m) => {
              const disponivel = medidasDisponiveisSet.has(m.label);
              const ativo = estado.size === m.label;
              return `
                <button
                  type="button"
                  class="regua-btn-medida ${ativo ? "ativo" : ""}"
                  data-regua-medida="${m.label}"
                  aria-pressed="${ativo}"
                  ${disponivel ? "" : 'disabled aria-disabled="true" title="Reforçado 6mm inicia em 10cm"'}
                >
                  <span class="mono">${m.label}</span>
                </button>
              `;
            }).join("")}
          </div>

          <div class="regua-slider-linha">
            <label for="regua-slider-cm" class="apenas-leitor-tela">Ajustar profundidade em centímetros</label>
            <input
              id="regua-slider-cm"
              class="regua-slider"
              type="range"
              min="${minCmPermitido}"
              max="30"
              step="5"
              value="${cmAtivo}"
              aria-label="Profundidade do gancho em centímetros"
            />
            ${
              produto?.id === "reforcado-6mm"
                ? `<p class="nota-regra-grade">Modelo <strong>Reforçado 6mm</strong> fabricado a partir de <strong>10cm</strong> (5cm indisponível nessa bitola).</p>`
                : ""
            }
          </div>
        </div>

        <div class="regua-palco">
          <div class="regua-palco-ilustracao">
            ${svgProduto}
          </div>
          ${renderizarEscalaCmSvg(cmAtivo)}
        </div>

        <div class="regua-resultado-grid">
          <div class="regua-metrica">
            <span class="metrica-rotulo">Capacidade estimada</span>
            <strong class="metrica-valor">${cartelas} ${cartelas === 1 ? "cartela" : "cartelas"}</strong>
            <span class="metrica-detalhe">Base: embalagem média de ~3 cm</span>
          </div>

          <div class="regua-metrica">
            <span class="metrica-rotulo">Lote 100 un. (-30% OFF)</span>
            <strong class="metrica-valor mono">${formatarMoedaBRL(calculoLote100.unitMin)} a ${formatarMoedaBRL(calculoLote100.unitMax)}</strong>
            <span class="metrica-detalhe">Total 100 un.: ${formatarMoedaBRL(calculoLote100.subtotalMin)} a ${formatarMoedaBRL(calculoLote100.subtotalMax)}</span>
          </div>

          <div class="regua-metrica regua-metrica-larga">
            <span class="metrica-rotulo">Mercadoria ideal para ${estado.size}</span>
            <strong class="metrica-texto-ideal">${medidaInfo.ideal}</strong>
            <span class="metrica-detalhe">${medidaInfo.dica}</span>
          </div>
        </div>

        <div class="ferramenta-rodape-acao">
          <div class="ferramenta-resumo-acao">
            <strong>${produto?.name || "Gancho"}</strong>
            <span>${estado.size} · ${estado.finish} · 100 unidades</span>
          </div>
          <button type="button" class="btn btn-primario" data-regua-adicionar>
            Adicionar 100 un. à lista
          </button>
        </div>
      </div>
    `;
  }

  function vincularEventos() {
    if (!raiz) return;

    raiz.addEventListener("click", (evento) => {
      const btnModelo = evento.target.closest("[data-regua-modelo]");
      if (btnModelo) {
        estado.productId = btnModelo.getAttribute("data-regua-modelo") || estado.productId;
        renderizar();
        return;
      }

      const btnAcabamento = evento.target.closest("[data-regua-acabamento]");
      if (btnAcabamento) {
        estado.finish = btnAcabamento.getAttribute("data-regua-acabamento") || estado.finish;
        renderizar();
        return;
      }

      const btnMedida = evento.target.closest("[data-regua-medida]");
      if (btnMedida && !btnMedida.disabled) {
        estado.size = btnMedida.getAttribute("data-regua-medida") || estado.size;
        renderizar();
        return;
      }

      const btnAdicionar = evento.target.closest("[data-regua-adicionar]");
      if (btnAdicionar) {
        normalizarEstadoParaModelo();
        const produto = buscarProdutoPorId(estado.productId);
        if (!produto) return;

        estadoLista.adicionarItem({
          productId: produto.id,
          size: estado.size,
          finish: estado.finish,
          qty: 100,
        });

        if (typeof aoNotificarToast === "function") {
          aoNotificarToast(
            `100x ${produto.name} (${estado.size} · ${estado.finish}) adicionado!`
          );
        }
      }
    });

    raiz.addEventListener("input", (evento) => {
      const slider = evento.target.closest("#regua-slider-cm");
      if (!slider) return;
      const cm = Number(slider.value);
      if (!Number.isFinite(cm)) return;
      const minCm = estado.productId === "reforcado-6mm" ? 10 : 5;
      const cmSeguro = Math.min(30, Math.max(minCm, Math.round(cm / 5) * 5));
      estado.size = `${cmSeguro}cm`;
      renderizar();
    });
  }

  /**
   * Permite abrir a Régua já pré-configurada a partir de um atalho da vitrine.
   * @param {{ productId?: string, size?: string, finish?: string }} [preset]
   */
  function definirPreselecao(preset = {}) {
    if (preset && typeof preset === "object") {
      if (preset.productId && MODELOS_REGUA.some((m) => m.id === preset.productId)) {
        estado.productId = preset.productId;
      } else if (preset.encaixe === "regua") {
        estado.productId = "gancho-regua";
      } else if (preset.encaixe === "painel") {
        estado.productId = "gancho-painel-canaletado";
      }
      if (preset.size) {
        estado.size = preset.size;
      }
      if (preset.finish && ACABAMENTOS_REGUA.includes(preset.finish)) {
        estado.finish = preset.finish;
      }
    }
    renderizar();
  }

  vincularEventos();
  renderizar();

  return { definirPreselecao };
}
