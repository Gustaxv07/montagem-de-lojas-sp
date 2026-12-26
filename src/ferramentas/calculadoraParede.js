// ============================================================================
// FERRAMENTA 2: CALCULADORA RÁPIDA DE PAREDE / EXPOSITOR
// ----------------------------------------------------------------------------
// Calcula em poucos toques quantos ganchos são necessários para montar uma
// parede de Painel Canaletado ou barra de Régua, respeitando o passo de
// canaleta de 10 cm, a bitola do arame (Ø 4,76mm vs Ø 6,0mm) e o porte
// das embalagens expostas.
// ============================================================================

import {
  buscarProdutoPorId,
  buscarTamanhoDoProduto,
} from "../dados/catalogo.js";
import {
  calcularPrecoUnitario,
  formatarMoedaBRL,
  resumirDescontoProgressivo,
} from "../servicos/precos.js";
import { estadoLista } from "../servicos/estadoLista.js";

const MONTAGENS_CALC = [
  { id: "gancho-painel-canaletado", rotulo: "Painel Canaletado (L)" },
  { id: "gancho-regua", rotulo: "Gancho para Régua (U)" },
  { id: "reforcado-6mm", rotulo: "Reforçado 6mm" },
];

const ATALHOS_LARGURA = [
  { valor: 1.22, rotulo: "1 chapa · 1,22m" },
  { valor: 2.44, rotulo: "2 chapas · 2,44m" },
  { valor: 3.66, rotulo: "3 chapas · 3,66m" },
];

const ATALHOS_ALTURA = [
  { valor: 1.2, rotulo: "1,20m" },
  { valor: 1.8, rotulo: "1,80m" },
  { valor: 2.44, rotulo: "2,44m" },
];

const PORTES_PRODUTO = {
  pequeno: {
    chave: "pequeno",
    rotulo: "Pequeno",
    detalhe: "8×14cm (chaveiros, cabos)",
    larguraEmbalagemCm: 10,
    linhasCanaleta: 2, // 20 cm entre linhas (múltiplo de canaleta 10 cm)
    medidaPreferida: "10cm",
  },
  medio: {
    chave: "medio",
    rotulo: "Médio",
    detalhe: "10×18cm (capinhas, blisters)",
    larguraEmbalagemCm: 12,
    linhasCanaleta: 2, // 20 cm entre linhas
    medidaPreferida: "15cm",
  },
  grande: {
    chave: "grande",
    rotulo: "Grande",
    detalhe: "14×24cm (ferragens, kits)",
    larguraEmbalagemCm: 16,
    linhasCanaleta: 3, // 30 cm entre linhas (múltiplo de canaleta 10 cm)
    medidaPreferida: "20cm",
  },
};

const ACABAMENTOS_CALC = ["Branco", "Zincado", "Cromado"];
const LOTES_SUGERIDOS = [25, 50, 100, 150, 200, 300, 500];

/**
 * Garante um número finito dentro do intervalo [min, max].
 * Impede qualquer `NaN`, `Infinity` ou texto inválido nas contas.
 */
function clampNumero(valor, min, max, fallback) {
  const texto = typeof valor === "string" ? valor.replace(",", ".").trim() : valor;
  const num = Number(texto);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Number(num.toFixed(2))));
}

/**
 * Escolhe uma medida válida dentro de `produto.sizes`, garantindo que
 * modelos como `reforcado-6mm` nunca recebam medida abaixo de `10cm`.
 */
function obterMedidaValida(produto, preferencia) {
  if (!produto || !Array.isArray(produto.sizes) || produto.sizes.length === 0) {
    return "15cm";
  }
  const exato = produto.sizes.find((s) => s.label === preferencia);
  if (exato) return exato.label;
  const tam = buscarTamanhoDoProduto(produto, produto.defaultSize);
  return tam ? tam.label : produto.sizes[0].label;
}

/**
 * Sugere o lote atacado mais econômico igual ou superior ao total de pontos.
 */
function sugerirLoteAtacado(totalPontos) {
  const pontos = Math.max(1, Math.round(totalPontos));
  for (const lote of LOTES_SUGERIDOS) {
    if (pontos <= lote) return lote;
  }
  return Math.ceil(pontos / 50) * 50;
}

/**
 * Gera uma prévia vetorial compacta da distribuição de colunas × linhas na parede.
 */
function renderizarGradeSvg(colunas, linhas, larguraM, alturaM) {
  const maxColsVisuais = Math.min(colunas, 18);
  const maxLinhasVisuais = Math.min(linhas, 10);

  const svgW = 280;
  const svgH = 132;
  const padX = 20;
  const padY = 18;
  const quadroW = svgW - padX * 2;
  const quadroH = svgH - padY * 2 - 12;

  let canaletas = "";
  for (let l = 0; l < maxLinhasVisuais; l += 1) {
    const y = padY + ((l + 0.5) / maxLinhasVisuais) * quadroH;
    canaletas += `<line x1="${padX}" y1="${y.toFixed(1)}" x2="${padX + quadroW}" y2="${y.toFixed(1)}" stroke="#D6D3CD" stroke-width="1" />`;
  }

  let pontos = "";
  for (let l = 0; l < maxLinhasVisuais; l += 1) {
    const cy = padY + ((l + 0.5) / maxLinhasVisuais) * quadroH;
    for (let c = 0; c < maxColsVisuais; c += 1) {
      const cx = padX + ((c + 0.5) / maxColsVisuais) * quadroW;
      pontos += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.6" fill="var(--accent)" />`;
    }
  }

  const textoResumo = `${colunas} col. × ${linhas} lin. (${larguraM.toFixed(2).replace(".", ",")}m × ${alturaM.toFixed(2).replace(".", ",")}m)`;

  return `
    <svg class="calc-grade-svg" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="Prévia da parede com ${colunas} colunas e ${linhas} linhas de ganchos">
      <rect x="${padX}" y="${padY}" width="${quadroW}" height="${quadroH}" rx="6" fill="var(--surface)" stroke="var(--line)" stroke-width="1.5" />
      ${canaletas}
      ${pontos}
      <text x="${svgW / 2}" y="${svgH - 4}" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-secondary)">${textoResumo}</text>
    </svg>
  `;
}

/**
 * Inicializa a Ferramenta 2: Calculadora Rápida de Parede / Expositor.
 *
 * @param {object} [opcoes]
 * @param {HTMLElement} [opcoes.container]
 * @param {(msg: string) => void} [opcoes.aoNotificarToast]
 * @param {() => void} [opcoes.aoIrParaOrcamento]
 */
export function inicializarCalculadoraParede({
  container,
  aoNotificarToast,
  aoIrParaOrcamento,
} = {}) {
  const raiz =
    container ||
    (typeof document !== "undefined" ? document.getElementById("ferramenta-calculadora") : null);

  const estado = {
    productId: "gancho-painel-canaletado",
    larguraM: 2.44,
    alturaM: 1.8,
    porte: "medio",
    finish: "Zincado",
    incluirTravas: false,
    incluirPonteiras: false,
  };

  function calcularCenario() {
    const larguraSegura = clampNumero(estado.larguraM, 0.6, 6.1, 2.44);
    const alturaSegura = clampNumero(estado.alturaM, 0.6, 2.44, 1.8);
    const porteInfo = PORTES_PRODUTO[estado.porte] || PORTES_PRODUTO.medio;
    const produto = buscarProdutoPorId(estado.productId) || buscarProdutoPorId("gancho-painel-canaletado");

    const larguraCm = larguraSegura * 100;
    const alturaCm = alturaSegura * 100;
    const passoCanaletaCm = 10;
    const passoVerticalCm = porteInfo.linhasCanaleta * passoCanaletaCm;

    const colunas = Math.max(
      1,
      Math.floor((larguraCm - 8) / porteInfo.larguraEmbalagemCm)
    );
    const linhas = Math.max(1, Math.floor((alturaCm - 10) / passoVerticalCm));
    const totalPontos = colunas * linhas;
    const loteSugerido = sugerirLoteAtacado(totalPontos);
    const medidaRecomendada = obterMedidaValida(produto, porteInfo.medidaPreferida);

    const ehReforcado = produto.id === "reforcado-6mm";
    const tamanhoTrava = ehReforcado ? "Trava Ø 6mm (Reforçado)" : "Trava Ø 4,5–5mm";
    const tamanhoPonteira = ehReforcado ? "Ponteira PVC Ø 6mm" : "Ponteira PVC Ø 4–5mm";

    const precoGanchos = calcularPrecoUnitario({
      produto,
      tamanho: medidaRecomendada,
      acabamento: estado.finish,
      quantidade: loteSugerido,
    });

    let estimativaMin = precoGanchos.subtotalMin;
    let estimativaMax = precoGanchos.subtotalMax;

    const itensCalculados = [
      {
        productId: produto.id,
        nome: produto.name,
        size: medidaRecomendada,
        finish: estado.finish,
        qty: loteSugerido,
        subtotalMin: precoGanchos.subtotalMin,
        subtotalMax: precoGanchos.subtotalMax,
      },
    ];

    if (estado.incluirTravas) {
      const prodTrava = buscarProdutoPorId("stop-lock");
      const precoTrava = calcularPrecoUnitario({
        produto: prodTrava,
        tamanho: tamanhoTrava,
        acabamento: "Vermelho (Padrão)",
        quantidade: loteSugerido,
      });
      const precoChave = calcularPrecoUnitario({
        produto: prodTrava,
        tamanho: "Chave Magnética Neodímio",
        acabamento: "Preto",
        quantidade: 1,
      });

      estimativaMin += precoTrava.subtotalMin + precoChave.subtotalMin;
      estimativaMax += precoTrava.subtotalMax + precoChave.subtotalMax;

      itensCalculados.push(
        {
          productId: "stop-lock",
          nome: "Trava Stop Lock",
          size: tamanhoTrava,
          finish: "Vermelho (Padrão)",
          qty: loteSugerido,
          subtotalMin: precoTrava.subtotalMin,
          subtotalMax: precoTrava.subtotalMax,
        },
        {
          productId: "stop-lock",
          nome: "Chave Magnética Neodímio",
          size: "Chave Magnética Neodímio",
          finish: "Preto",
          qty: 1,
          subtotalMin: precoChave.subtotalMin,
          subtotalMax: precoChave.subtotalMax,
        }
      );
    }

    if (estado.incluirPonteiras) {
      const prodPonteira = buscarProdutoPorId("ponteira-pvc");
      const precoPonteira = calcularPrecoUnitario({
        produto: prodPonteira,
        tamanho: tamanhoPonteira,
        acabamento: "Preto",
        quantidade: loteSugerido,
      });

      estimativaMin += precoPonteira.subtotalMin;
      estimativaMax += precoPonteira.subtotalMax;

      itensCalculados.push({
        productId: "ponteira-pvc",
        nome: "Ponteira PVC",
        size: tamanhoPonteira,
        finish: "Preto",
        qty: loteSugerido,
        subtotalMin: precoPonteira.subtotalMin,
        subtotalMax: precoPonteira.subtotalMax,
      });
    }

    const resumoDesconto = resumirDescontoProgressivo(loteSugerido);

    return {
      larguraSegura,
      alturaSegura,
      porteInfo,
      produto,
      colunas,
      linhas,
      passoVerticalCm,
      totalPontos,
      loteSugerido,
      medidaRecomendada,
      ehReforcado,
      tamanhoTrava,
      tamanhoPonteira,
      estimativaMin: Number(estimativaMin.toFixed(2)),
      estimativaMax: Number(estimativaMax.toFixed(2)),
      descontoPercentual: resumoDesconto.percentual,
      itensCalculados,
    };
  }

  function atualizarResultadosDOM() {
    if (!raiz) return;
    const areaResultado = raiz.querySelector("#calc-area-resultado");
    if (!areaResultado) return;

    const r = calcularCenario();
    const bitolaTexto = r.ehReforcado ? "Ø 6,0mm (Reforçado)" : "Ø 4,76mm (Padrão)";

    areaResultado.innerHTML = `
      <div class="calc-resultado-painel">
        <div class="calc-grade-caixa">
          ${renderizarGradeSvg(r.colunas, r.linhas, r.larguraSegura, r.alturaSegura)}
          <div class="calc-grade-legenda">
            <span class="selo selo-petroleo mono">${r.colunas} col. × ${r.linhas} lin.</span>
            <span class="selo selo-neutro">Canaleta a cada ${r.passoVerticalCm} cm</span>
          </div>
        </div>

        <div class="calc-metricas-grid">
          <div class="calc-metrica">
            <span class="metrica-rotulo">Pontos úteis na parede</span>
            <strong class="metrica-valor mono">${r.totalPontos} ganchos</strong>
            <span class="metrica-detalhe">Medida sugerida: <strong>${r.medidaRecomendada}</strong> (${bitolaTexto})</span>
          </div>

          <div class="calc-metrica">
            <span class="metrica-rotulo">Lote atacado sugerido</span>
            <strong class="metrica-valor mono">${r.loteSugerido} un.</strong>
            <span class="metrica-detalhe">${r.descontoPercentual > 0 ? `${r.descontoPercentual}% OFF aplicado` : "Lote inicial"} · ${r.loteSugerido - r.totalPontos} un. de reserva</span>
          </div>

          <div class="calc-metrica calc-metrica-destaque">
            <span class="metrica-rotulo">Estimativa do kit completo</span>
            <strong class="metrica-valor mono">${formatarMoedaBRL(r.estimativaMin)} a ${formatarMoedaBRL(r.estimativaMax)}</strong>
            <span class="metrica-detalhe">${r.itensCalculados.map((item) => `${item.qty}× ${item.size}`).join(" + ")}</span>
          </div>
        </div>
      </div>

      <div class="ferramenta-rodape-acao">
        <div class="ferramenta-resumo-acao">
          <strong>Kit calculado (${r.itensCalculados.length} ${r.itensCalculados.length === 1 ? "item" : "itens"})</strong>
          <span>${r.loteSugerido}× ${r.produto.name} (${r.medidaRecomendada} · ${estado.finish})</span>
        </div>
        <div class="calc-acoes-finais">
          <button type="button" class="btn btn-primario" data-calc-aplicar>
            Aplicar kit calculado à lista
          </button>
        </div>
      </div>
    `;
  }

  function sincronizarEstadoControles() {
    if (!raiz) return;
    const inputLarg = raiz.querySelector("#calc-largura");
    const inputAlt = raiz.querySelector("#calc-altura");
    if (inputLarg && document.activeElement !== inputLarg) {
      inputLarg.value = String(estado.larguraM);
    }
    if (inputAlt && document.activeElement !== inputAlt) {
      inputAlt.value = String(estado.alturaM);
    }

    raiz.querySelectorAll("[data-calc-modelo]").forEach((btn) => {
      const ativo = btn.getAttribute("data-calc-modelo") === estado.productId;
      btn.classList.toggle("ativo", ativo);
      btn.setAttribute("aria-pressed", String(ativo));
    });

    raiz.querySelectorAll("[data-calc-largura]").forEach((btn) => {
      const ativo = Number(btn.getAttribute("data-calc-largura")) === estado.larguraM;
      btn.classList.toggle("ativo", ativo);
      btn.setAttribute("aria-pressed", String(ativo));
    });

    raiz.querySelectorAll("[data-calc-altura]").forEach((btn) => {
      const ativo = Number(btn.getAttribute("data-calc-altura")) === estado.alturaM;
      btn.classList.toggle("ativo", ativo);
      btn.setAttribute("aria-pressed", String(ativo));
    });

    raiz.querySelectorAll("[data-calc-porte]").forEach((btn) => {
      const ativo = btn.getAttribute("data-calc-porte") === estado.porte;
      btn.classList.toggle("ativo", ativo);
      btn.setAttribute("aria-pressed", String(ativo));
    });

    raiz.querySelectorAll("[data-calc-acabamento]").forEach((btn) => {
      const ativo = btn.getAttribute("data-calc-acabamento") === estado.finish;
      btn.classList.toggle("ativo", ativo);
      btn.setAttribute("aria-pressed", String(ativo));
    });

    const rotuloTrava = raiz.querySelector("[data-calc-rotulo-trava]");
    const rotuloPonteira = raiz.querySelector("[data-calc-rotulo-ponteira]");
    const ehReforcado = estado.productId === "reforcado-6mm";
    if (rotuloTrava) {
      rotuloTrava.textContent = ehReforcado
        ? "+ Travas Stop Lock Ø 6mm (Reforçado) + Chave"
        : "+ Travas Stop Lock Ø 4,5–5mm + Chave";
    }
    if (rotuloPonteira) {
      rotuloPonteira.textContent = ehReforcado
        ? "+ Ponteiras PVC Ø 6mm"
        : "+ Ponteiras PVC Ø 4–5mm";
    }
  }

  function renderizarEstrutura() {
    if (!raiz) return;
    const ehReforcado = estado.productId === "reforcado-6mm";

    raiz.innerHTML = `
      <div class="ferramenta-cartao">
        <div class="ferramenta-cabecalho">
          <div>
            <span class="selo selo-terracota">PASSO CANALETA 10 CM</span>
            <h3 class="ferramenta-titulo">Calculadora Rápida de Parede / Expositor</h3>
            <p class="ferramenta-subtitulo">
              Informe largura, altura útil e porte das embalagens para calcular o lote exato com opcionais na bitola certa.
            </p>
          </div>
        </div>

        <div class="calc-formulario-grid">
          <div class="campo-bloco calc-campo-largo">
            <span class="campo-rotulo">1. Tipo de montagem</span>
            <div class="grupo-chips" role="group" aria-label="Tipo de montagem na calculadora">
              ${MONTAGENS_CALC.map(
                (m) => `
                <button
                  type="button"
                  class="chip ${estado.productId === m.id ? "ativo" : ""}"
                  data-calc-modelo="${m.id}"
                  aria-pressed="${estado.productId === m.id}"
                >
                  ${m.rotulo}
                </button>
              `
              ).join("")}
            </div>
          </div>

          <div class="campo-bloco">
            <label for="calc-largura" class="campo-rotulo">2. Largura da parede (0,60m a 6,10m)</label>
            <div class="calc-input-linha">
              <input
                id="calc-largura"
                class="campo-input mono"
                type="number"
                min="0.60"
                max="6.10"
                step="0.01"
                value="${estado.larguraM}"
              />
              <span class="calc-unidade">metros</span>
            </div>
            <div class="grupo-chips grupo-chips-compacto">
              ${ATALHOS_LARGURA.map(
                (a) => `
                <button
                  type="button"
                  class="chip ${estado.larguraM === a.valor ? "ativo" : ""}"
                  data-calc-largura="${a.valor}"
                  aria-pressed="${estado.larguraM === a.valor}"
                >
                  ${a.rotulo}
                </button>
              `
              ).join("")}
            </div>
          </div>

          <div class="campo-bloco">
            <label for="calc-altura" class="campo-rotulo">3. Altura útil (0,60m a 2,44m)</label>
            <div class="calc-input-linha">
              <input
                id="calc-altura"
                class="campo-input mono"
                type="number"
                min="0.60"
                max="2.44"
                step="0.01"
                value="${estado.alturaM}"
              />
              <span class="calc-unidade">metros</span>
            </div>
            <div class="grupo-chips grupo-chips-compacto">
              ${ATALHOS_ALTURA.map(
                (a) => `
                <button
                  type="button"
                  class="chip ${estado.alturaM === a.valor ? "ativo" : ""}"
                  data-calc-altura="${a.valor}"
                  aria-pressed="${estado.alturaM === a.valor}"
                >
                  ${a.rotulo}
                </button>
              `
              ).join("")}
            </div>
          </div>

          <div class="campo-bloco">
            <span class="campo-rotulo">4. Porte do produto exposto</span>
            <div class="grupo-chips" role="group" aria-label="Porte do produto">
              ${Object.values(PORTES_PRODUTO)
                .map(
                  (p) => `
                <button
                  type="button"
                  class="chip ${estado.porte === p.chave ? "ativo" : ""}"
                  data-calc-porte="${p.chave}"
                  aria-pressed="${estado.porte === p.chave}"
                  title="${p.detalhe}"
                >
                  ${p.rotulo}
                </button>
              `
                )
                .join("")}
            </div>
          </div>

          <div class="campo-bloco">
            <span class="campo-rotulo">5. Acabamento</span>
            <div class="grupo-chips" role="group" aria-label="Acabamento na calculadora">
              ${ACABAMENTOS_CALC.map(
                (acab) => `
                <button
                  type="button"
                  class="chip chip-acabamento ${estado.finish === acab ? "ativo" : ""}"
                  data-calc-acabamento="${acab}"
                  aria-pressed="${estado.finish === acab}"
                >
                  <span class="bolinha-cor bolinha-${acab.toLowerCase()}" aria-hidden="true"></span>
                  ${acab}
                </button>
              `
              ).join("")}
            </div>
          </div>

          <div class="campo-bloco calc-campo-largo">
            <span class="campo-rotulo">6. Opcionais (pareamento automático de bitola)</span>
            <div class="calc-opcionais">
              <label class="calc-check">
                <input type="checkbox" id="calc-opt-travas" ${estado.incluirTravas ? "checked" : ""} />
                <span data-calc-rotulo-trava>
                  ${ehReforcado ? "+ Travas Stop Lock Ø 6mm (Reforçado) + Chave" : "+ Travas Stop Lock Ø 4,5–5mm + Chave"}
                </span>
              </label>
              <label class="calc-check">
                <input type="checkbox" id="calc-opt-ponteiras" ${estado.incluirPonteiras ? "checked" : ""} />
                <span data-calc-rotulo-ponteira>
                  ${ehReforcado ? "+ Ponteiras PVC Ø 6mm" : "+ Ponteiras PVC Ø 4–5mm"}
                </span>
              </label>
            </div>
          </div>
        </div>

        <div id="calc-area-resultado"></div>
      </div>
    `;

    atualizarResultadosDOM();
  }

  function vincularEventos() {
    if (!raiz) return;

    raiz.addEventListener("click", (evento) => {
      const btnModelo = evento.target.closest("[data-calc-modelo]");
      if (btnModelo) {
        estado.productId = btnModelo.getAttribute("data-calc-modelo") || estado.productId;
        sincronizarEstadoControles();
        atualizarResultadosDOM();
        return;
      }

      const btnLarg = evento.target.closest("[data-calc-largura]");
      if (btnLarg) {
        estado.larguraM = clampNumero(btnLarg.getAttribute("data-calc-largura"), 0.6, 6.1, 2.44);
        sincronizarEstadoControles();
        atualizarResultadosDOM();
        return;
      }

      const btnAlt = evento.target.closest("[data-calc-altura]");
      if (btnAlt) {
        estado.alturaM = clampNumero(btnAlt.getAttribute("data-calc-altura"), 0.6, 2.44, 1.8);
        sincronizarEstadoControles();
        atualizarResultadosDOM();
        return;
      }

      const btnPorte = evento.target.closest("[data-calc-porte]");
      if (btnPorte) {
        estado.porte = btnPorte.getAttribute("data-calc-porte") || "medio";
        sincronizarEstadoControles();
        atualizarResultadosDOM();
        return;
      }

      const btnAcab = evento.target.closest("[data-calc-acabamento]");
      if (btnAcab) {
        estado.finish = btnAcab.getAttribute("data-calc-acabamento") || "Zincado";
        sincronizarEstadoControles();
        atualizarResultadosDOM();
        return;
      }

      const btnAplicar = evento.target.closest("[data-calc-aplicar]");
      if (btnAplicar) {
        const resultado = calcularCenario();
        for (const item of resultado.itensCalculados) {
          estadoLista.adicionarItem({
            productId: item.productId,
            size: item.size,
            finish: item.finish,
            qty: item.qty,
            respeitarFixedPacks: item.productId === "stop-lock" && item.size.includes("Chave"),
          });
        }

        if (typeof aoNotificarToast === "function") {
          aoNotificarToast(
            `Kit de ${resultado.loteSugerido} ganchos (${resultado.medidaRecomendada}) aplicado à lista!`
          );
        }
        if (typeof aoIrParaOrcamento === "function") {
          // Mantemos o usuário na ferramenta ou oferecemos navegação conforme callback opcional
        }
      }
    });

    raiz.addEventListener("input", (evento) => {
      if (evento.target.id === "calc-largura") {
        estado.larguraM = clampNumero(evento.target.value, 0.6, 6.1, estado.larguraM);
        atualizarResultadosDOM();
      } else if (evento.target.id === "calc-altura") {
        estado.alturaM = clampNumero(evento.target.value, 0.6, 2.44, estado.alturaM);
        atualizarResultadosDOM();
      }
    });

    raiz.addEventListener("change", (evento) => {
      if (evento.target.id === "calc-largura") {
        estado.larguraM = clampNumero(evento.target.value, 0.6, 6.1, 2.44);
        evento.target.value = String(estado.larguraM);
        sincronizarEstadoControles();
        atualizarResultadosDOM();
      } else if (evento.target.id === "calc-altura") {
        estado.alturaM = clampNumero(evento.target.value, 0.6, 2.44, 1.8);
        evento.target.value = String(estado.alturaM);
        sincronizarEstadoControles();
        atualizarResultadosDOM();
      } else if (evento.target.id === "calc-opt-travas") {
        estado.incluirTravas = Boolean(evento.target.checked);
        atualizarResultadosDOM();
      } else if (evento.target.id === "calc-opt-ponteiras") {
        estado.incluirPonteiras = Boolean(evento.target.checked);
        atualizarResultadosDOM();
      }
    });
  }

  vincularEventos();
  renderizarEstrutura();
}
