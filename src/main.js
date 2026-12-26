// ============================================================================
// PONTO DE ENTRADA PRINCIPAL DA APLICAÇÃO ANDREXPO (ESM)
// ----------------------------------------------------------------------------
// Orquestra a inicialização dos serviços de configuração/tema, navegação estilo
// aplicativo, vitrine do catálogo, ficha do produto, central de ferramentas
// mobile, gaveta rápida de pedido e formulário de orçamento WhatsApp/Sheets.
// ============================================================================

import { inicializarConfiguracao } from "./servicos/configuracao.js";
import { estadoLista } from "./servicos/estadoLista.js";
import { inicializarNavegacao } from "./componentes/navegacao.js";
import { inicializarVitrineCatalogo } from "./componentes/vitrineCatalogo.js";
import { inicializarFichaProduto } from "./componentes/fichaProduto.js";
import {
  inicializarListaGaveta,
  mostrarToast,
} from "./componentes/listaGaveta.js";
import { inicializarFormularioOrcamento } from "./componentes/formularioOrcamento.js";
import { inicializarPainelFerramentas } from "./ferramentas/painelFerramentas.js";

/**
 * Inicializa todos os módulos da interface Andrexpo e conecta os fluxos
 * entre Catálogo, Ferramentas e Orçamento.
 */
export function iniciarAplicacao() {
  // 1. Aplica tema Petróleo & Terracota e textos do `config.js` com fallbacks
  inicializarConfiguracao(
    typeof window !== "undefined" ? window.SITE_CONFIG : undefined
  );

  // Referências mutáveis para conectar callbacks cruzados com segurança
  let painelFerramentas = null;
  let listaGaveta = null;
  let formularioOrcamento = null;
  let navegacao = null;

  // 2. Navegação estilo app entre Catálogo, Ferramentas e Orçamento
  navegacao = inicializarNavegacao({
    aoMudarVisao: (visao) => {
      if (listaGaveta) {
        listaGaveta.atualizarBarraFlutuante(visao);
      }
      if (visao === "orcamento" && formularioOrcamento) {
        formularioOrcamento.renderizarListaInline();
      }
    },
  });

  // 3. Gaveta rápida, barra flutuante mobile e contadores da lista
  listaGaveta = inicializarListaGaveta({
    aoIrParaOrcamento: () => navegacao.irParaVisao("orcamento"),
    aoNotificarToast: mostrarToast,
  });

  // 4. Ficha detalhada do produto (Bottom Sheet mobile / Modal desktop)
  const fichaProduto = inicializarFichaProduto({
    aoNotificarToast: mostrarToast,
  });

  // 5. Central de ferramentas mobile (Régua 5–30cm, Calculadora, Comparador)
  painelFerramentas = inicializarPainelFerramentas({
    aoNotificarToast: mostrarToast,
    aoIrParaOrcamento: () => navegacao.irParaVisao("orcamento"),
  });

  // 6. Vitrine do catálogo com busca, filtros, lote global e atalhos
  inicializarVitrineCatalogo({
    aoAbrirFicha: (productId, preselecao) =>
      fichaProduto.abrirFicha(productId, preselecao),
    aoAbrirFerramenta: (chaveFerramenta, opcoesPreselecao) => {
      navegacao.irParaVisao("ferramentas");
      if (painelFerramentas) {
        painelFerramentas.ativarFerramenta(
          chaveFerramenta || "regua",
          opcoesPreselecao
        );
      }
    },
    aoNotificarToast: mostrarToast,
  });

  // 7. Lista inline editável, formulário validado e modal WhatsApp/Sheets
  formularioOrcamento = inicializarFormularioOrcamento({
    aoNotificarToast: mostrarToast,
  });

  // 8. Sincroniza barra flutuante com a visão inicial (ex.: hash na URL)
  listaGaveta.atualizarBarraFlutuante(navegacao.obterVisaoAtual());

  // Garante atualização sincronizada caso a lista seja alterada externamente
  estadoLista.assinar(() => {
    if (listaGaveta && navegacao) {
      listaGaveta.atualizarBarraFlutuante(navegacao.obterVisaoAtual());
    }
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciarAplicacao, {
      once: true,
    });
  } else {
    iniciarAplicacao();
  }
}
