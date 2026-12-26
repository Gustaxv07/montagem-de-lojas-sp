// ============================================================================
// STORE REATIVA DA LISTA DE ORÇAMENTO E PERSISTÊNCIA (localStorage)
// ----------------------------------------------------------------------------
// Gerencia os itens adicionados pelo cliente, calcula totais sem risco de NaN,
// persiste em `andrexpo_cart_v1`, guarda histórico em `orcamentos_enviados` e
// migra automaticamente listas antigas de `sp_ganchos_canaletado_cart_v1`.
// ============================================================================

import {
  buscarProdutoPorId,
  buscarTamanhoDoProduto,
  obterAcabamentosDoTamanho,
} from "../dados/catalogo.js";
import { ajustarLoteParaProduto, calcularPrecoUnitario } from "./precos.js";

export const CHAVE_LISTA = "andrexpo_cart_v1";
export const CHAVE_HISTORICO = "orcamentos_enviados";
export const CHAVE_LEGADO = "sp_ganchos_canaletado_cart_v1";
export const MAX_HISTORICO_ENVIOS = 20;

const MAPA_MIGRACAO_PRODUTOS = {
  "simples-padrao": "gancho-painel-canaletado",
  "simples-leve": "gancho-painel-canaletado",
};

function inteiroPositivoSeguro(valor, padrao = 1) {
  const num = Number(valor);
  if (!Number.isFinite(num)) return padrao;
  const arredondado = Math.floor(num);
  return arredondado >= 1 ? arredondado : padrao;
}

function precoSeguro(valor, padrao = 0) {
  const num = Number(valor);
  if (!Number.isFinite(num) || num < 0) return padrao;
  return Number(num.toFixed(2));
}

function textoSeguro(valor, padrao = "") {
  if (typeof valor !== "string") return padrao;
  const limpo = valor.trim();
  return limpo.length > 0 ? limpo : padrao;
}

/**
 * Gera a chave única de agrupamento de um item na lista.
 * @param {string} productId
 * @param {string} size
 * @param {string} finish
 * @returns {string}
 */
export function gerarChaveItem(productId, size, finish) {
  return `${productId}__${size}__${finish}`;
}

/**
 * Retorna um wrapper seguro de armazenamento (usa `localStorage` ou memória).
 * @param {Storage} [armazenamentoCustomizado]
 */
function criarWrapperArmazenamento(armazenamentoCustomizado) {
  if (armazenamentoCustomizado) {
    return armazenamentoCustomizado;
  }
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Em ambientes restritos, cai para memória local
  }
  try {
    const desc = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    if (desc && "value" in desc && desc.value) {
      return desc.value;
    }
  } catch {
    // Ignora falha de acesso
  }
  const memoria = new Map();
  return {
    getItem: (k) => (memoria.has(k) ? memoria.get(k) : null),
    setItem: (k, v) => memoria.set(k, String(v)),
    removeItem: (k) => memoria.delete(k),
  };
}

/**
 * Sanitiza e normaliza um item bruto (seja atual ou migrado do legado).
 * Nunca produz valores `NaN`, `undefined` ou quantidades inválidas.
 *
 * @param {object} bruto
 * @returns {object|null}
 */
export function sanitizarItemLista(bruto) {
  if (!bruto || typeof bruto !== "object") return null;

  const idOriginal = textoSeguro(bruto.productId || bruto.id, "");
  if (!idOriginal) return null;

  const idMapeado = MAPA_MIGRACAO_PRODUTOS[idOriginal] || idOriginal;
  const produto = buscarProdutoPorId(idMapeado);
  const qty = inteiroPositivoSeguro(bruto.qty ?? bruto.quantidade, 1);

  if (produto) {
    const tamanhoObj = buscarTamanhoDoProduto(produto, textoSeguro(bruto.size || bruto.tamanho));
    const size = tamanhoObj ? tamanhoObj.label : textoSeguro(bruto.size, "Padrão");
    const acabamentosValidos = obterAcabamentosDoTamanho(produto, size);
    const acabamentoPedido = textoSeguro(bruto.finish || bruto.acabamento);
    const finish = acabamentosValidos.includes(acabamentoPedido)
      ? acabamentoPedido
      : acabamentosValidos[0] || acabamentoPedido || "Padrão";

    const precos = calcularPrecoUnitario({
      produto,
      tamanho: size,
      acabamento: finish,
      quantidade: qty,
      respeitarFixedPacks: false,
    });

    return {
      key: gerarChaveItem(produto.id, size, finish),
      productId: produto.id,
      productName: produto.name,
      size,
      finish,
      qty,
      unitMin: precos.unitMin,
      unitMax: precos.unitMax,
    };
  }

  // Preserva itens desconhecidos (ex.: legado personalizado) com valores sanitizados
  const size = textoSeguro(bruto.size || bruto.tamanho, "Padrão");
  const finish = textoSeguro(bruto.finish || bruto.acabamento, "Padrão");
  const productName = textoSeguro(bruto.productName || bruto.name, idMapeado);
  const unitMin = precoSeguro(bruto.unitMin, 0);
  const unitMax = Math.max(unitMin, precoSeguro(bruto.unitMax, unitMin));

  return {
    key: gerarChaveItem(idMapeado, size, finish),
    productId: idMapeado,
    productName,
    size,
    finish,
    qty,
    unitMin,
    unitMax,
  };
}

/**
 * Normaliza uma lista inteira de itens e mescla duplicatas por `key`.
 * @param {unknown[]} listaBruta
 * @returns {object[]}
 */
function normalizarEMesclarItens(listaBruta) {
  if (!Array.isArray(listaBruta)) return [];
  const porChave = new Map();

  for (const entrada of listaBruta) {
    const item = sanitizarItemLista(entrada);
    if (!item) continue;

    const existente = porChave.get(item.key);
    if (existente) {
      const novaQtd = existente.qty + item.qty;
      const produto = buscarProdutoPorId(item.productId);
      if (produto) {
        const precos = calcularPrecoUnitario({
          produto,
          tamanho: item.size,
          acabamento: item.finish,
          quantidade: novaQtd,
          respeitarFixedPacks: false,
        });
        existente.qty = novaQtd;
        existente.unitMin = precos.unitMin;
        existente.unitMax = precos.unitMax;
      } else {
        existente.qty = novaQtd;
      }
    } else {
      porChave.set(item.key, item);
    }
  }

  return Array.from(porChave.values());
}

/**
 * Cria uma instância isolada da store reativa da lista de orçamento.
 * @param {Storage} [armazenamento]
 */
export function criarEstadoLista(armazenamento) {
  const storage = criarWrapperArmazenamento(armazenamento);
  const ouvintes = new Set();
  let itens = [];

  function lerJsonSeguro(chave, padrao) {
    try {
      const bruto = storage.getItem(chave);
      if (!bruto) return padrao;
      const parsed = JSON.parse(bruto);
      return parsed ?? padrao;
    } catch {
      return padrao;
    }
  }

  function salvarLista() {
    try {
      storage.setItem(CHAVE_LISTA, JSON.stringify(itens));
    } catch {
      // Ignora erro caso armazenamento esteja cheio ou bloqueado
    }
  }

  function carregarEMigrar() {
    const atual = lerJsonSeguro(CHAVE_LISTA, null);
    if (Array.isArray(atual) && atual.length > 0) {
      itens = normalizarEMesclarItens(atual);
      salvarLista();
      return;
    }

    // Verifica se existe lista no formato legado para migrar
    const legado = lerJsonSeguro(CHAVE_LEGADO, null);
    if (Array.isArray(legado) && legado.length > 0) {
      itens = normalizarEMesclarItens(legado);
      salvarLista();
      try {
        storage.removeItem(CHAVE_LEGADO);
      } catch {
        // Ignora erro de remoção
      }
      return;
    }

    itens = Array.isArray(atual) ? normalizarEMesclarItens(atual) : [];
  }

  function obterTotais() {
    let totalPecas = 0;
    let totalMin = 0;
    let totalMax = 0;

    for (const item of itens) {
      const qtd = inteiroPositivoSeguro(item.qty, 1);
      const uMin = precoSeguro(item.unitMin, 0);
      const uMax = precoSeguro(item.unitMax, uMin);
      totalPecas += qtd;
      totalMin += uMin * qtd;
      totalMax += uMax * qtd;
    }

    return {
      totalLinhas: itens.length,
      totalPecas,
      totalMin: Number(totalMin.toFixed(2)),
      totalMax: Number(totalMax.toFixed(2)),
    };
  }

  function obterItens() {
    return itens.map((item) => ({ ...item }));
  }

  function notificar() {
    const snapshot = {
      itens: obterItens(),
      totais: obterTotais(),
    };
    for (const ouvinte of ouvintes) {
      try {
        ouvinte(snapshot);
      } catch (erro) {
        console.error("Erro ao notificar ouvinte da lista:", erro);
      }
    }
  }

  function adicionarItem(dados) {
    if (!dados || typeof dados !== "object") return obterItens();

    const idOriginal = textoSeguro(dados.productId || dados.id, "");
    const idMapeado = MAPA_MIGRACAO_PRODUTOS[idOriginal] || idOriginal;
    const produto = buscarProdutoPorId(idMapeado);
    const respeitarFixedPacks = dados.respeitarFixedPacks !== false;

    let qtdSolicitada = inteiroPositivoSeguro(dados.qty ?? dados.quantidade, 1);
    if (produto && respeitarFixedPacks) {
      const ajuste = ajustarLoteParaProduto(produto, dados.size, qtdSolicitada);
      qtdSolicitada = ajuste.quantidade;
    }

    const normalizado = sanitizarItemLista({
      ...dados,
      productId: idMapeado,
      qty: qtdSolicitada,
    });

    if (!normalizado) return obterItens();

    const indice = itens.findIndex((item) => item.key === normalizado.key);
    if (indice >= 0) {
      const novaQtd = itens[indice].qty + normalizado.qty;
      if (produto) {
        const precos = calcularPrecoUnitario({
          produto,
          tamanho: normalizado.size,
          acabamento: normalizado.finish,
          quantidade: novaQtd,
          respeitarFixedPacks: false,
        });
        itens[indice] = {
          ...itens[indice],
          qty: novaQtd,
          unitMin: precos.unitMin,
          unitMax: precos.unitMax,
        };
      } else {
        itens[indice] = { ...itens[indice], qty: novaQtd };
      }
    } else {
      itens.push(normalizado);
    }

    salvarLista();
    notificar();
    return obterItens();
  }

  function localizarIndice(chaveOuIndice) {
    if (typeof chaveOuIndice === "number" && Number.isInteger(chaveOuIndice)) {
      return chaveOuIndice >= 0 && chaveOuIndice < itens.length ? chaveOuIndice : -1;
    }
    return itens.findIndex((item) => item.key === chaveOuIndice);
  }

  function definirQuantidade(chaveOuIndice, novaQtd) {
    const indice = localizarIndice(chaveOuIndice);
    if (indice < 0) return obterItens();

    const numero = Number(novaQtd);
    if (!Number.isFinite(numero)) return obterItens();

    const qtdInteira = Math.floor(numero);
    if (qtdInteira <= 0) {
      return removerItem(indice);
    }

    const atual = itens[indice];
    const produto = buscarProdutoPorId(atual.productId);
    if (produto) {
      const precos = calcularPrecoUnitario({
        produto,
        tamanho: atual.size,
        acabamento: atual.finish,
        quantidade: qtdInteira,
        respeitarFixedPacks: false,
      });
      itens[indice] = {
        ...atual,
        qty: qtdInteira,
        unitMin: precos.unitMin,
        unitMax: precos.unitMax,
      };
    } else {
      itens[indice] = { ...atual, qty: qtdInteira };
    }

    salvarLista();
    notificar();
    return obterItens();
  }

  function alterarQuantidade(chaveOuIndice, delta) {
    const indice = localizarIndice(chaveOuIndice);
    if (indice < 0) return obterItens();
    const deltaNum = Number(delta);
    if (!Number.isFinite(deltaNum)) return obterItens();
    const novaQtd = itens[indice].qty + Math.trunc(deltaNum);
    return definirQuantidade(indice, novaQtd);
  }

  function removerItem(chaveOuIndice) {
    const indice = localizarIndice(chaveOuIndice);
    if (indice < 0) return obterItens();
    itens.splice(indice, 1);
    salvarLista();
    notificar();
    return obterItens();
  }

  function limparLista() {
    itens = [];
    salvarLista();
    notificar();
    return [];
  }

  function registrarEnvio(resumoEnvio) {
    const historicoAtual = lerJsonSeguro(CHAVE_HISTORICO, []);
    const listaSegura = Array.isArray(historicoAtual) ? historicoAtual : [];
    const novoRegistro = {
      ...(resumoEnvio && typeof resumoEnvio === "object" ? resumoEnvio : {}),
      registradoEm: new Date().toISOString(),
    };
    const atualizado = [novoRegistro, ...listaSegura].slice(0, MAX_HISTORICO_ENVIOS);
    try {
      storage.setItem(CHAVE_HISTORICO, JSON.stringify(atualizado));
    } catch {
      // Ignora erro caso armazenamento esteja indisponível
    }
    return atualizado;
  }

  function obterHistorico() {
    const historico = lerJsonSeguro(CHAVE_HISTORICO, []);
    return Array.isArray(historico) ? historico : [];
  }

  function assinar(ouvinte) {
    if (typeof ouvinte !== "function") return () => {};
    ouvintes.add(ouvinte);
    return () => {
      ouvintes.delete(ouvinte);
    };
  }

  // Inicializa carregando do localStorage e executando migração do legado se necessário
  carregarEMigrar();

  return {
    obterItens,
    adicionarItem,
    alterarQuantidade,
    definirQuantidade,
    removerItem,
    limparLista,
    obterTotais,
    registrarEnvio,
    obterHistorico,
    assinar,
    recarregar: carregarEMigrar,
  };
}

/**
 * Instância padrão compartilhada por toda a aplicação.
 */
export const estadoLista = criarEstadoLista();

export const obterItens = () => estadoLista.obterItens();
export const adicionarItem = (dados) => estadoLista.adicionarItem(dados);
export const alterarQuantidade = (chaveOuIndice, delta) =>
  estadoLista.alterarQuantidade(chaveOuIndice, delta);
export const definirQuantidade = (chaveOuIndice, novaQtd) =>
  estadoLista.definirQuantidade(chaveOuIndice, novaQtd);
export const removerItem = (chaveOuIndice) => estadoLista.removerItem(chaveOuIndice);
export const limparLista = () => estadoLista.limparLista();
export const obterTotais = () => estadoLista.obterTotais();
export const registrarEnvio = (resumoEnvio) => estadoLista.registrarEnvio(resumoEnvio);
export const obterHistorico = () => estadoLista.obterHistorico();
export const assinar = (ouvinte) => estadoLista.assinar(ouvinte);
