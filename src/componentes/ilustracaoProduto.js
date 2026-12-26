// ============================================================================
// MOTOR DE ILUSTRAÇÕES SVG SOB MEDIDA (ANDREXPO)
// ----------------------------------------------------------------------------
// Gera ilustrações vetoriais fiéis à geometria real dos produtos Andrexpo:
// - Painel Canaletado (chapa traseira com furo + dobra em L + haste 5–30cm)
// - Gancho para Régua (dobra em U invertido apoiada sobre barra horizontal)
// - Barra Expositora 40cm (barra branca + 12 pinos pretos + ponteira preta)
// - Modelos especializados (duplo c/ etiqueta, reforçado 6mm, RT, cascata,
//   trava Stop Lock / chave neodímio e ponteira PVC / porta-etiqueta cristal).
//
// Cada chamada gera um prefixo de ID único (`grad-${uid}`) para evitar qualquer
// colisão de gradientes SVG quando vários produtos estão na mesma tela.
// ============================================================================

let contadorSvg = 0;

/**
 * Escapa caracteres especiais HTML/XML para evitar injeção em atributos ou nós SVG.
 * @param {unknown} texto
 * @returns {string}
 */
function escaparHtml(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Extrai a medida numérica em centímetros de rótulos como "15cm" ou "8 Esferas (35cm)".
 * @param {string} sizeLabel
 * @param {number} [padrao=15]
 * @returns {number}
 */
export function extrairCentimetros(sizeLabel, padrao = 15) {
  const texto = String(sizeLabel || "");
  const match = texto.match(/(\d+(?:[.,]\d+)?)\s*cm/i);
  if (!match) return padrao;
  const num = Number(match[1].replace(",", "."));
  return Number.isFinite(num) && num > 0 ? num : padrao;
}

/**
 * Converte medida de 5cm..30cm em comprimento proporcional da haste em pixels.
 * @param {number} cm
 * @returns {number}
 */
function calcularComprimentoHastePx(cm) {
  const limitado = Math.max(5, Math.min(35, cm));
  // 5cm -> 34px, 15cm -> 76px, 30cm -> 139px
  return Math.round(34 + ((limitado - 5) / 25) * 105);
}

/**
 * Retorna cores e definições de gradiente conforme o acabamento selecionado.
 * @param {string} finish
 * @param {string} uid
 */
function obterEstiloAcabamento(finish, uid) {
  const chave = String(finish || "Zincado").toLowerCase();

  if (chave.includes("cromado")) {
    return {
      nome: "Cromado",
      fillId: `url(#grad-chapa-${uid})`,
      stroke: "#27272A",
      hasteStroke: `url(#grad-haste-${uid})`,
      hasteBorda: "#3F3F46",
      brilho: "#FFFFFF",
      defs: `
        <linearGradient id="grad-chapa-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF" />
          <stop offset="28%" stop-color="#71717A" />
          <stop offset="52%" stop-color="#F8FAFC" />
          <stop offset="76%" stop-color="#3F3F46" />
          <stop offset="100%" stop-color="#E4E4E7" />
        </linearGradient>
        <linearGradient id="grad-haste-${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF" />
          <stop offset="35%" stop-color="#A1A1AA" />
          <stop offset="65%" stop-color="#3F3F46" />
          <stop offset="100%" stop-color="#F4F4F5" />
        </linearGradient>
      `,
    };
  }

  if (chave.includes("branco")) {
    return {
      nome: "Branco",
      fillId: `url(#grad-chapa-${uid})`,
      stroke: "#94A3B8",
      hasteStroke: `url(#grad-haste-${uid})`,
      hasteBorda: "#94A3B8",
      brilho: "#FFFFFF",
      defs: `
        <linearGradient id="grad-chapa-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF" />
          <stop offset="65%" stop-color="#F8FAFC" />
          <stop offset="100%" stop-color="#E2E8F0" />
        </linearGradient>
        <linearGradient id="grad-haste-${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF" />
          <stop offset="55%" stop-color="#F1F5F9" />
          <stop offset="100%" stop-color="#CBD5E1" />
        </linearGradient>
      `,
    };
  }

  if (chave.includes("preto")) {
    return {
      nome: "Preto",
      fillId: `url(#grad-chapa-${uid})`,
      stroke: "#09090B",
      hasteStroke: `url(#grad-haste-${uid})`,
      hasteBorda: "#18181B",
      brilho: "#52525B",
      defs: `
        <linearGradient id="grad-chapa-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#3F3F46" />
          <stop offset="55%" stop-color="#18181B" />
          <stop offset="100%" stop-color="#09090B" />
        </linearGradient>
        <linearGradient id="grad-haste-${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#52525B" />
          <stop offset="50%" stop-color="#27272A" />
          <stop offset="100%" stop-color="#09090B" />
        </linearGradient>
      `,
    };
  }

  if (chave.includes("vermelho")) {
    return {
      nome: "Vermelho",
      fillId: `url(#grad-chapa-${uid})`,
      stroke: "#7F1D1D",
      hasteStroke: `url(#grad-haste-${uid})`,
      hasteBorda: "#991B1B",
      brilho: "#FCA5A5",
      defs: `
        <linearGradient id="grad-chapa-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#F87171" />
          <stop offset="50%" stop-color="#DC2626" />
          <stop offset="100%" stop-color="#991B1B" />
        </linearGradient>
        <linearGradient id="grad-haste-${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#EF4444" />
          <stop offset="100%" stop-color="#B91C1C" />
        </linearGradient>
      `,
    };
  }

  if (chave.includes("transparente")) {
    return {
      nome: "Transparente",
      fillId: `url(#grad-chapa-${uid})`,
      stroke: "#0284C7",
      hasteStroke: `url(#grad-haste-${uid})`,
      hasteBorda: "#38BDF8",
      brilho: "#FFFFFF",
      defs: `
        <linearGradient id="grad-chapa-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#E0F2FE" stop-opacity="0.85" />
          <stop offset="100%" stop-color="#BAE6FD" stop-opacity="0.45" />
        </linearGradient>
        <linearGradient id="grad-haste-${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#E0F2FE" stop-opacity="0.9" />
          <stop offset="100%" stop-color="#7DD3FC" stop-opacity="0.6" />
        </linearGradient>
      `,
    };
  }

  // Padrão: Zincado (metálico acetinado frio)
  return {
    nome: "Zincado",
    fillId: `url(#grad-chapa-${uid})`,
    stroke: "#475569",
    hasteStroke: `url(#grad-haste-${uid})`,
    hasteBorda: "#64748B",
    brilho: "#F8FAFC",
    defs: `
      <linearGradient id="grad-chapa-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#E2E8F0" />
        <stop offset="50%" stop-color="#94A3B8" />
        <stop offset="100%" stop-color="#CBD5E1" />
      </linearGradient>
      <linearGradient id="grad-haste-${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#F1F5F9" />
        <stop offset="50%" stop-color="#94A3B8" />
        <stop offset="100%" stop-color="#CBD5E1" />
      </linearGradient>
    `,
  };
}

/**
 * Desenha uma linha de cota técnica abaixo da haste.
 */
function renderizarCota(xInicio, xFim, yLinha, texto) {
  const meio = Math.round((xInicio + xFim) / 2);
  return `
    <g class="svg-cota" aria-hidden="true">
      <line x1="${xInicio}" y1="${yLinha - 4}" x2="${xInicio}" y2="${yLinha + 4}" stroke="#71717A" stroke-width="1.1" />
      <line x1="${xFim}" y1="${yLinha - 4}" x2="${xFim}" y2="${yLinha + 4}" stroke="#71717A" stroke-width="1.1" />
      <line x1="${xInicio}" y1="${yLinha}" x2="${xFim}" y2="${yLinha}" stroke="#71717A" stroke-width="1.1" stroke-dasharray="2 2" />
      <rect x="${meio - 20}" y="${yLinha - 8}" width="40" height="15" rx="4" fill="#FFFFFF" stroke="#E2DDD3" stroke-width="1" />
      <text x="${meio}" y="${yLinha + 3}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600" fill="#18181B">${escaparHtml(texto)}</text>
    </g>
  `;
}

/**
 * Renderiza a haste com contorno + preenchimento metálico/epóxi e ponta levantada (~35°).
 */
function desenharHasteComPonta({ xInicio, yHaste, comprimentoPx, espessura = 4.2, estilo, comCota = false, textoCota = "" }) {
  const xFim = xInicio + comprimentoPx;
  const xPonta = xFim + 11;
  const yPonta = yHaste - 9;
  const caminho = `M ${xInicio} ${yHaste} L ${xFim} ${yHaste} L ${xPonta} ${yPonta}`;

  return `
    <g data-haste-grupo="true">
      <!-- Sombra sutil projetada -->
      <path d="M ${xInicio} ${yHaste + 3} L ${xFim} ${yHaste + 3} L ${xPonta} ${yPonta + 3}" fill="none" stroke="rgba(24,24,27,0.08)" stroke-width="${espessura}" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Borda externa do arame -->
      <path d="${caminho}" fill="none" stroke="${estilo.hasteBorda}" stroke-width="${espessura + 1.8}" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Corpo do arame com gradiente do acabamento -->
      <path data-comprimento-haste="${comprimentoPx}" d="${caminho}" fill="none" stroke="${estilo.hasteStroke}" stroke-width="${espessura}" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Filete de brilho superior -->
      <path d="M ${xInicio + 2} ${yHaste - espessura * 0.25} L ${xFim - 1} ${yHaste - espessura * 0.25}" fill="none" stroke="${estilo.brilho}" stroke-width="0.9" stroke-opacity="0.7" stroke-linecap="round" />
      ${comCota ? renderizarCota(xInicio, xPonta, 98, textoCota) : ""}
    </g>
  `;
}

/**
 * Renderiza Gancho para Painel Canaletado (chapa vertical com furo circular e dobra em L).
 */
function renderizarSlatwall(estilo, sizeLabel, mostrarCota, reforcado = false) {
  const cm = extrairCentimetros(sizeLabel, 15);
  const compPx = calcularComprimentoHastePx(cm);
  const espessura = reforcado ? 6.2 : 4.2;

  return `
    <!-- Indicação sutil da canaleta MDF do painel -->
    <g opacity="0.55" aria-hidden="true">
      <rect x="20" y="18" width="13" height="84" rx="2" fill="#ECE8DF" stroke="#D6D0C4" stroke-width="1" />
      <path d="M 33 26 H 25 V 37 H 33" fill="#D6D0C4" />
    </g>

    <!-- Chapa traseira com dobra superior em L para encaixe na canaleta -->
    <path
      data-perfil="L"
      d="M 27 28 L 41 28 Q 44 28 44 31 L 44 77 Q 44 79 41 79 L 36 79 Q 34 79 34 77 L 34 35 L 27 35 Q 25 35 25 31.5 Q 25 28 27 28 Z"
      fill="${estilo.fillId}"
      stroke="${estilo.stroke}"
      stroke-width="1.35"
      stroke-linejoin="round"
    />
    <!-- Furo superior circular de fixação/estampo -->
    <circle cx="39" cy="40" r="2.2" fill="#F9F8F4" stroke="${estilo.stroke}" stroke-width="1" />

    ${
      reforcado
        ? `<polygon points="44,50 56,50 44,63" fill="${estilo.fillId}" stroke="${estilo.stroke}" stroke-width="1.1" />`
        : ""
    }

    <!-- Cordão de solda frontal vertical -->
    <rect x="43" y="45" width="4.5" height="22" rx="2" fill="${estilo.fillId}" stroke="${estilo.stroke}" stroke-width="1.1" />

    ${desenharHasteComPonta({
      xInicio: 46,
      yHaste: 50,
      comprimentoPx: compPx,
      espessura,
      estilo,
      comCota: mostrarCota,
      textoCota: sizeLabel,
    })}
  `;
}

/**
 * Renderiza Gancho para Régua (chapa com dobra em U invertido apoiada sobre barra horizontal).
 */
function renderizarRegua(estilo, sizeLabel, mostrarCota) {
  const cm = extrairCentimetros(sizeLabel, 15);
  const compPx = calcularComprimentoHastePx(cm);

  return `
    <!-- Barra/régua horizontal de apoio onde o gancho em U encaixa por cima -->
    <g aria-hidden="true">
      <rect x="14" y="31" width="46" height="13" rx="2.5" fill="#CBD5E1" stroke="#64748B" stroke-width="1.2" />
      <line x1="16" y1="34" x2="58" y2="34" stroke="#F8FAFC" stroke-width="1" />
    </g>

    <!-- Dobra traseira em U invertido abraçando a barra horizontal -->
    <path
      data-perfil="U"
      d="M 22 46 L 22 26 Q 22 22 26 22 L 45 22 Q 49 22 49 26 L 49 74 Q 49 77 46 77 L 42 77 Q 39 77 39 74 L 39 30 L 29 30 L 29 46 Q 29 48 25.5 48 Q 22 48 22 46 Z"
      fill="${estilo.fillId}"
      stroke="${estilo.stroke}"
      stroke-width="1.35"
      stroke-linejoin="round"
    />

    <!-- Solda vertical na face dianteira da régua -->
    <rect x="48" y="45" width="4.5" height="21" rx="2" fill="${estilo.fillId}" stroke="${estilo.stroke}" stroke-width="1.1" />

    ${desenharHasteComPonta({
      xInicio: 51,
      yHaste: 50,
      comprimentoPx: compPx,
      espessura: 4.2,
      estilo,
      comCota: mostrarCota,
      textoCota: sizeLabel,
    })}
  `;
}

/**
 * Renderiza Barra Expositora 40cm Branca com exatamente 12 Pinos Pretos e ponteira preta.
 */
function renderizarBarraPinos(mostrarCota) {
  const pinos = [];
  const xPrimeiro = 31;
  const passo = 13;
  for (let i = 1; i <= 12; i += 1) {
    const cx = xPrimeiro + (i - 1) * passo;
    pinos.push(
      `<rect data-pino="${i}" x="${cx - 2.4}" y="35" width="4.8" height="19" rx="2.4" fill="#18181B" stroke="#09090B" stroke-width="0.6" />`
    );
  }

  return `
    <!-- Sombra suave da barra -->
    <rect x="20" y="61" width="176" height="14" rx="6" fill="rgba(24,24,27,0.08)" />

    <!-- Trilho preto superior dos pinos -->
    <rect x="24" y="51" width="160" height="7" rx="2" fill="#27272A" />

    <!-- Exatamente 12 pinos pretos espaçados -->
    <g data-grupo-pinos="12">
      ${pinos.join("")}
    </g>

    <!-- Barra horizontal branca de 40cm -->
    <rect x="18" y="56" width="168" height="16" rx="4" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.4" />
    <line x1="22" y1="60" x2="182" y2="60" stroke="#F1F5F9" stroke-width="1.6" />

    <!-- Ponteira preta arredondada na extremidade direita -->
    <path d="M 184 55 H 193 Q 200 55 200 64 Q 200 73 193 73 H 184 Z" fill="#18181B" stroke="#09090B" stroke-width="1.2" />

    ${mostrarCota ? renderizarCota(18, 200, 96, "40cm") : ""}
  `;
}

/**
 * Renderiza Gancho Duplo com Porta-Preço superior.
 */
function renderizarDuploEtiqueta(estilo, sizeLabel, mostrarCota) {
  const cm = extrairCentimetros(sizeLabel, 15);
  const compPx = calcularComprimentoHastePx(cm);
  const xFim = 46 + compPx;

  return `
    <!-- Chapa traseira em L -->
    <path
      data-perfil="L"
      d="M 27 28 L 41 28 Q 44 28 44 31 L 44 79 Q 44 81 41 81 L 36 81 Q 34 81 34 79 L 34 35 L 27 35 Q 25 35 25 31.5 Q 25 28 27 28 Z"
      fill="${estilo.fillId}"
      stroke="${estilo.stroke}"
      stroke-width="1.35"
    />
    <circle cx="39" cy="40" r="2.2" fill="#F9F8F4" stroke="${estilo.stroke}" stroke-width="1" />
    <rect x="43" y="45" width="4.5" height="24" rx="2" fill="${estilo.fillId}" stroke="${estilo.stroke}" stroke-width="1.1" />

    <!-- Haste superior (porta-preço) -->
    <path d="M 46 47 L ${xFim - 4} 47" fill="none" stroke="${estilo.hasteBorda}" stroke-width="4.6" stroke-linecap="round" />
    <path data-comprimento-haste="${compPx}" d="M 46 47 L ${xFim - 4} 47" fill="none" stroke="${estilo.hasteStroke}" stroke-width="3.2" stroke-linecap="round" />

    <!-- Haste inferior (produto) com ponta levantada -->
    <path d="M 46 63 L ${xFim} 63 L ${xFim + 9} 55" fill="none" stroke="${estilo.hasteBorda}" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M 46 63 L ${xFim} 63 L ${xFim + 9} 55" fill="none" stroke="${estilo.hasteStroke}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" />

    <!-- Visor cristal porta-preço 4x6 na ponta superior -->
    <g transform="translate(${xFim - 14}, 25)">
      <rect x="0" y="0" width="28" height="20" rx="3" fill="#FFFFFF" stroke="#0F766E" stroke-width="1.4" />
      <rect x="3" y="3" width="22" height="5" rx="1.5" fill="#E6F4F1" />
      <text x="14" y="15.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="600" fill="#115E59">R$ --</text>
    </g>

    ${mostrarCota ? renderizarCota(46, xFim + 9, 98, sizeLabel) : ""}
  `;
}

/**
 * Renderiza Gancho RT Reto / Inclinado (tubo quadrado com pinos de cabide).
 */
function renderizarRT(estilo, sizeLabel, mostrarCota) {
  const inclinado = /inclinado/i.test(sizeLabel);
  const cm = extrairCentimetros(sizeLabel, 30);
  const xInicio = 46;
  const xFim = cm >= 40 ? 186 : 162;
  const yInicio = 44;
  const yFim = inclinado ? 82 : 44;

  const pinos = [];
  if (inclinado) {
    const qtdPinos = /8\s*pinos/i.test(sizeLabel) ? 8 : 6;
    for (let i = 1; i <= qtdPinos; i += 1) {
      const t = i / (qtdPinos + 1);
      const px = xInicio + 8 + t * (xFim - xInicio - 16);
      const py = yInicio + t * (yFim - yInicio);
      pinos.push(`<circle cx="${px.toFixed(1)}" cy="${(py - 5).toFixed(1)}" r="2.7" fill="${estilo.fillId}" stroke="${estilo.stroke}" stroke-width="1" />`);
    }
  }

  return `
    <!-- Chapa de fixação do RT -->
    <rect x="30" y="24" width="16" height="48" rx="3" fill="${estilo.fillId}" stroke="${estilo.stroke}" stroke-width="1.35" />
    <circle cx="38" cy="33" r="2.2" fill="#F9F8F4" stroke="${estilo.stroke}" stroke-width="1" />

    <!-- Tubo quadrado RT -->
    <line x1="${xInicio}" y1="${yInicio}" x2="${xFim}" y2="${yFim}" stroke="${estilo.stroke}" stroke-width="11" stroke-linecap="round" />
    <line x1="${xInicio}" y1="${yInicio}" x2="${xFim}" y2="${yFim}" stroke="${estilo.hasteStroke}" stroke-width="8.5" stroke-linecap="round" />

    ${pinos.join("")}

    <!-- Batente na ponta -->
    <circle cx="${xFim}" cy="${yFim - 6}" r="4" fill="${estilo.fillId}" stroke="${estilo.stroke}" stroke-width="1.2" />

    ${mostrarCota ? renderizarCota(xInicio, xFim, 102, `${cm}cm`) : ""}
  `;
}

/**
 * Renderiza Gancho Cascata com 6, 8 ou 10 esferas.
 */
function renderizarCascata(estilo, sizeLabel, mostrarCota) {
  const matchEsferas = String(sizeLabel || "").match(/(\d+)\s*esfera/i);
  const qtdEsferas = matchEsferas ? Math.min(10, Math.max(4, Number(matchEsferas[1]))) : 8;
  const xInicio = 44;
  const yInicio = 34;
  const xFim = 182;
  const yFim = 84;

  const esferas = [];
  for (let i = 0; i < qtdEsferas; i += 1) {
    const t = (i + 0.7) / (qtdEsferas + 0.4);
    const cx = xInicio + t * (xFim - xInicio);
    const cy = yInicio + t * (yFim - yInicio) - 5;
    esferas.push(
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.6" fill="${estilo.fillId}" stroke="${estilo.stroke}" stroke-width="1.1" />`
    );
  }

  return `
    <rect x="28" y="20" width="16" height="44" rx="3" fill="${estilo.fillId}" stroke="${estilo.stroke}" stroke-width="1.35" />
    <circle cx="36" cy="29" r="2.2" fill="#F9F8F4" stroke="${estilo.stroke}" stroke-width="1" />
    <line x1="${xInicio}" y1="${yInicio}" x2="${xFim}" y2="${yFim}" stroke="${estilo.stroke}" stroke-width="8.5" stroke-linecap="round" />
    <line x1="${xInicio}" y1="${yInicio}" x2="${xFim}" y2="${yFim}" stroke="${estilo.hasteStroke}" stroke-width="6.2" stroke-linecap="round" />
    ${esferas.join("")}
    ${mostrarCota ? renderizarCota(xInicio, xFim, 102, `${qtdEsferas} esf.`) : ""}
  `;
}

/**
 * Renderiza Trava Stop Lock ou Chave Magnética Neodímio.
 */
function renderizarStopLock(estilo, sizeLabel) {
  if (/chave/i.test(sizeLabel)) {
    return `
      <!-- Chave Magnética Neodímio -->
      <g>
        <rect x="76" y="26" width="68" height="22" rx="11" fill="#18181B" stroke="#09090B" stroke-width="1.5" />
        <rect x="94" y="48" width="32" height="34" rx="4" fill="#3F3F46" stroke="#18181B" stroke-width="1.4" />
        <rect x="98" y="82" width="24" height="14" rx="3" fill="#CBD5E1" stroke="#475569" stroke-width="1.4" />
        <text x="110" y="40" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="600" fill="#F8FAFC">NEODÍMIO</text>
      </g>
    `;
  }

  const reforcado = /6\s*mm/i.test(sizeLabel);
  return `
    <!-- Haste de referência -->
    <path d="M 38 64 H 146 L 160 52" fill="none" stroke="#94A3B8" stroke-width="${reforcado ? 6.5 : 4.5}" stroke-linecap="round" stroke-linejoin="round" />
    <!-- Bloco Stop Lock encaixado na ponta -->
    <rect x="112" y="43" width="30" height="40" rx="6" fill="${estilo.fillId}" stroke="${estilo.stroke}" stroke-width="1.5" />
    <circle cx="127" cy="64" r="6" fill="#FFFFFF" stroke="${estilo.stroke}" stroke-width="1.2" />
    <circle cx="127" cy="64" r="2.2" fill="${estilo.stroke}" />
    <rect x="117" y="47" width="20" height="4" rx="2" fill="rgba(255,255,255,0.45)" />
  `;
}

/**
 * Renderiza Ponteira PVC ou Porta-Etiqueta Cristal 4x6.
 */
function renderizarPonteira(estilo, sizeLabel) {
  if (/etiqueta|cristal/i.test(sizeLabel)) {
    return `
      <!-- Porta-Etiqueta Cristal 4x6 -->
      <g>
        <rect x="64" y="26" width="92" height="62" rx="6" fill="#E0F2FE" fill-opacity="0.7" stroke="#0284C7" stroke-width="1.6" />
        <rect x="72" y="34" width="76" height="46" rx="3" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1" />
        <rect x="78" y="41" width="44" height="7" rx="2" fill="#ECE8DF" />
        <text x="110" y="67" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" font-weight="600" fill="#0F766E">4 × 6 cm</text>
      </g>
    `;
  }

  const grosso = /6\s*mm/i.test(sizeLabel);
  return `
    <!-- Ponta do gancho ampliada + ponteira PVC -->
    <path d="M 38 72 H 126 L 146 54" fill="none" stroke="#94A3B8" stroke-width="${grosso ? 7 : 5}" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M 128 70 L 154 47" fill="none" stroke="${estilo.stroke}" stroke-width="${grosso ? 14 : 11}" stroke-linecap="round" />
    <path d="M 128 70 L 154 47" fill="none" stroke="${estilo.fillId}" stroke-width="${grosso ? 11.5 : 8.5}" stroke-linecap="round" />
    <text x="110" y="102" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600" fill="#52525B">${grosso ? "Ø 6mm" : "Ø 4–5mm"}</text>
  `;
}

/**
 * Gera uma string SVG completa e responsiva para qualquer produto da Andrexpo.
 *
 * @param {object} [opcoes]
 * @param {string} [opcoes.mountType="slatwall"]
 * @param {string} [opcoes.sizeLabel="15cm"]
 * @param {string} [opcoes.finish="Zincado"]
 * @param {number} [opcoes.largura=220]
 * @param {number} [opcoes.altura=130]
 * @param {boolean} [opcoes.mostrarCota=true]
 * @param {string} [opcoes.classeExtra=""]
 * @returns {string}
 */
export function renderizarIlustracaoProduto({
  mountType = "slatwall",
  sizeLabel = "15cm",
  finish = "Zincado",
  largura = 220,
  altura = 130,
  mostrarCota = true,
  classeExtra = "",
} = {}) {
  contadorSvg += 1;
  const uid = `ax${contadorSvg}`;
  const estilo = obterEstiloAcabamento(finish, uid);
  const cm = extrairCentimetros(sizeLabel, 15);

  let miolo = "";
  switch (mountType) {
    case "regua":
      miolo = renderizarRegua(estilo, sizeLabel, mostrarCota);
      break;
    case "barra-pinos":
      miolo = renderizarBarraPinos(mostrarCota);
      break;
    case "slatwall-duplo":
      miolo = renderizarDuploEtiqueta(estilo, sizeLabel, mostrarCota);
      break;
    case "slatwall-reforcado":
      miolo = renderizarSlatwall(estilo, sizeLabel, mostrarCota, true);
      break;
    case "rt":
      miolo = renderizarRT(estilo, sizeLabel, mostrarCota);
      break;
    case "cascata":
      miolo = renderizarCascata(estilo, sizeLabel, mostrarCota);
      break;
    case "stop-lock":
      miolo = renderizarStopLock(estilo, sizeLabel);
      break;
    case "ponteira":
      miolo = renderizarPonteira(estilo, sizeLabel);
      break;
    case "slatwall":
    default:
      miolo = renderizarSlatwall(estilo, sizeLabel, mostrarCota, false);
      break;
  }

  const larguraNum = Number(largura);
  const alturaNum = Number(altura);
  const larguraSegura = Number.isFinite(larguraNum) && larguraNum > 0 ? Math.round(larguraNum) : 220;
  const alturaSegura = Number.isFinite(alturaNum) && alturaNum > 0 ? Math.round(alturaNum) : 130;
  const mountTypeSeguro = escaparHtml(mountType);
  const sizeLabelSeguro = escaparHtml(sizeLabel);
  const finishSeguro = escaparHtml(finish);
  const classe = classeExtra
    ? `svg-ilustracao ${escaparHtml(classeExtra)}`
    : "svg-ilustracao";

  return `
    <svg
      class="${classe}"
      width="${larguraSegura}"
      height="${alturaSegura}"
      viewBox="0 0 220 116"
      fill="none"
      role="img"
      aria-label="Ilustração técnica ${mountTypeSeguro} ${sizeLabelSeguro} acabamento ${finishSeguro}"
      data-mount-type="${mountTypeSeguro}"
      data-size-cm="${cm}"
      data-finish="${finishSeguro}"
    >
      <defs>
        ${estilo.defs}
      </defs>
      <!-- Grade técnica sutil de fundo -->
      <g opacity="0.32" aria-hidden="true">
        <line x1="12" y1="50" x2="208" y2="50" stroke="#E2DDD3" stroke-width="0.8" stroke-dasharray="3 3" />
      </g>
      ${miolo}
    </svg>
  `.trim();
}
