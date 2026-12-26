// ============================================================================
// PAINEL DA CENTRAL DE FERRAMENTAS MOBILE
// ----------------------------------------------------------------------------
// Gerencia o seletor segmentado superior (`regua`, `calculadora`, `comparador`)
// e inicializa os 3 submódulos práticos para quem compra pelo celular.
// ============================================================================

import { inicializarReguaTamanhos } from "./reguaTamanhos.js";
import { inicializarCalculadoraParede } from "./calculadoraParede.js";
import { inicializarComparadorAcabamentos } from "./comparadorAcabamentos.js";

const CHAVES_FERRAMENTAS = ["regua", "calculadora", "comparador"];

/**
 * Inicializa o painel de ferramentas e suas 3 abas segmentadas.
 *
 * @param {object} [opcoes]
 * @param {(msg: string) => void} [opcoes.aoNotificarToast]
 * @param {() => void} [opcoes.aoIrParaOrcamento]
 * @returns {{ ativarFerramenta: (chave: string, opcoesPreselecao?: object) => void }}
 */
export function inicializarPainelFerramentas({
  aoNotificarToast,
  aoIrParaOrcamento,
} = {}) {
  const painel =
    typeof document !== "undefined" ? document.getElementById("painel-ferramentas") : null;
  const contRegua =
    typeof document !== "undefined" ? document.getElementById("ferramenta-regua") : null;
  const contCalc =
    typeof document !== "undefined"
      ? document.getElementById("ferramenta-calculadora")
      : null;
  const contComp =
    typeof document !== "undefined"
      ? document.getElementById("ferramenta-comparador")
      : null;

  const regua = inicializarReguaTamanhos({
    container: contRegua,
    aoNotificarToast,
  });

  inicializarCalculadoraParede({
    container: contCalc,
    aoNotificarToast,
    aoIrParaOrcamento,
  });

  inicializarComparadorAcabamentos({
    container: contComp,
    aoNotificarToast,
  });

  const mapaPaineis = {
    regua: contRegua,
    calculadora: contCalc,
    comparador: contComp,
  };

  function ativarFerramenta(chave, opcoesPreselecao) {
    const chaveValida = CHAVES_FERRAMENTAS.includes(chave) ? chave : "regua";

    if (painel) {
      painel.querySelectorAll("[data-ferramenta]").forEach((btn) => {
        const ehAlvo = btn.getAttribute("data-ferramenta") === chaveValida;
        btn.classList.toggle("ativo", ehAlvo);
        btn.setAttribute("aria-selected", String(ehAlvo));
      });
    }

    for (const nome of CHAVES_FERRAMENTAS) {
      const elementoPainel = mapaPaineis[nome];
      if (!elementoPainel) continue;
      const ativo = nome === chaveValida;
      elementoPainel.hidden = !ativo;
      elementoPainel.classList.toggle("ativa", ativo);
    }

    if (chaveValida === "regua" && opcoesPreselecao) {
      regua.definirPreselecao(opcoesPreselecao);
    }
  }

  if (painel) {
    painel.addEventListener("click", (evento) => {
      const btn = evento.target.closest("[data-ferramenta]");
      if (!btn) return;
      const chave = btn.getAttribute("data-ferramenta");
      if (chave) {
        ativarFerramenta(chave);
      }
    });
  }

  ativarFerramenta("regua");

  return { ativarFerramenta };
}
