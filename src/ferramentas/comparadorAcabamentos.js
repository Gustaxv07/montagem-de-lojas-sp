// ============================================================================
// FERRAMENTA 3: COMPARADOR DE ACABAMENTOS, CARGAS & KITS PRONTOS
// ----------------------------------------------------------------------------
// Ajuda o lojista a comparar:
// - Acabamentos (Branco, Zincado e Cromado): diferença de custo e resistência
//   à umidade/litoral (ex.: Santos e região).
// - Encaixes e cargas (Painel L, Régua U, Reforçado 6mm e Barra 40cm).
// - 3 kits prontos por segmento com adição completa em 1 toque.
// ============================================================================

import { CATALOGO_ANDREXPO, buscarProdutoPorId } from "../dados/catalogo.js";
import { calcularPrecoUnitario, formatarMoedaBRL } from "../servicos/precos.js";
import { estadoLista } from "../servicos/estadoLista.js";
import { renderizarIlustracaoProduto } from "../componentes/ilustracaoProduto.js";

const ACABAMENTOS_ORDEM = ["Branco", "Zincado", "Cromado"];
const ENCAIXES_ORDEM = ["painel", "regua", "reforcado", "barra"];

const MAPA_MOUNT_ENCAIXE = {
  painel: { mountType: "slatwall", sizeLabel: "15cm", finish: "Zincado" },
  regua: { mountType: "regua", sizeLabel: "15cm", finish: "Branco" },
  reforcado: { mountType: "slatwall-reforcado", sizeLabel: "20cm", finish: "Zincado" },
  barra: {
    mountType: "barra-pinos",
    sizeLabel: "40cm · 12 pinos pretos",
    finish: "Branco c/ Pinos Pretos",
  },
};

/**
 * Calcula a faixa estimada total (min e max) de um kit pronto.
 */
function calcularEstimativaCombo(combo) {
  let totalMin = 0;
  let totalMax = 0;
  let totalPecas = 0;

  for (const item of combo.items || []) {
    const prod = buscarProdutoPorId(item.productId);
    const calc = calcularPrecoUnitario({
      produto: prod,
      tamanho: item.size,
      acabamento: item.finish,
      quantidade: item.qty,
      respeitarFixedPacks: false,
    });
    totalMin += calc.subtotalMin;
    totalMax += calc.subtotalMax;
    totalPecas += Number(item.qty) || 0;
  }

  return {
    totalMin: Number(totalMin.toFixed(2)),
    totalMax: Number(totalMax.toFixed(2)),
    totalPecas,
  };
}

/**
 * Inicializa a Ferramenta 3: Comparador de Acabamentos, Cargas & Kits Prontos.
 *
 * @param {object} [opcoes]
 * @param {HTMLElement} [opcoes.container]
 * @param {(msg: string) => void} [opcoes.aoNotificarToast]
 */
export function inicializarComparadorAcabamentos({ container, aoNotificarToast } = {}) {
  const raiz =
    container ||
    (typeof document !== "undefined"
      ? document.getElementById("ferramenta-comparador")
      : null);

  const estado = {
    acabamentoAtivo: "Zincado",
    encaixeAtivo: "painel",
  };

  function renderizar() {
    if (!raiz) return;

    const infoAcab =
      CATALOGO_ANDREXPO.acabamentosInfo[estado.acabamentoAtivo] ||
      CATALOGO_ANDREXPO.acabamentosInfo.Zincado;

    const infoEncaixe =
      CATALOGO_ANDREXPO.encaixes[estado.encaixeAtivo] ||
      CATALOGO_ANDREXPO.encaixes.painel;

    const svgAcabamento = renderizarIlustracaoProduto({
      mountType: "slatwall",
      sizeLabel: "15cm",
      finish: infoAcab.nome,
      largura: 220,
      altura: 120,
      mostrarCota: true,
    });

    const specSvgEncaixe = MAPA_MOUNT_ENCAIXE[infoEncaixe.key] || MAPA_MOUNT_ENCAIXE.painel;
    const svgEncaixe = renderizarIlustracaoProduto({
      mountType: specSvgEncaixe.mountType,
      sizeLabel: specSvgEncaixe.sizeLabel,
      finish: specSvgEncaixe.finish,
      largura: 220,
      altura: 120,
      mostrarCota: true,
    });

    raiz.innerHTML = `
      <div class="comparador-pilha">
        <!-- Bloco A: Comparador de Acabamentos -->
        <section class="ferramenta-cartao" aria-label="Comparador de acabamentos">
          <div class="ferramenta-cabecalho">
            <div>
              <span class="selo selo-petroleo">BRANCO · ZINCADO · CROMADO</span>
              <h3 class="ferramenta-titulo">Comparador de Acabamentos</h3>
              <p class="ferramenta-subtitulo">
                Compare custo relativo, proteção contra umidade/litoral e melhor aplicação para sua loja.
              </p>
            </div>
            <span class="selo selo-terracota mono">${infoAcab.diferencaCusto}</span>
          </div>

          <div class="grupo-chips" role="tablist" aria-label="Selecionar acabamento para comparar">
            ${ACABAMENTOS_ORDEM.map((nome) => {
              const item = CATALOGO_ANDREXPO.acabamentosInfo[nome];
              const ativo = estado.acabamentoAtivo === nome;
              return `
                <button
                  type="button"
                  role="tab"
                  class="chip chip-acabamento ${ativo ? "ativo" : ""}"
                  data-comp-acabamento="${nome}"
                  aria-selected="${ativo}"
                >
                  <span class="bolinha-cor bolinha-${nome.toLowerCase()}" aria-hidden="true"></span>
                  ${nome} (${item?.diferencaCusto || ""})
                </button>
              `;
            }).join("")}
          </div>

          <div class="comparador-painel-duplo">
            <div class="comparador-palco">
              ${svgAcabamento}
              <span class="comparador-legenda-palco">${infoAcab.destaque}</span>
            </div>

            <dl class="comparador-ficha">
              <div class="comparador-linha">
                <dt>Visual e processo</dt>
                <dd>${infoAcab.resumo}</dd>
              </div>
              <div class="comparador-linha">
                <dt>Umidade e maresia</dt>
                <dd>${infoAcab.protecaoUmidade}</dd>
              </div>
              <div class="comparador-linha">
                <dt>Melhor indicação</dt>
                <dd>${infoAcab.indicacao}</dd>
              </div>
            </dl>
          </div>
        </section>

        <!-- Bloco B: Encaixes e Tabela de Cargas -->
        <section class="ferramenta-cartao" aria-label="Comparativo técnico de encaixes e cargas">
          <div class="ferramenta-cabecalho">
            <div>
              <span class="selo selo-neutro mono">${infoEncaixe.diameter}</span>
              <h3 class="ferramenta-titulo">Encaixes &amp; Tabela de Cargas</h3>
            </div>
            <span class="selo selo-petroleo">${infoEncaixe.cargaResumo}</span>
          </div>

          <div class="grupo-chips" role="tablist" aria-label="Selecionar tipo de encaixe">
            ${ENCAIXES_ORDEM.map((chave) => {
              const enc = CATALOGO_ANDREXPO.encaixes[chave];
              const ativo = estado.encaixeAtivo === chave;
              return `
                <button
                  type="button"
                  role="tab"
                  class="chip ${ativo ? "ativo" : ""}"
                  data-comp-encaixe="${chave}"
                  aria-selected="${ativo}"
                >
                  ${enc.shortLabel}
                </button>
              `;
            }).join("")}
          </div>

          <div class="comparador-painel-duplo">
            <div class="comparador-palco">
              ${svgEncaixe}
              <span class="comparador-legenda-palco">${infoEncaixe.title}</span>
            </div>

            <div class="comparador-tabela-wrap">
              <p class="comparador-desc">${infoEncaixe.desc}</p>
              <table class="tabela-cargas">
                <thead>
                  <tr>
                    <th>Medida</th>
                    <th>Carga</th>
                    <th>Uso indicado</th>
                  </tr>
                </thead>
                <tbody>
                  ${infoEncaixe.rows
                    .map(
                      (row) => `
                    <tr>
                      <td class="mono">${row.len}</td>
                      <td><strong>${row.load}</strong></td>
                      <td>${row.use}</td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
              <p class="comparador-dica">${infoEncaixe.tip}</p>
            </div>
          </div>
        </section>

        <!-- Bloco C: Kits Prontos por Segmento -->
        <section class="ferramenta-cartao" aria-label="Kits prontos por segmento">
          <div class="ferramenta-cabecalho">
            <div>
              <span class="selo selo-terracota">MONTAGEM EM 1 TOQUE</span>
              <h3 class="ferramenta-titulo">Kits Prontos por Segmento</h3>
              <p class="ferramenta-subtitulo">
                Combinações testadas em lojas de celular, variedades e ferragens para montar seu pedido rápido.
              </p>
            </div>
          </div>

          <div class="combos-grade">
            ${CATALOGO_ANDREXPO.combos
              .map((combo) => {
                const est = calcularEstimativaCombo(combo);
                return `
                <article class="combo-card" data-combo-id="${combo.id}">
                  <div class="combo-topo">
                    <span class="selo selo-petroleo">${combo.tag}</span>
                    <span class="mono combo-pecas">${est.totalPecas} un.</span>
                  </div>
                  <h4 class="combo-titulo">${combo.title}</h4>
                  <ul class="combo-lista">
                    ${combo.bullets.map((b) => `<li>${b}</li>`).join("")}
                  </ul>
                  <div class="combo-rodape">
                    <div class="combo-preco">
                      <span>Estimativa do kit</span>
                      <strong class="mono">${formatarMoedaBRL(est.totalMin)} a ${formatarMoedaBRL(est.totalMax)}</strong>
                    </div>
                    <button
                      type="button"
                      class="btn btn-primario btn-pequeno"
                      data-adicionar-combo="${combo.id}"
                    >
                      + Adicionar kit à lista
                    </button>
                  </div>
                </article>
              `;
              })
              .join("")}
          </div>
        </section>
      </div>
    `;
  }

  function vincularEventos() {
    if (!raiz) return;

    raiz.addEventListener("click", (evento) => {
      const btnAcab = evento.target.closest("[data-comp-acabamento]");
      if (btnAcab) {
        estado.acabamentoAtivo =
          btnAcab.getAttribute("data-comp-acabamento") || estado.acabamentoAtivo;
        renderizar();
        return;
      }

      const btnEnc = evento.target.closest("[data-comp-encaixe]");
      if (btnEnc) {
        estado.encaixeAtivo =
          btnEnc.getAttribute("data-comp-encaixe") || estado.encaixeAtivo;
        renderizar();
        return;
      }

      const btnCombo = evento.target.closest("[data-adicionar-combo]");
      if (btnCombo) {
        const comboId = btnCombo.getAttribute("data-adicionar-combo");
        const combo = CATALOGO_ANDREXPO.combos.find((c) => c.id === comboId);
        if (!combo) return;

        for (const item of combo.items) {
          estadoLista.adicionarItem({
            productId: item.productId,
            size: item.size,
            finish: item.finish,
            qty: item.qty,
            respeitarFixedPacks: false,
          });
        }

        if (typeof aoNotificarToast === "function") {
          aoNotificarToast(`${combo.title} adicionado à sua lista!`);
        }
      }
    });
  }

  vincularEventos();
  renderizar();
}
