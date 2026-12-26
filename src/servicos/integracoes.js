// ============================================================================
// INTEGRAÇÕES EXTERNAS: WHATSAPP & GOOGLE SHEETS
// ----------------------------------------------------------------------------
// Reúne formatação/validação de WhatsApp brasileiro, sanitização contra
// injeção de fórmulas em planilha (`sanitizeSheetCell`), geração de link e
// texto para WhatsApp, montagem do payload exato de 8 chaves e envio `POST`
// com `mode: "no-cors"` para o Google Apps Script.
// ============================================================================

import { obterConfiguracao } from "./configuracao.js";
import { formatarMoedaBRL } from "./precos.js";

export const TEXTO_LISTA_VAZIA_PADRAO =
  "Cotação Andrexpo sem itens pré-selecionados (atendimento direto)";

export const TIMEOUT_ENVIO_PLANILHA_MS = 7000;

/**
 * Extrai apenas os dígitos nacionais (10 ou 11) de um telefone brasileiro,
 * removendo código de país `55` quando informado.
 * @param {string} valor
 * @returns {string}
 */
export function extrairDigitosWhatsapp(valor) {
  let digitos = String(valor || "").replace(/\D/g, "");
  if (digitos.startsWith("55") && (digitos.length === 12 || digitos.length === 13)) {
    digitos = digitos.slice(2);
  }
  return digitos.slice(0, 11);
}

/**
 * Aplica máscara brasileira de WhatsApp: `(XX) XXXXX-XXXX` ou `(XX) XXXX-XXXX`.
 * @param {string} valor
 * @returns {string}
 */
export function formatarMascaraWhatsapp(valor) {
  const digitos = extrairDigitosWhatsapp(valor);
  if (digitos.length === 0) return "";
  if (digitos.length <= 2) return `(${digitos}`;
  if (digitos.length <= 6) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  }
  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7, 11)}`;
}

/**
 * Valida se o número de WhatsApp é um telefone brasileiro válido:
 * - 10 ou 11 dígitos após remover `55` opcional
 * - DDD válido (`[1-9]{2}`)
 * - Não pode ser composto apenas por dígitos repetidos
 *
 * @param {string} valor
 * @returns {boolean}
 */
export function validarWhatsappBrasileiro(valor) {
  const digitos = extrairDigitosWhatsapp(valor);
  if (digitos.length !== 10 && digitos.length !== 11) return false;
  if (!/^[1-9]{2}/.test(digitos)) return false;
  if (/^(\d)\1+$/.test(digitos)) return false;
  return true;
}

/**
 * Normaliza o número de destino para o padrão `https://wa.me/55...`.
 * Retorna string vazia caso o número configurado seja inválido.
 * @param {string} numeroDestino
 * @returns {string}
 */
export function normalizarWhatsappDestino(numeroDestino) {
  const digitos = String(numeroDestino || "").replace(/\D/g, "");
  if (!digitos) return "";

  const nacional = extrairDigitosWhatsapp(digitos);
  if (!validarWhatsappBrasileiro(nacional)) return "";

  return `55${nacional}`;
}

/**
 * Sanitiza um texto antes de gravar em célula do Google Sheets para impedir
 * injeção de fórmulas (`=`, `+`, `-`, `@`, `\t`, `\r` após eventuais espaços).
 *
 * @param {unknown} valor
 * @returns {string}
 */
export function sanitizeSheetCell(valor) {
  if (valor === null || valor === undefined) return "";
  const textoBruto = String(valor);
  const textoLimpo = textoBruto.trim();
  if (!textoLimpo) return "";

  if (/^[ \u00A0]*[=+\-@\t\r]/.test(textoBruto)) {
    return `'${textoLimpo}`;
  }
  return textoLimpo;
}

/**
 * Gera a string resumida dos itens no formato `"Qtdx Nome (Medida · Acabamento) | ..."`.
 * Quando a lista está vazia (`totalItens === 0`), retorna descrição padrão legível.
 *
 * @param {object[]} itens
 * @returns {string}
 */
export function gerarItensResumo(itens) {
  if (!Array.isArray(itens) || itens.length === 0) {
    return TEXTO_LISTA_VAZIA_PADRAO;
  }

  const partes = itens
    .filter((item) => item && Number(item.qty) > 0)
    .map((item) => {
      const qtd = Math.floor(Number(item.qty) || 1);
      const nome = item.productName || item.productId || "Produto";
      const medida = item.size || "Padrão";
      const acabamento = item.finish || "Padrão";
      return `${qtd}x ${nome} (${medida} · ${acabamento})`;
    });

  return partes.length > 0 ? partes.join(" | ") : TEXTO_LISTA_VAZIA_PADRAO;
}

/**
 * Calcula o total de peças de uma lista de itens.
 * @param {object[]} itens
 * @returns {number}
 */
function calcularTotalPecas(itens) {
  if (!Array.isArray(itens) || itens.length === 0) return 0;
  return itens.reduce((soma, item) => {
    const qtd = Number(item?.qty);
    return soma + (Number.isFinite(qtd) && qtd > 0 ? Math.floor(qtd) : 0);
  }, 0);
}

/**
 * Monta o payload JSON com as 8 chaves exatas esperadas pelo `google-apps-script.gs`.
 *
 * @param {object} dadosCliente
 * @param {object[]} itens
 * @returns {{
 *   nome: string,
 *   whatsapp: string,
 *   cidade: string,
 *   segmento: string,
 *   tipoServico: string,
 *   itensResumo: string,
 *   observacoes: string,
 *   totalItens: number
 * }}
 */
export function montarPayloadPlanilha(dadosCliente = {}, itens = []) {
  const totalItens = calcularTotalPecas(itens);
  const whatsappMascarado = formatarMascaraWhatsapp(dadosCliente.whatsapp || "");
  const itensResumo = totalItens > 0 ? gerarItensResumo(itens) : TEXTO_LISTA_VAZIA_PADRAO;

  return {
    nome: sanitizeSheetCell(dadosCliente.nome || ""),
    whatsapp: sanitizeSheetCell(whatsappMascarado || dadosCliente.whatsapp || ""),
    cidade: sanitizeSheetCell(dadosCliente.cidade || ""),
    segmento: sanitizeSheetCell(dadosCliente.segmento || ""),
    tipoServico: sanitizeSheetCell(dadosCliente.tipoServico || ""),
    itensResumo: sanitizeSheetCell(itensResumo),
    observacoes: sanitizeSheetCell(dadosCliente.observacoes || ""),
    totalItens,
  };
}

/**
 * Monta a mensagem completa e organizada em pt-BR para envio via WhatsApp.
 *
 * @param {object} dadosCliente
 * @param {object[]} itens
 * @param {object} [totais]
 * @param {object} [config]
 * @returns {string}
 */
export function gerarTextoWhatsapp(dadosCliente = {}, itens = [], totais = null, config = null) {
  const cfg = config || obterConfiguracao();
  const totalPecas = calcularTotalPecas(itens);
  const mascaraZap = formatarMascaraWhatsapp(dadosCliente.whatsapp || "") || dadosCliente.whatsapp || "";

  const linhas = [
    `Olá, *${cfg.nomeEmpresa}*! Gostaria de solicitar um orçamento:`,
    "",
    `*Cliente:* ${String(dadosCliente.nome || "").trim()}`,
    `*WhatsApp:* ${String(mascaraZap).trim()}`,
    `*Cidade/Bairro:* ${String(dadosCliente.cidade || "").trim()}`,
    `*Segmento da loja:* ${String(dadosCliente.segmento || "").trim()}`,
    `*Tipo de pedido:* ${String(dadosCliente.tipoServico || "").trim()}`,
    "",
  ];

  if (totalPecas > 0 && Array.isArray(itens)) {
    linhas.push(`*Itens do pedido (${totalPecas} un.):*`);
    for (const item of itens) {
      const qtd = Math.floor(Number(item.qty) || 1);
      linhas.push(
        `• ${qtd}x ${item.productName || item.productId} — ${item.size} · ${item.finish}`
      );
    }

    if (totais && Number.isFinite(totais.totalMin) && Number.isFinite(totais.totalMax)) {
      linhas.push("");
      linhas.push(
        `*Estimativa de referência:* ${formatarMoedaBRL(totais.totalMin)} a ${formatarMoedaBRL(totais.totalMax)}`
      );
    }
  } else {
    linhas.push(`*Itens:* ${TEXTO_LISTA_VAZIA_PADRAO}`);
  }

  const obs = String(dadosCliente.observacoes || "").trim();
  if (obs) {
    linhas.push("");
    linhas.push(`*Observações:* ${obs}`);
  }

  return linhas.join("\n");
}

/**
 * Gera a URL `https://wa.me/...` pronta para abrir no celular ou WhatsApp Web.
 * Retorna string vazia se `numeroDestino` for inválido.
 *
 * @param {string} numeroDestino
 * @param {string} textoResumo
 * @returns {string}
 */
export function gerarLinkWhatsapp(numeroDestino, textoResumo) {
  const numeroLimpo = normalizarWhatsappDestino(numeroDestino);
  if (!numeroLimpo) return "";
  return `https://wa.me/${numeroLimpo}?text=${encodeURIComponent(String(textoResumo || ""))}`;
}

/**
 * Envia o payload do orçamento para o Web App do Google Apps Script.
 * - Pula silenciosamente sem erro se `urlWebApp` estiver vazio ou inválido.
 * - Usa `POST`, `mode: "no-cors"` e `Content-Type: text/plain;charset=utf-8`.
 * - Aplica timeout de 7 segundos com `AbortController`.
 *
 * @param {object} payload
 * @param {string} [urlWebApp]
 * @param {{ timeoutMs?: number, fetchImpl?: typeof fetch }} [opcoes]
 * @returns {Promise<{ enviado: boolean, ignorado: boolean, motivo?: string, erro?: string }>}
 */
export async function enviarOrcamentoPlanilha(payload, urlWebApp, opcoes = {}) {
  const urlFinal = typeof urlWebApp === "string" ? urlWebApp.trim() : "";

  if (!/^https?:\/\/\S+/i.test(urlFinal)) {
    return {
      enviado: false,
      ignorado: true,
      motivo: "URL do Google Sheets não configurada ou inválida.",
    };
  }

  const fetchFn = opcoes.fetchImpl || globalThis.fetch;
  if (typeof fetchFn !== "function") {
    return {
      enviado: false,
      ignorado: true,
      motivo: "API fetch indisponível neste ambiente.",
    };
  }

  const timeoutMs =
    Number.isFinite(opcoes.timeoutMs) && opcoes.timeoutMs > 0
      ? opcoes.timeoutMs
      : TIMEOUT_ENVIO_PLANILHA_MS;

  const controller = new AbortController();
  const temporizador = setTimeout(() => controller.abort(), timeoutMs);

  try {
    await fetchFn(urlFinal, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    return { enviado: true, ignorado: false };
  } catch (erro) {
    return {
      enviado: false,
      ignorado: false,
      erro: erro?.name === "AbortError" ? "Tempo limite excedido (7s)." : String(erro),
    };
  } finally {
    clearTimeout(temporizador);
  }
}
