// ============================================================================
// CONTROLE DE NAVEGAÇÃO ENTRE VISÕES DO APLICATIVO
// ----------------------------------------------------------------------------
// Gerencia as 3 visões principais (`catalogo`, `ferramentas`, `orcamento`),
// sincroniza `[data-visao]`, botões `[data-ir-visao]`, `aria-current="page"`,
// hash da URL e rolagem suave ao topo.
// ============================================================================

const VISOES_VALIDAS = new Set(["catalogo", "ferramentas", "orcamento"]);

/**
 * Inicializa a navegação estilo aplicativo entre as visões do `index.html`.
 *
 * @param {object} [opcoes]
 * @param {(visao: string, opcoes?: object) => void} [opcoes.aoMudarVisao]
 * @returns {{ irParaVisao: (visao: string, opcoes?: object) => void, obterVisaoAtual: () => string }}
 */
export function inicializarNavegacao({ aoMudarVisao } = {}) {
  let visaoAtual = "catalogo";

  function normalizarVisao(candidata) {
    const limpa = String(candidata || "")
      .replace(/^#/, "")
      .trim()
      .toLowerCase();
    return VISOES_VALIDAS.has(limpa) ? limpa : "catalogo";
  }

  function aplicarEstadoDom(visao) {
    document.querySelectorAll("[data-visao]").forEach((secao) => {
      const ativa = secao.dataset.visao === visao;
      secao.hidden = !ativa;
      secao.classList.toggle("ativa", ativa);
    });

    document.querySelectorAll("[data-ir-visao]").forEach((botao) => {
      const eNavegacaoPrincipal =
        Boolean(botao.closest("#nav-desktop")) || Boolean(botao.closest("#nav-inferior"));
      const corresponde = botao.dataset.irVisao === visao;

      if (eNavegacaoPrincipal) {
        botao.classList.toggle("ativa", corresponde);
        if (corresponde) {
          botao.setAttribute("aria-current", "page");
        } else {
          botao.removeAttribute("aria-current");
        }
      }
    });
  }

  function irParaVisao(novaVisao, opcoes = {}) {
    const visaoNormalizada = normalizarVisao(novaVisao);
    const { atualizarHash = true, scrollTopo = true } = opcoes;

    visaoAtual = visaoNormalizada;
    aplicarEstadoDom(visaoNormalizada);

    if (atualizarHash && typeof window !== "undefined") {
      const novoHash = `#${visaoNormalizada}`;
      if (window.location.hash !== novoHash) {
        try {
          window.history.replaceState(null, "", novoHash);
        } catch {
          window.location.hash = novoHash;
        }
      }
    }

    if (scrollTopo && typeof window !== "undefined" && typeof window.scrollTo === "function") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    if (typeof aoMudarVisao === "function") {
      aoMudarVisao(visaoNormalizada, opcoes);
    }
  }

  // Delegação de cliques para todos os botões/links `[data-ir-visao]`
  document.addEventListener("click", (evento) => {
    const alvo = evento.target.closest("[data-ir-visao]");
    if (!alvo) return;

    if (alvo.tagName === "A") {
      evento.preventDefault();
    }
    const destino = alvo.dataset.irVisao;
    if (destino) {
      irParaVisao(destino, { origem: "clique" });
    }
  });

  // Suporta navegação via hash do navegador (#catalogo, #ferramentas, #orcamento)
  window.addEventListener("hashchange", () => {
    const visaoHash = normalizarVisao(window.location.hash);
    if (visaoHash !== visaoAtual) {
      irParaVisao(visaoHash, { atualizarHash: false, scrollTopo: true, origem: "hash" });
    }
  });

  // Estado inicial respeitando hash se já existir na URL
  const inicial = window.location.hash ? normalizarVisao(window.location.hash) : "catalogo";
  irParaVisao(inicial, { atualizarHash: false, scrollTopo: false, origem: "inicializacao" });

  return {
    irParaVisao,
    obterVisaoAtual: () => visaoAtual,
  };
}
