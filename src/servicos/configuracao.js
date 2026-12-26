// ============================================================================
// SERVIÇO DE CONFIGURAÇÃO E TEMA (config.js -> Aplicação)
// ----------------------------------------------------------------------------
// Lê `window.SITE_CONFIG` com fallbacks seguros, valida cores hexadecimais
// da paleta Petróleo & Terracota, aplica variáveis CSS no `:root` e preenche
// automaticamente os elementos HTML marcados com atributos `data-*`.
// ============================================================================

/**
 * Expressão regular exigida para validar códigos de cor hexadecimais.
 */
export const REGEX_COR_HEX = /^#[0-9a-fA-F]{3,8}$/;

/**
 * Mapeamento entre as chaves de `SITE_CONFIG.tema` e as variáveis CSS do `:root`.
 */
export const MAPA_VARIAVEIS_TEMA = {
  bg: "--bg",
  surface: "--surface",
  surfaceMuted: "--surface-muted",
  surfaceStage: "--surface-stage",
  ink: "--ink",
  inkSecondary: "--ink-secondary",
  inkTertiary: "--ink-tertiary",
  line: "--line",
  accent: "--accent",
  accentHover: "--accent-hover",
  accentSoft: "--accent-soft",
  accentText: "--accent-text",
  amber: "--amber",
  amberSoft: "--amber-soft",
  whatsapp: "--whatsapp",
  whatsappHover: "--whatsapp-hover",
};

/**
 * Valores padrão da Andrexpo caso `window.SITE_CONFIG` esteja ausente ou parcial.
 */
export const CONFIGURACAO_PADRAO = {
  nomeEmpresa: "Andrexpo",
  subtituloMarca: "Ganchos e Expositores • Itaquera, SP",
  whatsappNumero: "5511982051563",
  googleSheetsWebAppUrl: "",
  cidadeBase: "Itaquera — São Paulo, SP",
  regioesAtendidas:
    "Itaquera, Zona Leste, Centro de SP, Grande São Paulo e Litoral (Santos e região)",
  horarioAtendimento: "Segunda a Sábado, das 08h às 18h",
  tema: {
    bg: "#F6F4EF",
    surface: "#FFFFFF",
    surfaceMuted: "#ECE8DF",
    surfaceStage: "#F9F8F4",
    ink: "#18181B",
    inkSecondary: "#52525B",
    inkTertiary: "#71717A",
    line: "#E2DDD3",
    accent: "#0F766E",
    accentHover: "#115E59",
    accentSoft: "#E6F4F1",
    accentText: "#115E59",
    amber: "#C2410C",
    amberSoft: "#FFEDD5",
    whatsapp: "#15803D",
    whatsappHover: "#166534",
  },
};

function textoOuPadrao(valor, padrao) {
  if (typeof valor !== "string") return padrao;
  const limpo = valor.trim();
  return limpo.length > 0 ? limpo : padrao;
}

/**
 * Verifica se uma cor é um hexadecimal válido conforme o contrato.
 * @param {unknown} cor
 * @returns {boolean}
 */
export function ehHexValido(cor) {
  return typeof cor === "string" && REGEX_COR_HEX.test(cor.trim());
}

/**
 * Lê e normaliza a configuração do site (com fallback completo para Andrexpo).
 * @param {object} [origemBruta] Objeto opcional (útil para testes); padrão `window.SITE_CONFIG`.
 * @returns {object}
 */
export function obterConfiguracao(origemBruta) {
  const globalConfig =
    origemBruta !== undefined
      ? origemBruta
      : typeof window !== "undefined" && window.SITE_CONFIG
        ? window.SITE_CONFIG
        : {};

  const bruto = globalConfig && typeof globalConfig === "object" ? globalConfig : {};
  const temaBruto = bruto.tema && typeof bruto.tema === "object" ? bruto.tema : {};
  const temaSeguro = {};

  for (const chave of Object.keys(CONFIGURACAO_PADRAO.tema)) {
    const candidata = temaBruto[chave];
    temaSeguro[chave] = ehHexValido(candidata)
      ? candidata.trim()
      : CONFIGURACAO_PADRAO.tema[chave];
  }

  // `googleSheetsWebAppUrl` pode ser propositalmente "" (não usa fallback de URL)
  const urlPlanilha =
    typeof bruto.googleSheetsWebAppUrl === "string"
      ? bruto.googleSheetsWebAppUrl.trim()
      : CONFIGURACAO_PADRAO.googleSheetsWebAppUrl;

  return {
    nomeEmpresa: textoOuPadrao(bruto.nomeEmpresa, CONFIGURACAO_PADRAO.nomeEmpresa),
    subtituloMarca: textoOuPadrao(bruto.subtituloMarca, CONFIGURACAO_PADRAO.subtituloMarca),
    whatsappNumero: textoOuPadrao(bruto.whatsappNumero, CONFIGURACAO_PADRAO.whatsappNumero),
    googleSheetsWebAppUrl: urlPlanilha,
    cidadeBase: textoOuPadrao(bruto.cidadeBase, CONFIGURACAO_PADRAO.cidadeBase),
    regioesAtendidas: textoOuPadrao(
      bruto.regioesAtendidas,
      CONFIGURACAO_PADRAO.regioesAtendidas
    ),
    horarioAtendimento: textoOuPadrao(
      bruto.horarioAtendimento,
      CONFIGURACAO_PADRAO.horarioAtendimento
    ),
    tema: temaSeguro,
  };
}

/**
 * Formata o número de WhatsApp configurado (ex.: "5511982051563") para leitura humana.
 * @param {string} numeroBruto
 * @returns {string}
 */
export function formatarWhatsappExibicao(numeroBruto) {
  const digitos = String(numeroBruto || "").replace(/\D/g, "");
  const semPais =
    digitos.startsWith("55") && digitos.length >= 12 ? digitos.slice(2) : digitos;

  if (semPais.length === 11) {
    return `(${semPais.slice(0, 2)}) ${semPais.slice(2, 7)}-${semPais.slice(7)}`;
  }
  if (semPais.length === 10) {
    return `(${semPais.slice(0, 2)}) ${semPais.slice(2, 6)}-${semPais.slice(6)}`;
  }
  return digitos || "(11) 98205-1563";
}

/**
 * Aplica as 16 variáveis CSS da paleta no elemento raiz (`:root`).
 * @param {object} [config]
 * @param {HTMLElement} [elementoRaiz]
 * @returns {Record<string, string>} Mapa com as variáveis aplicadas
 */
export function aplicarTemaNoRoot(config, elementoRaiz) {
  const cfg = config || obterConfiguracao();
  const raiz =
    elementoRaiz ||
    (typeof document !== "undefined" ? document.documentElement : null);

  const aplicadas = {};
  for (const [chaveTema, varCss] of Object.entries(MAPA_VARIAVEIS_TEMA)) {
    const valor = ehHexValido(cfg.tema?.[chaveTema])
      ? cfg.tema[chaveTema].trim()
      : CONFIGURACAO_PADRAO.tema[chaveTema];
    aplicadas[varCss] = valor;
    if (raiz && raiz.style && typeof raiz.style.setProperty === "function") {
      raiz.style.setProperty(varCss, valor);
    }
  }
  return aplicadas;
}

/**
 * Preenche textos da interface marcados com atributos `data-*` a partir da configuração.
 * @param {object} [config]
 * @param {Document|HTMLElement} [raizDom]
 */
export function hidratarTextosConfiguracao(config, raizDom) {
  const cfg = config || obterConfiguracao();
  const raiz = raizDom || (typeof document !== "undefined" ? document : null);
  if (!raiz || typeof raiz.querySelectorAll !== "function") return;

  const preencher = (seletor, texto) => {
    raiz.querySelectorAll(seletor).forEach((el) => {
      el.textContent = texto;
    });
  };

  preencher("[data-empresa]", cfg.nomeEmpresa);
  preencher("[data-brand-name]", cfg.nomeEmpresa);
  preencher("[data-subtitulo]", cfg.subtituloMarca);
  preencher("[data-cidade-base]", cfg.cidadeBase);
  preencher("[data-regioes]", cfg.regioesAtendidas);
  preencher("[data-horario]", cfg.horarioAtendimento);
  preencher("[data-whatsapp-texto]", formatarWhatsappExibicao(cfg.whatsappNumero));
}

/**
 * Inicializa tema e textos da página em uma única chamada.
 * @param {object} [origemBruta]
 * @returns {object} Configuração normalizada
 */
export function inicializarConfiguracao(origemBruta) {
  const cfg = obterConfiguracao(origemBruta);
  aplicarTemaNoRoot(cfg);
  hidratarTextosConfiguracao(cfg);
  return cfg;
}
