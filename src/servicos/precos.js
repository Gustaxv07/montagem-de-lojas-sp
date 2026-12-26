// ============================================================================
// MOTOR DE PREÇOS, ACABAMENTOS E DESCONTOS PROGRESSIVOS
// ----------------------------------------------------------------------------
// Concentra toda a lógica matemática de precificação da Andrexpo:
// - Fator multiplicador por acabamento (Branco, Zincado, Cromado, Epóxi)
// - Desconto progressivo por volume (1 a 500+ unidades)
// - Ajuste automático de lotes quando o item possui `fixedPacks`
// - Formatação segura em Real brasileiro (R$ 0,00) sem risco de `NaN`
// ============================================================================

import {
  buscarProdutoPorId,
  buscarTamanhoDoProduto,
  obterLotesDoTamanho,
} from "../dados/catalogo.js";

/**
 * Lotes padrão exibidos no seletor global da vitrine.
 */
export const LOTES_GLOBAIS = [1, 50, 100, 200, 500];

/**
 * Multiplicadores de preço por acabamento em relação ao Zincado (base 1.0).
 */
export const FATOR_ACABAMENTO = {
  Branco: 1.05,
  Zincado: 1.0,
  Cromado: 1.14,
  "Branco Epóxi": 1.06,
  "Preto Epóxi": 1.06,
};

/**
 * Tabela de degraus de desconto progressivo por quantidade.
 */
export const DEGRAUS_VOLUME = [
  { minimo: 500, fator: 0.58, descontoPercentual: 42 },
  { minimo: 200, fator: 0.64, descontoPercentual: 36 },
  { minimo: 100, fator: 0.70, descontoPercentual: 30 },
  { minimo: 50, fator: 0.80, descontoPercentual: 20 },
  { minimo: 25, fator: 0.88, descontoPercentual: 12 },
  { minimo: 10, fator: 0.92, descontoPercentual: 8 },
  { minimo: 1, fator: 1.0, descontoPercentual: 0 },
];

function numeroSeguro(valor, padrao = 0) {
  const num = Number(valor);
  return Number.isFinite(num) ? num : padrao;
}

/**
 * Retorna o multiplicador de preço para o acabamento informado.
 * @param {string} acabamento
 * @returns {number}
 */
export function obterFatorAcabamento(acabamento) {
  if (!acabamento || typeof acabamento !== "string") return 1.0;
  return Object.prototype.hasOwnProperty.call(FATOR_ACABAMENTO, acabamento)
    ? FATOR_ACABAMENTO[acabamento]
    : 1.0;
}

/**
 * Retorna o fator multiplicador de desconto conforme a quantidade comprada.
 * @param {number} quantidade
 * @returns {number}
 */
export function fatorVolume(quantidade) {
  const qtd = Math.max(0, Math.floor(numeroSeguro(quantidade, 0)));
  if (qtd >= 500) return 0.58;
  if (qtd >= 200) return 0.64;
  if (qtd >= 100) return 0.70;
  if (qtd >= 50) return 0.80;
  if (qtd >= 25) return 0.88;
  if (qtd >= 10) return 0.92;
  return 1.0;
}

/**
 * Ajusta uma quantidade/lote desejada para um pacote válido do produto.
 * Quando o tamanho define `fixedPacks` (ex.: `barra-40cm-pinos` com [1, 5, 10, 25, 50]),
 * lotes maiores como 200 são ajustados para o maior pacote válido (50).
 *
 * @param {object} produto
 * @param {string} rotuloTamanho
 * @param {number} quantidadeDesejada
 * @returns {{ quantidade: number, ajustado: boolean, temLoteFixo: boolean, lotesDisponiveis: number[] }}
 */
export function ajustarLoteParaProduto(produto, rotuloTamanho, quantidadeDesejada) {
  const qtdNum = Math.max(1, Math.round(numeroSeguro(quantidadeDesejada, 1)));
  const tamanhoObj = buscarTamanhoDoProduto(produto, rotuloTamanho);
  const temLoteFixo = Boolean(
    tamanhoObj && Array.isArray(tamanhoObj.fixedPacks) && tamanhoObj.fixedPacks.length > 0
  );
  const lotesDisponiveis = obterLotesDoTamanho(produto, rotuloTamanho)
    .map((n) => Math.max(1, Math.round(numeroSeguro(n, 1))))
    .sort((a, b) => a - b);

  if (!temLoteFixo || lotesDisponiveis.length === 0) {
    return {
      quantidade: qtdNum,
      ajustado: false,
      temLoteFixo: false,
      lotesDisponiveis,
    };
  }

  // Escolhe o maior pacote válido menor ou igual à quantidade desejada;
  // se a quantidade for menor que o menor pacote, usa o menor pacote.
  let escolhido = lotesDisponiveis[0];
  for (const lote of lotesDisponiveis) {
    if (lote <= qtdNum) {
      escolhido = lote;
    }
  }

  return {
    quantidade: escolhido,
    ajustado: escolhido !== qtdNum,
    temLoteFixo: true,
    lotesDisponiveis,
  };
}

/**
 * Calcula o preço unitário e os subtotais (faixa min/max) de um item do catálogo.
 * Aceita tanto objeto `produto` quanto `produtoId`.
 *
 * @param {object} opcoes
 * @param {object} [opcoes.produto]
 * @param {string} [opcoes.produtoId]
 * @param {string} [opcoes.tamanho]
 * @param {string} [opcoes.acabamento]
 * @param {number} [opcoes.quantidade=1]
 * @param {boolean} [opcoes.respeitarFixedPacks=true]
 * @returns {{
 *   unitMin: number,
 *   unitMax: number,
 *   subtotalMin: number,
 *   subtotalMax: number,
 *   quantidadeEfetiva: number,
 *   fatorAcabamento: number,
 *   fatorVolume: number,
 *   descontoPercentual: number,
 *   loteAjustado: boolean
 * }}
 */
export function calcularPrecoUnitario({
  produto,
  produtoId,
  tamanho,
  acabamento,
  quantidade = 1,
  respeitarFixedPacks = true,
} = {}) {
  const prod = produto || buscarProdutoPorId(produtoId);
  const tamanhoObj = buscarTamanhoDoProduto(prod, tamanho);

  if (!prod || !tamanhoObj) {
    return {
      unitMin: 0,
      unitMax: 0,
      subtotalMin: 0,
      subtotalMax: 0,
      quantidadeEfetiva: 1,
      fatorAcabamento: 1,
      fatorVolume: 1,
      descontoPercentual: 0,
      loteAjustado: false,
    };
  }

  const qtdSolicitada = Math.max(1, Math.round(numeroSeguro(quantidade, 1)));
  const ajuste = respeitarFixedPacks
    ? ajustarLoteParaProduto(prod, tamanhoObj.label, qtdSolicitada)
    : { quantidade: qtdSolicitada, ajustado: false };

  const quantidadeEfetiva = ajuste.quantidade;
  const fatorAcab = obterFatorAcabamento(acabamento);
  const fatorVol = fatorVolume(quantidadeEfetiva);
  const descontoPercentual = Math.round((1 - fatorVol) * 100);

  const baseMin = numeroSeguro(tamanhoObj.min, 0);
  const baseMax = numeroSeguro(tamanhoObj.max, baseMin);

  const unitMin = Number((baseMin * fatorAcab * fatorVol).toFixed(2));
  const unitMax = Number((baseMax * fatorAcab * fatorVol).toFixed(2));
  const subtotalMin = Number((unitMin * quantidadeEfetiva).toFixed(2));
  const subtotalMax = Number((unitMax * quantidadeEfetiva).toFixed(2));

  return {
    unitMin,
    unitMax,
    subtotalMin,
    subtotalMax,
    quantidadeEfetiva,
    fatorAcabamento: fatorAcab,
    fatorVolume: fatorVol,
    descontoPercentual,
    loteAjustado: ajuste.ajustado,
  };
}

/**
 * Calcula a menor e a maior faixa unitária de um produto considerando todos os
 * seus tamanhos, para um acabamento e lote informados.
 *
 * @param {object} produto
 * @param {string} [acabamento]
 * @param {number} [quantidade=1]
 * @returns {{ min: number, max: number, quantidadeEfetiva: number, descontoPercentual: number }}
 */
export function calcularFaixaProduto(produto, acabamento, quantidade = 1) {
  if (!produto || !Array.isArray(produto.sizes) || produto.sizes.length === 0) {
    return { min: 0, max: 0, quantidadeEfetiva: 1, descontoPercentual: 0 };
  }

  let menor = Infinity;
  let maior = 0;
  let quantidadeEfetiva = Math.max(1, Math.round(numeroSeguro(quantidade, 1)));
  let descontoPercentual = 0;

  for (const tam of produto.sizes) {
    const calculo = calcularPrecoUnitario({
      produto,
      tamanho: tam.label,
      acabamento: acabamento || produto.finishes?.[0],
      quantidade,
      respeitarFixedPacks: true,
    });
    if (calculo.unitMin < menor) menor = calculo.unitMin;
    if (calculo.unitMax > maior) maior = calculo.unitMax;
    quantidadeEfetiva = calculo.quantidadeEfetiva;
    descontoPercentual = calculo.descontoPercentual;
  }

  return {
    min: Number.isFinite(menor) ? menor : 0,
    max: maior,
    quantidadeEfetiva,
    descontoPercentual,
  };
}

/**
 * Formata um valor numérico para moeda brasileira ("R$ 0,00").
 * Nunca retorna "NaN" ou "undefined".
 *
 * @param {number} valor
 * @returns {string}
 */
export function formatarMoedaBRL(valor) {
  const num = numeroSeguro(valor, 0);
  const negativo = num < 0;
  const absoluto = Math.abs(num);
  const [inteiro, decimais] = absoluto.toFixed(2).split(".");
  const inteiroFormatado = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negativo ? "-" : ""}R$ ${inteiroFormatado},${decimais}`;
}

/**
 * Retorna um resumo legível do desconto progressivo aplicado e do próximo degrau.
 *
 * @param {number} quantidade
 * @returns {{
 *   percentual: number,
 *   fator: number,
 *   textoCurto: string,
 *   textoCompleto: string,
 *   proximoDegrau: { minimo: number, descontoPercentual: number, faltam: number } | null
 * }}
 */
export function resumirDescontoProgressivo(quantidade) {
  const qtd = Math.max(1, Math.round(numeroSeguro(quantidade, 1)));
  const fator = fatorVolume(qtd);
  const percentual = Math.round((1 - fator) * 100);

  // Encontra o próximo degrau com maior desconto acima da quantidade atual
  const degrausCrescentes = [...DEGRAUS_VOLUME].sort((a, b) => a.minimo - b.minimo);
  const proximo = degrausCrescentes.find((d) => d.minimo > qtd) || null;

  const textoCurto = percentual > 0 ? `-${percentual}% atacado` : "Preço unitário";
  let textoCompleto =
    percentual > 0
      ? `${percentual}% de desconto progressivo aplicado (${qtd}+ un.)`
      : "Sem desconto de atacado (adicione a partir de 10 un. para economizar)";

  let proximoDegrau = null;
  if (proximo) {
    const faltam = proximo.minimo - qtd;
    proximoDegrau = {
      minimo: proximo.minimo,
      descontoPercentual: proximo.descontoPercentual,
      faltam,
    };
    if (percentual === 0) {
      textoCompleto = `A partir de ${proximo.minimo} un. você ganha ${proximo.descontoPercentual}% OFF`;
    }
  }

  return {
    percentual,
    fator,
    textoCurto,
    textoCompleto,
    proximoDegrau,
  };
}
