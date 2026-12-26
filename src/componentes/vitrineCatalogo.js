// ============================================================================
// VITRINE DO CATÁLOGO (DESTAQUES, BUSCA, LOTE GLOBAL E PRATELEIRA COMPACTA)
// ----------------------------------------------------------------------------
// Controla a visão principal do catálogo:
// - Carrossel de destaques para os 3 carros-chefes das fotos de referência
// - Seletor de lote global (`1`, `50`, `100`, `200`, `500`) com preço dinâmico
// - Filtros de categoria e busca instantânea sem acentos
// - Prateleira compacta estilo app com seleção inline de acabamento e medida
// ============================================================================

import {
  CATALOGO_ANDREXPO,
  CATEGORIAS_CATALOGO,
  buscarProdutoPorId,
  obterAcabamentosDoTamanho,
} from "../dados/catalogo.js";
import {
  LOTES_GLOBAIS,
  ajustarLoteParaProduto,
  calcularPrecoUnitario,
  formatarMoedaBRL,
  resumirDescontoProgressivo,
} from "../servicos/precos.js";
import { adicionarItem } from "../servicos/estadoLista.js";
import { renderizarIlustracaoProduto } from "./ilustracaoProduto.js";

const IDS_DESTAQUES = [
  "gancho-painel-canaletado",
  "gancho-regua",
  "barra-40cm-pinos",
];

function normalizarTexto(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function escaparHtml(texto) {
  return String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function obterClasseAmostra(acabamento) {
  const chave = normalizarTexto(acabamento);
  if (chave.includes("cromado")) return "amostra-cromado";
  if (chave.includes("branco") && chave.includes("preto")) return "amostra-branco-preto";
  if (chave.includes("branco")) return "amostra-branco";
  if (chave.includes("zincado")) return "amostra-zincado";
  if (chave.includes("preto")) return "amostra-preto";
  if (chave.includes("vermelho")) return "amostra-vermelho";
  if (chave.includes("transparente")) return "amostra-transparente";
  return "amostra-zincado";
}

function formatarFaixaUnitaria(min, max) {
  if (Math.abs(max - min) < 0.01) {
    return formatarMoedaBRL(min);
  }
  return `${formatarMoedaBRL(min)} – ${formatarMoedaBRL(max)}`;
}

/**
 * Inicializa a vitrine interativa do catálogo Andrexpo.
 *
 * @param {object} [opcoes]
 * @param {(productId: string, preselecao?: object) => void} [opcoes.aoAbrirFicha]
 * @param {(ferramenta: string, opcoes?: object) => void} [opcoes.aoAbrirFerramenta]
 * @param {(mensagem: string) => void} [opcoes.aoNotificarToast]
 * @returns {{ atualizar: () => void }}
 */
export function inicializarVitrineCatalogo({
  aoAbrirFicha,
  aoAbrirFerramenta,
  aoNotificarToast,
} = {}) {
  const contDestaques = document.getElementById("destaques-principais");
  const contLoteGlobal = document.getElementById("lote-global");
  const contFiltros = document.getElementById("filtros-categoria");
  const inputBusca = document.getElementById("busca-catalogo");
  const contLista = document.getElementById("lista-catalogo");
  const contEstadoVazio = document.getElementById("estado-vazio-catalogo");
  const btnLimparBusca = document.getElementById("btn-limpar-busca");

  let categoriaAtiva = "todos";
  let termoBusca = "";
  let loteGlobal = 100;

  // Guarda a combinação selecionada por produto na prateleira
  const selecoes = new Map();
  for (const prod of CATALOGO_ANDREXPO.produtos) {
    const tamInicial = prod.defaultSize || prod.sizes[0]?.label || "";
    const acabamentos = obterAcabamentosDoTamanho(prod, tamInicial);
    selecoes.set(prod.id, {
      size: tamInicial,
      finish: acabamentos[0] || prod.finishes?.[0] || "Zincado",
    });
  }

  function obterSelecao(prod) {
    const atual = selecoes.get(prod.id) || {
      size: prod.defaultSize || prod.sizes[0]?.label || "",
      finish: prod.finishes?.[0] || "Zincado",
    };
    const acabamentosValidos = obterAcabamentosDoTamanho(prod, atual.size);
    const finishValido = acabamentosValidos.includes(atual.finish)
      ? atual.finish
      : acabamentosValidos[0] || atual.finish;

    const resultado = { size: atual.size, finish: finishValido };
    selecoes.set(prod.id, resultado);
    return resultado;
  }

  function montarHtmlDestaque(prod) {
    const sel = obterSelecao(prod);
    const calc = calcularPrecoUnitario({
      produto: prod,
      tamanho: sel.size,
      acabamento: sel.finish,
      quantidade: loteGlobal,
      respeitarFixedPacks: true,
    });
    const svg = renderizarIlustracaoProduto({
      mountType: prod.mountType,
      sizeLabel: sel.size,
      finish: sel.finish,
      largura: 220,
      altura: 112,
      mostrarCota: true,
    });
    const ehGanchoReguaOuPainel = prod.id === "gancho-painel-canaletado" || prod.id === "gancho-regua";

    return `
      <article class="cartao-destaque" data-destaque-id="${escaparHtml(prod.id)}">
        <div class="destaque-topo">
          <span class="selo selo-neutro">${escaparHtml(prod.badge)}</span>
          ${
            calc.descontoPercentual > 0
              ? `<span class="selo selo-terracota">-${calc.descontoPercentual}%</span>`
              : ""
          }
        </div>
        <div class="palco-ilustracao palco-destaque">
          ${svg}
        </div>
        <div class="destaque-corpo">
          <h3 class="destaque-titulo">${escaparHtml(prod.name)}</h3>
          <p class="destaque-subtitulo">${escaparHtml(prod.destaqueCurto || prod.use)}</p>
          <div class="destaque-preco-linha">
            <strong class="preco-valor mono">${formatarFaixaUnitaria(calc.unitMin, calc.unitMax)}</strong>
            <span class="preco-lote-info">un. (${calc.quantidadeEfetiva} pçs)</span>
          </div>
          <div class="destaque-acoes">
            <button
              type="button"
              class="btn btn-secundario btn-pequeno"
              data-acao-destaque="configurar"
              data-produto-id="${escaparHtml(prod.id)}"
            >
              Configurar
            </button>
            ${
              ehGanchoReguaOuPainel
                ? `<button
                    type="button"
                    class="btn btn-primario btn-pequeno"
                    data-acao-destaque="regua"
                    data-produto-id="${escaparHtml(prod.id)}"
                  >
                    Régua 5–30cm
                  </button>`
                : `<button
                    type="button"
                    class="btn btn-primario btn-pequeno"
                    data-acao-destaque="adicionar"
                    data-produto-id="${escaparHtml(prod.id)}"
                  >
                    + Lista
                  </button>`
            }
          </div>
        </div>
      </article>
    `;
  }

  function renderizarDestaques() {
    if (!contDestaques) return;
    const itens = IDS_DESTAQUES.map((id) => buscarProdutoPorId(id)).filter(Boolean);
    contDestaques.innerHTML = itens.map((prod) => montarHtmlDestaque(prod)).join("");
  }

  function renderizarLoteGlobal() {
    if (!contLoteGlobal) return;
    contLoteGlobal.innerHTML = LOTES_GLOBAIS.map((qtd) => {
      const ativo = qtd === loteGlobal;
      const resumo = resumirDescontoProgressivo(qtd);
      const etiquetaDesconto = resumo.percentual > 0 ? ` -${resumo.percentual}%` : "";
      return `
        <button
          type="button"
          class="chip chip-lote ${ativo ? "ativo" : ""}"
          data-lote-qtd="${qtd}"
          aria-pressed="${ativo ? "true" : "false"}"
        >
          <span class="mono">${qtd}</span>${etiquetaDesconto ? `<span class="lote-desc">${etiquetaDesconto}</span>` : ""}
        </button>
      `;
    }).join("");
  }

  function renderizarFiltrosCategoria() {
    if (!contFiltros) return;
    contFiltros.innerHTML = CATEGORIAS_CATALOGO.map((cat) => {
      const ativo = cat.id === categoriaAtiva;
      return `
        <button
          type="button"
          class="chip ${ativo ? "ativo" : ""}"
          data-categoria="${escaparHtml(cat.id)}"
          aria-pressed="${ativo ? "true" : "false"}"
        >
          ${escaparHtml(cat.rotulo)}
        </button>
      `;
    }).join("");
  }

  function montarHtmlLinhaProduto(prod) {
    const sel = obterSelecao(prod);
    const acabamentos = obterAcabamentosDoTamanho(prod, sel.size);
    const ajuste = ajustarLoteParaProduto(prod, sel.size, loteGlobal);
    const calc = calcularPrecoUnitario({
      produto: prod,
      tamanho: sel.size,
      acabamento: sel.finish,
      quantidade: ajuste.quantidade,
      respeitarFixedPacks: true,
    });

    const svg = renderizarIlustracaoProduto({
      mountType: prod.mountType,
      sizeLabel: sel.size,
      finish: sel.finish,
      largura: 210,
      altura: 110,
      mostrarCota: true,
    });

    const seletorAcabamentosHtml = acabamentos
      .map((acab) => {
        const ativo = acab === sel.finish;
        return `
          <button
            type="button"
            class="btn-amostra ${ativo ? "ativo" : ""}"
            data-acao="acabamento"
            data-produto-id="${escaparHtml(prod.id)}"
            data-valor="${escaparHtml(acab)}"
            aria-pressed="${ativo ? "true" : "false"}"
            aria-label="Acabamento ${escaparHtml(acab)} para ${escaparHtml(prod.name)}"
            title="${escaparHtml(acab)}"
          >
            <span class="bolinha-cor ${obterClasseAmostra(acab)}"></span>
          </button>
        `;
      })
      .join("");

    const seletorTamanhosHtml = prod.sizes
      .map((tam) => {
        const ativo = tam.label === sel.size;
        return `
          <button
            type="button"
            class="pilula-medida ${ativo ? "ativo" : ""}"
            data-acao="tamanho"
            data-produto-id="${escaparHtml(prod.id)}"
            data-valor="${escaparHtml(tam.label)}"
            aria-pressed="${ativo ? "true" : "false"}"
          >
            ${escaparHtml(tam.label)}
          </button>
        `;
      })
      .join("");

    return `
      <article class="linha-produto" data-produto-id="${escaparHtml(prod.id)}">
        <div class="produto-palco" data-acao="configurar" data-produto-id="${escaparHtml(prod.id)}">
          ${svg}
        </div>

        <div class="produto-miolo">
          <div class="produto-cabecalho">
            <div class="produto-titulos">
              <span class="produto-badge-linha">${escaparHtml(prod.badge)}</span>
              <h3 class="produto-nome">${escaparHtml(prod.name)}</h3>
              <p class="produto-uso">${escaparHtml(prod.use)}</p>
            </div>
            <div class="produto-preco-bloco">
              <div class="produto-preco-unit mono">${formatarFaixaUnitaria(calc.unitMin, calc.unitMax)}</div>
              <div class="produto-preco-meta">
                <span>por un. · lote ${calc.quantidadeEfetiva}</span>
                ${
                  calc.descontoPercentual > 0
                    ? `<span class="selo selo-terracota">-${calc.descontoPercentual}%</span>`
                    : ""
                }
              </div>
              ${
                ajuste.ajustado
                  ? `<div class="produto-nota-lote">Pacote máx. ${calc.quantidadeEfetiva} un.</div>`
                  : ""
              }
            </div>
          </div>

          <div class="produto-controles-inline">
            <div class="grupo-acabamento-inline">
              <span class="rotulo-mini">Acabamento:</span>
              <div class="seletores-acabamento" role="group" aria-label="Acabamentos de ${escaparHtml(prod.name)}">
                ${seletorAcabamentosHtml}
              </div>
              <span class="acabamento-ativo-texto" data-acabamento-ativo>${escaparHtml(sel.finish)}</span>
            </div>

            <div class="grupo-tamanho-inline">
              <span class="rotulo-mini">Medida / Tipo:</span>
              <div class="seletores-tamanho" role="group" aria-label="Tamanhos de ${escaparHtml(prod.name)}">
                ${seletorTamanhosHtml}
              </div>
            </div>
          </div>

          <div class="produto-rodape-acoes">
            <button
              type="button"
              class="btn btn-secundario btn-pequeno"
              data-acao="configurar"
              data-produto-id="${escaparHtml(prod.id)}"
            >
              Configurar
            </button>
            <button
              type="button"
              class="btn btn-primario btn-pequeno"
              data-acao="adicionar"
              data-produto-id="${escaparHtml(prod.id)}"
            >
              + Lista (${calc.quantidadeEfetiva})
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function filtrarProdutos() {
    const buscaNorm = normalizarTexto(termoBusca.trim());
    return CATALOGO_ANDREXPO.produtos.filter((prod) => {
      if (categoriaAtiva !== "todos" && prod.category !== categoriaAtiva) {
        return false;
      }
      if (!buscaNorm) return true;

      const textoPesquisavel = normalizarTexto(
        [
          prod.name,
          prod.use,
          prod.badge,
          prod.keywords,
          prod.destaqueCurto,
          ...(prod.finishes || []),
          ...(prod.sizes || []).map((s) => s.label),
        ].join(" ")
      );
      return textoPesquisavel.includes(buscaNorm);
    });
  }

  function renderizarListaCatalogo() {
    if (!contLista) return;
    const filtrados = filtrarProdutos();

    if (filtrados.length === 0) {
      contLista.innerHTML = "";
      contLista.hidden = true;
      if (contEstadoVazio) contEstadoVazio.hidden = false;
      return;
    }

    contLista.hidden = false;
    if (contEstadoVazio) contEstadoVazio.hidden = true;
    contLista.innerHTML = filtrados.map((prod) => montarHtmlLinhaProduto(prod)).join("");
  }

  function atualizarLinhaUnica(productId) {
    const prod = buscarProdutoPorId(productId);
    if (!prod || !contLista) return;
    const linhaAtual = contLista.querySelector(`.linha-produto[data-produto-id="${productId}"]`);
    if (!linhaAtual) {
      renderizarListaCatalogo();
      return;
    }
    const wrapper = document.createElement("div");
    wrapper.innerHTML = montarHtmlLinhaProduto(prod).trim();
    const novaLinha = wrapper.firstElementChild;
    if (novaLinha) {
      linhaAtual.replaceWith(novaLinha);
    }

    // Se o produto também estiver nos destaques, mantém o destaque sincronizado
    if (IDS_DESTAQUES.includes(productId)) {
      renderizarDestaques();
    }
  }

  function adicionarProdutoDaVitrine(productId) {
    const prod = buscarProdutoPorId(productId);
    if (!prod) return;
    const sel = obterSelecao(prod);
    const ajuste = ajustarLoteParaProduto(prod, sel.size, loteGlobal);

    adicionarItem({
      productId: prod.id,
      size: sel.size,
      finish: sel.finish,
      qty: ajuste.quantidade,
      respeitarFixedPacks: true,
    });

    if (typeof aoNotificarToast === "function") {
      aoNotificarToast(
        `${ajuste.quantidade}x ${prod.name} (${sel.size} · ${sel.finish}) adicionado ao pedido.`
      );
    }
  }

  // Eventos: Destaques principais
  if (contDestaques) {
    contDestaques.addEventListener("click", (evento) => {
      const botao = evento.target.closest("[data-acao-destaque]");
      if (!botao) return;
      const acao = botao.dataset.acaoDestaque;
      const productId = botao.dataset.produtoId;
      const prod = buscarProdutoPorId(productId);
      if (!prod) return;
      const sel = obterSelecao(prod);

      if (acao === "configurar" && typeof aoAbrirFicha === "function") {
        const ajuste = ajustarLoteParaProduto(prod, sel.size, loteGlobal);
        aoAbrirFicha(prod.id, { size: sel.size, finish: sel.finish, qty: ajuste.quantidade });
      } else if (acao === "regua" && typeof aoAbrirFerramenta === "function") {
        aoAbrirFerramenta("regua", {
          encaixe: prod.category === "regua" ? "regua" : "painel",
          productId: prod.id,
          size: sel.size,
          finish: sel.finish,
        });
      } else if (acao === "adicionar") {
        adicionarProdutoDaVitrine(prod.id);
      }
    });
  }

  // Eventos: Seletor de Lote Global
  if (contLoteGlobal) {
    contLoteGlobal.addEventListener("click", (evento) => {
      const botao = evento.target.closest("[data-lote-qtd]");
      if (!botao) return;
      const qtd = Number(botao.dataset.loteQtd);
      if (!Number.isFinite(qtd) || qtd <= 0) return;
      loteGlobal = qtd;
      renderizarLoteGlobal();
      renderizarDestaques();
      renderizarListaCatalogo();
    });
  }

  // Eventos: Filtros de Categoria
  if (contFiltros) {
    contFiltros.addEventListener("click", (evento) => {
      const botao = evento.target.closest("[data-categoria]");
      if (!botao) return;
      categoriaAtiva = botao.dataset.categoria || "todos";
      renderizarFiltrosCategoria();
      renderizarListaCatalogo();
    });
  }

  // Eventos: Busca instantânea e botão limpar
  if (inputBusca) {
    inputBusca.addEventListener("input", () => {
      termoBusca = inputBusca.value || "";
      renderizarListaCatalogo();
    });
  }

  if (btnLimparBusca) {
    btnLimparBusca.addEventListener("click", () => {
      termoBusca = "";
      categoriaAtiva = "todos";
      if (inputBusca) inputBusca.value = "";
      renderizarFiltrosCategoria();
      renderizarListaCatalogo();
      if (inputBusca) inputBusca.focus();
    });
  }

  // Eventos: Prateleira do catálogo (acabamento, tamanho, configurar, + lista)
  if (contLista) {
    contLista.addEventListener("click", (evento) => {
      const alvo = evento.target.closest("[data-acao]");
      if (!alvo) return;
      const acao = alvo.dataset.acao;
      const productId = alvo.dataset.produtoId;
      const prod = buscarProdutoPorId(productId);
      if (!prod) return;

      const sel = obterSelecao(prod);

      if (acao === "acabamento") {
        const novoAcabamento = alvo.dataset.valor;
        const validos = obterAcabamentosDoTamanho(prod, sel.size);
        if (validos.includes(novoAcabamento)) {
          selecoes.set(prod.id, { ...sel, finish: novoAcabamento });
          atualizarLinhaUnica(prod.id);
        }
        return;
      }

      if (acao === "tamanho") {
        const novoTamanho = alvo.dataset.valor;
        const validos = obterAcabamentosDoTamanho(prod, novoTamanho);
        const novoAcabamento = validos.includes(sel.finish)
          ? sel.finish
          : validos[0] || sel.finish;
        selecoes.set(prod.id, { size: novoTamanho, finish: novoAcabamento });
        atualizarLinhaUnica(prod.id);
        return;
      }

      if (acao === "configurar" && typeof aoAbrirFicha === "function") {
        const ajuste = ajustarLoteParaProduto(prod, sel.size, loteGlobal);
        aoAbrirFicha(prod.id, {
          size: sel.size,
          finish: sel.finish,
          qty: ajuste.quantidade,
        });
        return;
      }

      if (acao === "adicionar") {
        adicionarProdutoDaVitrine(prod.id);
      }
    });
  }

  function atualizar() {
    renderizarLoteGlobal();
    renderizarFiltrosCategoria();
    renderizarDestaques();
    renderizarListaCatalogo();
  }

  atualizar();

  return { atualizar };
}
