(() => {
  "use strict";

  // ============================================================
  // 1. CONFIGURAÇÃO SEGURA (100% COMPATÍVEL COM config.js)
  // ============================================================
  const DEFAULT_CONFIG = {
    nomeEmpresa: "SP Montagem de Lojas",
    subtituloMarca: "Instalações Comerciais • Itaquera, SP e Região",
    whatsappNumero: "",
    googleSheetsWebAppUrl: "",
    cidadeBase: "Itaquera — São Paulo, SP",
    regioesAtendidas: "Itaquera, Zona Leste, Centro de SP, Grande São Paulo e Litoral (Santos e região)",
    horarioAtendimento: "Segunda a Sábado, das 08h às 18h",
  };

  const cfg = {
    ...DEFAULT_CONFIG,
    ...(window.SITE_CONFIG && typeof window.SITE_CONFIG === "object" ? window.SITE_CONFIG : {}),
  };

  document.title = `${cfg.nomeEmpresa} — Ganchos para Painel Canaletado (Varejo e Atacado)`;
  document.querySelectorAll("[data-brand-name]").forEach((el) => {
    el.textContent = cfg.nomeEmpresa;
  });
  document.querySelectorAll("[data-brand-sub]").forEach((el) => {
    el.textContent = cfg.subtituloMarca;
  });
  document.querySelectorAll("[data-cidade-base]").forEach((el) => {
    el.textContent = cfg.cidadeBase;
  });
  document.querySelectorAll("[data-regioes]").forEach((el) => {
    el.textContent = cfg.regioesAtendidas;
  });
  document.querySelectorAll("[data-horario]").forEach((el) => {
    el.textContent = cfg.horarioAtendimento;
  });

  // ============================================================
  // 2. UTILITÁRIOS DE SEGURANÇA, FORMATAÇÃO E VALIDAÇÃO
  // ============================================================
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeText(value) {
    return String(value ?? "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function sanitizeSheetCell(value) {
    const str = String(value ?? "");
    const trimmedStart = str.replace(/^\s+/, "");
    if (/^[=+\-@\t\r]/.test(trimmedStart)) {
      return `'${str}`;
    }
    return str;
  }

  function clamp(num, min, max) {
    return Math.min(max, Math.max(min, num));
  }

  function clampQty(raw, fallback = 1) {
    const parsed = parseInt(String(raw ?? "").replace(/[^\d-]/g, ""), 10);
    if (!Number.isFinite(parsed) || parsed < 1) return fallback;
    return Math.min(99999, parsed);
  }

  function formatMeters(val) {
    return `${Number(val).toFixed(2).replace(".", ",")} m`;
  }

  function formatBRL(val, decimals = 2) {
    return Number(val).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  function formatUnitRange(minVal, maxVal) {
    const minStr = formatBRL(minVal, 2);
    const maxNum = Number(maxVal).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${minStr}–${maxNum}/un`;
  }

  function formatPhoneMask(raw) {
    let digits = String(raw ?? "").replace(/\D/g, "");
    if (digits.length > 11 && digits.startsWith("55")) {
      digits = digits.slice(2);
    }
    digits = digits.slice(0, 11);
    if (digits.length <= 2) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) {
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    }
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }

  function extractBrPhoneDigits(raw) {
    let digits = String(raw ?? "").replace(/\D/g, "");
    if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) {
      digits = digits.slice(2);
    }
    return digits;
  }

  function isValidBrWhatsapp(raw) {
    const digits = extractBrPhoneDigits(raw);
    if (digits.length !== 10 && digits.length !== 11) return false;
    if (/^(\d)\1+$/.test(digits)) return false;
    if (!/^[1-9]{2}/.test(digits)) return false;
    return true;
  }

  // ============================================================
  // 3. FATORES DE MERCADO (ATACADO PROGRESSIVO & ACABAMENTOS)
  // ============================================================
  const FINISH_FACTOR = {
    Zincado: 1.0,
    "Branco Epóxi": 1.06,
    "Preto Epóxi": 1.06,
    Cromado: 1.14,
    "Vermelho (Padrão)": 1.0,
    Preto: 1.0,
    Branco: 1.0,
    Transparente: 1.0,
    Vermelho: 1.0,
  };

  const FINISH_SWATCH = {
    Zincado: "#A8B0B8",
    "Branco Epóxi": "#FFFFFF",
    "Preto Epóxi": "#1F2328",
    Cromado: "linear-gradient(135deg, #F5F7FA 0%, #9CA3AF 55%, #E5E7EB 100%)",
    "Vermelho (Padrão)": "#C84B24",
    Preto: "#1F2328",
    Branco: "#FFFFFF",
    Transparente: "linear-gradient(135deg, #FFFFFF 0%, #DCE8EE 100%)",
    Vermelho: "#C84B24",
  };

  function getSwatchStyle(finish) {
    const bg = FINISH_SWATCH[finish] || "#A8B0B8";
    return `background:${bg};`;
  }

  function getVolumeFactor(qty) {
    if (qty >= 500) return 0.58;
    if (qty >= 200) return 0.64;
    if (qty >= 100) return 0.70;
    if (qty >= 50) return 0.80;
    if (qty >= 25) return 0.88;
    if (qty >= 10) return 0.92;
    return 1.0;
  }

  function chooseSuggestedPack(neededQty) {
    const tiers = [25, 50, 100, 150, 200, 300, 500];
    for (const t of tiers) {
      if (t >= neededQty) return t;
    }
    return Math.ceil(neededQty / 100) * 100;
  }

  // ============================================================
  // 4. DESENHOS TÉCNICOS SVG
  // ============================================================
  const HERO_PROFILE_DATA = {
    simples: {
      code: "CORTE 01 // GANCHO SIMPLES Ø4,76MM",
      spec: "CARGA: 3–5 KG · TAMANHOS 5 A 30 CM · ENCAIXE UNIVERSAL MDF/PVC",
      svg: `
        <svg viewBox="0 0 460 228" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Corte técnico lateral do gancho simples 4,76mm encaixado na canaleta em L do painel canaletado">
          <rect x="44" y="24" width="38" height="176" fill="#E8E1D3" stroke="#15171A" stroke-width="1.6"/>
          <path d="M82 62 H64 V48 H56 V74 H82" fill="#FAF9F6" stroke="#15171A" stroke-width="1.4"/>
          <path d="M82 146 H64 V132 H56 V158 H82" fill="#FAF9F6" stroke="#15171A" stroke-width="1.4"/>
          <line x1="26" y1="62" x2="26" y2="146" stroke="#565C65" stroke-width="1"/>
          <line x1="21" y1="62" x2="31" y2="62" stroke="#565C65" stroke-width="1"/>
          <line x1="21" y1="146" x2="31" y2="146" stroke="#565C65" stroke-width="1"/>
          <text x="19" y="106" text-anchor="middle" fill="#565C65" font-family="JetBrains Mono, monospace" font-size="9" transform="rotate(-90 19 106)">PASSO 100 mm</text>
          <path d="M62 52 V69 H86 V106 H80 V74 H68" fill="#1F4E5F" fill-opacity="0.22" stroke="#15171A" stroke-width="2" stroke-linejoin="miter"/>
          <circle cx="86" cy="92" r="3.5" fill="#C84B24"/>
          <path d="M86 92 H344 L366 72" stroke="#15171A" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M86 92 H344 L366 72" stroke="#9AA3AB" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M356 81 L368 70" stroke="#C84B24" stroke-width="7" stroke-linecap="round"/>
          <line x1="86" y1="130" x2="366" y2="130" stroke="#565C65" stroke-width="1"/>
          <line x1="86" y1="124" x2="86" y2="136" stroke="#565C65" stroke-width="1"/>
          <line x1="366" y1="124" x2="366" y2="136" stroke="#565C65" stroke-width="1"/>
          <text x="226" y="145" text-anchor="middle" fill="#15171A" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">COMPRIMENTO: 50 a 300 mm (5 a 30 cm)</text>
          <line x1="72" y1="48" x2="112" y2="28" stroke="#1F4E5F" stroke-width="1"/>
          <text x="116" y="31" fill="#183E4C" font-family="JetBrains Mono, monospace" font-size="9">ENCAIXE EM "L" (MDF / PVC)</text>
          <line x1="226" y1="88" x2="226" y2="54" stroke="#565C65" stroke-width="1"/>
          <text x="226" y="48" text-anchor="middle" fill="#15171A" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600">ARAME AÇO Ø 4,76 mm</text>
          <line x1="368" y1="68" x2="394" y2="46" stroke="#C84B24" stroke-width="1"/>
          <text x="396" y="44" fill="#A53816" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700">PONTA 30°</text>
          <text x="396" y="55" fill="#565C65" font-family="JetBrains Mono, monospace" font-size="8">+ PVC / LOCK</text>
          <text x="226" y="196" text-anchor="middle" fill="#565C65" font-family="JetBrains Mono, monospace" font-size="8.5">SOLDA RESISTENTE · NÃO ESCORREGA NA CANALETA</text>
        </svg>`,
    },
    duplo: {
      code: "CORTE 02 // GANCHO DUPLO + PORTA-PREÇO",
      spec: "CARGA: 4–6 KG · VISOR 4×6 CM · IDEAL P/ AUTO-SERVIÇO E CELULARES",
      svg: `
        <svg viewBox="0 0 460 228" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Corte técnico lateral do gancho duplo com haste superior para porta-etiqueta de preço no painel canaletado">
          <rect x="44" y="24" width="38" height="176" fill="#E8E1D3" stroke="#15171A" stroke-width="1.6"/>
          <path d="M82 62 H64 V48 H56 V74 H82" fill="#FAF9F6" stroke="#15171A" stroke-width="1.4"/>
          <path d="M82 146 H64 V132 H56 V158 H82" fill="#FAF9F6" stroke="#15171A" stroke-width="1.4"/>
          <path d="M62 52 V69 H86 V116 H80 V74 H68" fill="#1F4E5F" fill-opacity="0.22" stroke="#15171A" stroke-width="2"/>
          <path d="M86 78 H332 L346 68" stroke="#1F4E5F" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="342" y="42" width="52" height="36" rx="2" fill="#FFFFFF" stroke="#C84B24" stroke-width="2"/>
          <line x1="350" y1="54" x2="386" y2="54" stroke="#15171A" stroke-width="1.6"/>
          <text x="368" y="69" text-anchor="middle" fill="#A53816" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700">R$ 29</text>
          <path d="M86 108 H338 L356 92" stroke="#15171A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M86 108 H338 L356 92" stroke="#9AA3AB" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="190" y="114" width="66" height="44" rx="2" fill="#ECF4F6" stroke="#1F4E5F" stroke-width="1.2" stroke-dasharray="3 2"/>
          <text x="223" y="140" text-anchor="middle" fill="#183E4C" font-family="JetBrains Mono, monospace" font-size="8.5">BLISTER</text>
          <text x="210" y="66" text-anchor="middle" fill="#183E4C" font-family="JetBrains Mono, monospace" font-size="9" font-weight="600">HASTE SUPERIOR (ETIQUETA)</text>
          <text x="226" y="182" text-anchor="middle" fill="#15171A" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700">TAMANHOS: 10 · 15 · 20 · 25 · 30 CM</text>
          <text x="226" y="200" text-anchor="middle" fill="#565C65" font-family="JetBrains Mono, monospace" font-size="8.5">PREÇO VISÍVEL ACIMA DO PRODUTO · COMPATÍVEL C/ STOP LOCK</text>
        </svg>`,
    },
    reforcado: {
      code: "CORTE 03 // REFORÇADO ARAME GROSSO Ø6,0MM",
      spec: "CARGA: 8–12 KG · CHAPA ALTA SOLDADA · FERRAGENS E PET SHOP",
      svg: `
        <svg viewBox="0 0 460 228" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Corte técnico lateral do gancho reforçado com arame grosso de 6mm e chapa ampliada no painel canaletado">
          <rect x="44" y="24" width="38" height="176" fill="#E8E1D3" stroke="#15171A" stroke-width="1.6"/>
          <path d="M82 62 H64 V48 H56 V74 H82" fill="#FAF9F6" stroke="#1F4E5F" stroke-width="2.6"/>
          <path d="M82 146 H64 V132 H56 V158 H82" fill="#FAF9F6" stroke="#15171A" stroke-width="1.4"/>
          <path d="M60 51 V70 H88 V134 H80 V75 H66" fill="#C84B24" fill-opacity="0.22" stroke="#15171A" stroke-width="2.2"/>
          <path d="M88 124 L132 95" stroke="#15171A" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M88 94 H346 L370 72" stroke="#15171A" stroke-width="7.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M88 94 H346 L370 72" stroke="#B5BDC4" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          <line x1="72" y1="48" x2="112" y2="28" stroke="#1F4E5F" stroke-width="1"/>
          <text x="116" y="31" fill="#183E4C" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700">RECOMENDADO FRISO ALUMÍNIO</text>
          <line x1="230" y1="88" x2="230" y2="56" stroke="#C84B24" stroke-width="1.2"/>
          <text x="230" y="50" text-anchor="middle" fill="#A53816" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">ARAME GROSSO Ø 5,0 – 6,0 MM</text>
          <line x1="112" y1="114" x2="148" y2="146" stroke="#565C65" stroke-width="1"/>
          <text x="152" y="150" fill="#15171A" font-family="JetBrains Mono, monospace" font-size="8.8">CHAPA REFORÇADA + SOLDA DUPLA</text>
          <text x="230" y="194" text-anchor="middle" fill="#565C65" font-family="JetBrains Mono, monospace" font-size="8.5">SUPORTA FERRAMENTAS, COLEIRAS PESADAS E AUTOPEÇAS SEM ENVERGAR</text>
        </svg>`,
    },
  };

  const PRODUCT_SVGS = {
    simplesPadrao: `
      <svg viewBox="0 0 220 92" fill="none" aria-hidden="true">
        <rect x="22" y="14" width="16" height="64" fill="#E8E1D3" stroke="#15171A" stroke-width="1.4"/>
        <path d="M38 30 H30 V24 H26 V36 H38" fill="#FAF9F6" stroke="#15171A" stroke-width="1.2"/>
        <path d="M30 26 V34 H42 V54 H38 V36 H32" fill="#1F4E5F" fill-opacity="0.25" stroke="#15171A" stroke-width="1.5"/>
        <path d="M42 46 H178 L192 34" stroke="#15171A" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M42 46 H178 L192 34" stroke="#9AA3AB" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="115" y="76" text-anchor="middle" fill="#565C65" font-family="JetBrains Mono, monospace" font-size="8.5">Ø 4,2–4,76mm · 5 a 30cm</text>
      </svg>`,
    simplesLeve: `
      <svg viewBox="0 0 220 92" fill="none" aria-hidden="true">
        <rect x="22" y="14" width="16" height="64" fill="#E8E1D3" stroke="#15171A" stroke-width="1.4"/>
        <path d="M38 30 H30 V24 H26 V36 H38" fill="#FAF9F6" stroke="#15171A" stroke-width="1.2"/>
        <path d="M30 26 V34 H41 V50 H38 V36 H32" fill="#ECF4F6" stroke="#15171A" stroke-width="1.4"/>
        <path d="M41 44 H168 L180 34" stroke="#15171A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="115" y="76" text-anchor="middle" fill="#565C65" font-family="JetBrains Mono, monospace" font-size="8.5">Ø 3,8–4,0mm · LEVE ECONÔMICO</text>
      </svg>`,
    duploEtiqueta: `
      <svg viewBox="0 0 220 92" fill="none" aria-hidden="true">
        <rect x="20" y="12" width="16" height="68" fill="#E8E1D3" stroke="#15171A" stroke-width="1.4"/>
        <path d="M36 28 H28 V22 H24 V34 H36" fill="#FAF9F6" stroke="#15171A" stroke-width="1.2"/>
        <path d="M28 24 V32 H40 V58 H36 V34 H30" fill="#1F4E5F" fill-opacity="0.25" stroke="#15171A" stroke-width="1.5"/>
        <path d="M40 36 H162 L170 30" stroke="#1F4E5F" stroke-width="3" stroke-linecap="round"/>
        <rect x="166" y="16" width="32" height="22" rx="2" fill="#FFFFFF" stroke="#C84B24" stroke-width="1.6"/>
        <text x="182" y="30" text-anchor="middle" fill="#A53816" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700">R$</text>
        <path d="M40 52 H174 L186 42" stroke="#15171A" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="114" y="80" text-anchor="middle" fill="#565C65" font-family="JetBrains Mono, monospace" font-size="8.5">DUPLO + VISOR DE PREÇO</text>
      </svg>`,
    reforcado6mm: `
      <svg viewBox="0 0 220 92" fill="none" aria-hidden="true">
        <rect x="20" y="12" width="16" height="68" fill="#E8E1D3" stroke="#15171A" stroke-width="1.4"/>
        <path d="M36 28 H28 V22 H24 V34 H36" fill="#FAF9F6" stroke="#1F4E5F" stroke-width="1.6"/>
        <path d="M28 24 V32 H42 V64 H36 V34 H30" fill="#C84B24" fill-opacity="0.25" stroke="#15171A" stroke-width="1.8"/>
        <path d="M42 58 L64 44" stroke="#15171A" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M42 44 H178 L194 30" stroke="#15171A" stroke-width="5.8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M42 44 H178 L194 30" stroke="#B5BDC4" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="115" y="80" text-anchor="middle" fill="#A53816" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700">Ø 5,0–6,0mm · ATÉ 12 KG</text>
      </svg>`,
    rtCabideiro: `
      <svg viewBox="0 0 220 92" fill="none" aria-hidden="true">
        <rect x="22" y="12" width="16" height="68" fill="#E8E1D3" stroke="#15171A" stroke-width="1.4"/>
        <path d="M30 24 V34 H44 V56 H38 V36 H32" fill="#1F4E5F" fill-opacity="0.25" stroke="#15171A" stroke-width="1.6"/>
        <rect x="44" y="34" width="142" height="8" rx="1" fill="#15171A"/>
        <circle cx="72" cy="30" r="3" fill="#C84B24"/>
        <circle cx="102" cy="30" r="3" fill="#C84B24"/>
        <circle cx="132" cy="30" r="3" fill="#C84B24"/>
        <circle cx="162" cy="30" r="3" fill="#C84B24"/>
        <path d="M186 28 V46" stroke="#15171A" stroke-width="3" stroke-linecap="round"/>
        <text x="115" y="78" text-anchor="middle" fill="#565C65" font-family="JetBrains Mono, monospace" font-size="8.5">TUBO RT RETO / INCLINADO</text>
      </svg>`,
    cascataEsferas: `
      <svg viewBox="0 0 220 92" fill="none" aria-hidden="true">
        <rect x="22" y="12" width="16" height="68" fill="#E8E1D3" stroke="#15171A" stroke-width="1.4"/>
        <path d="M30 22 V32 H44 V48 H38 V34 H32" fill="#1F4E5F" fill-opacity="0.25" stroke="#15171A" stroke-width="1.6"/>
        <line x1="44" y1="26" x2="184" y2="62" stroke="#15171A" stroke-width="5" stroke-linecap="round"/>
        <circle cx="68" cy="28" r="4" fill="#C84B24" stroke="#15171A" stroke-width="1.2"/>
        <circle cx="94" cy="35" r="4" fill="#C84B24" stroke="#15171A" stroke-width="1.2"/>
        <circle cx="120" cy="42" r="4" fill="#C84B24" stroke="#15171A" stroke-width="1.2"/>
        <circle cx="146" cy="49" r="4" fill="#C84B24" stroke="#15171A" stroke-width="1.2"/>
        <circle cx="172" cy="56" r="4" fill="#C84B24" stroke="#15171A" stroke-width="1.2"/>
        <text x="115" y="82" text-anchor="middle" fill="#565C65" font-family="JetBrains Mono, monospace" font-size="8.5">CASCATA 6 A 10 ESFERAS</text>
      </svg>`,
    stopLock: `
      <svg viewBox="0 0 220 92" fill="none" aria-hidden="true">
        <path d="M24 44 H114 L126 34" stroke="#15171A" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="78" y="31" width="28" height="24" rx="4" fill="#C84B24" stroke="#15171A" stroke-width="1.6"/>
        <circle cx="92" cy="43" r="4" fill="#FFFFFF"/>
        <rect x="150" y="22" width="38" height="44" rx="8" fill="#1F4E5F" stroke="#15171A" stroke-width="1.6"/>
        <circle cx="169" cy="44" r="9" fill="#ECF4F6" stroke="#15171A" stroke-width="1.4"/>
        <text x="169" y="47" text-anchor="middle" fill="#183E4C" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700">MAG</text>
        <text x="110" y="80" text-anchor="middle" fill="#565C65" font-family="JetBrains Mono, monospace" font-size="8.5">STOP LOCK + CHAVE MAGNÉTICA</text>
      </svg>`,
    ponteiraPvc: `
      <svg viewBox="0 0 220 92" fill="none" aria-hidden="true">
        <path d="M26 48 H84 L96 38" stroke="#15171A" stroke-width="4" stroke-linecap="round"/>
        <rect x="92" y="28" width="24" height="12" rx="6" transform="rotate(-38 92 28)" fill="#C84B24" stroke="#15171A" stroke-width="1.4"/>
        <rect x="142" y="20" width="52" height="36" rx="2" fill="#FFFFFF" stroke="#1F4E5F" stroke-width="1.6"/>
        <line x1="150" y1="32" x2="186" y2="32" stroke="#15171A" stroke-width="1.4"/>
        <line x1="150" y1="42" x2="176" y2="42" stroke="#565C65" stroke-width="1.2"/>
        <text x="110" y="78" text-anchor="middle" fill="#565C65" font-family="JetBrains Mono, monospace" font-size="8.5">PONTEIRA PVC + PORTA-ETIQUETA</text>
      </svg>`,
  };

  // ============================================================
  // 5. CATÁLOGO DE PRODUTOS (PREÇOS ALINHADOS AO ATACADO EM SP)
  // ============================================================
  const PRODUCTS = [
    {
      id: "simples-padrao",
      category: "simples",
      badge: "Ø 4,76 MM · MAIS VENDIDO",
      name: "Gancho Simples Padrão",
      use: "Capinhas, cabos, papelaria e encartelados (3–5 kg)",
      keywords: "simples padrao 4.76mm 4,76mm celular capinha cabo papelaria blister",
      svg: PRODUCT_SVGS.simplesPadrao,
      sizes: [
        { label: "5 cm", min: 1.05, max: 1.40 },
        { label: "10 cm", min: 1.20, max: 1.60 },
        { label: "15 cm", min: 1.35, max: 1.80 },
        { label: "20 cm", min: 1.55, max: 2.10 },
        { label: "25 cm", min: 1.85, max: 2.40 },
        { label: "30 cm", min: 2.15, max: 2.80 },
      ],
      defaultSize: "15 cm",
      finishes: ["Zincado", "Branco Epóxi", "Preto Epóxi", "Cromado"],
      packOptions: [1, 25, 50, 100, 200, 500],
      defaultPack: 100,
    },
    {
      id: "simples-leve",
      category: "simples",
      badge: "Ø 3,8–4,0 MM · ECONÔMICO",
      name: "Gancho Simples Leve",
      use: "Bijuterias, miudezas e acessórios leves (até 2,5 kg)",
      keywords: "leve fino 3.8mm 4mm bijuteria acessorio barato economico",
      svg: PRODUCT_SVGS.simplesLeve,
      sizes: [
        { label: "5 cm", min: 0.85, max: 1.15 },
        { label: "10 cm", min: 0.95, max: 1.30 },
        { label: "15 cm", min: 1.10, max: 1.45 },
        { label: "20 cm", min: 1.25, max: 1.65 },
      ],
      defaultSize: "15 cm",
      finishes: ["Zincado", "Branco Epóxi", "Preto Epóxi"],
      packOptions: [1, 25, 50, 100, 200, 500],
      defaultPack: 100,
    },
    {
      id: "reforcado-6mm",
      category: "simples",
      badge: "Ø 5,0–6,0 MM · PESADO",
      name: "Gancho Reforçado Grosso",
      use: "Ferramentas, ferragens, autopeças e pet shop (8–12 kg)",
      keywords: "reforcado grosso 6mm 5mm ferramenta ferragem autopeca pet shop pesado",
      svg: PRODUCT_SVGS.reforcado6mm,
      sizes: [
        { label: "10 cm", min: 2.60, max: 3.40 },
        { label: "15 cm", min: 3.00, max: 3.90 },
        { label: "20 cm", min: 3.45, max: 4.45 },
        { label: "25 cm", min: 3.95, max: 5.10 },
        { label: "30 cm", min: 4.50, max: 5.80 },
      ],
      defaultSize: "15 cm",
      finishes: ["Zincado", "Preto Epóxi", "Branco Epóxi"],
      packOptions: [1, 25, 50, 100, 200, 500],
      defaultPack: 100,
    },
    {
      id: "duplo-etiqueta",
      category: "exposicao",
      badge: "Ø 4,76 MM · PORTA-PREÇO",
      name: "Gancho Duplo c/ Porta-Preço",
      use: "Exposição com etiqueta de preço e código visível (4–6 kg)",
      keywords: "duplo porta preco etiqueta blister farmacia celular papelaria visor",
      svg: PRODUCT_SVGS.duploEtiqueta,
      sizes: [
        { label: "10 cm", min: 3.40, max: 4.50 },
        { label: "15 cm", min: 3.90, max: 5.20 },
        { label: "20 cm", min: 4.30, max: 5.80 },
        { label: "25 cm", min: 4.70, max: 6.20 },
        { label: "30 cm", min: 5.10, max: 6.70 },
      ],
      defaultSize: "15 cm",
      finishes: ["Zincado", "Branco Epóxi", "Preto Epóxi", "Cromado"],
      packOptions: [1, 25, 50, 100, 200, 500],
      defaultPack: 100,
    },
    {
      id: "rt-cabideiro",
      category: "exposicao",
      badge: "MODA & BOLSAS · 8–10 KG",
      name: "Gancho RT Reto / Inclinado",
      use: "Cabides de frente, roupas, bolsas e artigos esportivos",
      keywords: "rt cabideiro roupa moda bolsa reto inclinado pino",
      svg: PRODUCT_SVGS.rtCabideiro,
      sizes: [
        { label: "RT Reto 30 cm", min: 11.50, max: 15.00 },
        { label: "RT Reto 40 cm", min: 13.50, max: 17.50 },
        { label: "RT Inclinado 35 cm (6 pinos)", min: 14.50, max: 18.90 },
        { label: "RT Inclinado 40 cm (8 pinos)", min: 16.50, max: 21.50 },
      ],
      defaultSize: "RT Reto 30 cm",
      finishes: ["Branco Epóxi", "Preto Epóxi", "Cromado", "Zincado"],
      packOptions: [1, 10, 25, 50],
      defaultPack: 25,
    },
    {
      id: "cascata-esferas",
      category: "exposicao",
      badge: "ESCALONADO · 6–9 KG",
      name: "Gancho Cascata (Esferas)",
      use: "Exposição frontal em degraus p/ vestuário e mochilas",
      keywords: "cascata esfera bolinha roupa vestuario mochila moda",
      svg: PRODUCT_SVGS.cascataEsferas,
      sizes: [
        { label: "6 Esferas (30 cm)", min: 12.50, max: 16.50 },
        { label: "8 Esferas (35 cm)", min: 14.50, max: 18.90 },
        { label: "10 Esferas (40 cm)", min: 16.90, max: 21.90 },
      ],
      defaultSize: "8 Esferas (35 cm)",
      finishes: ["Cromado", "Preto Epóxi", "Branco Epóxi", "Zincado"],
      packOptions: [1, 10, 25, 50],
      defaultPack: 25,
    },
    {
      id: "stop-lock",
      category: "acessorios",
      badge: "ANTIFURTO · SEGURANÇA",
      name: "Trava Stop Lock & Chave",
      use: "Trava blisters contra furtos em lojas de celular e cosméticos",
      keywords: "trava stop lock antifurto seguranca chave magnetica celular",
      svg: PRODUCT_SVGS.stopLock,
      sizes: [
        { label: "Trava Ø 4,5–5 mm", min: 2.40, max: 3.20 },
        { label: "Trava Ø 6 mm (Reforçado)", min: 2.80, max: 3.70 },
        { label: "Chave Magnética Neodímio", min: 29.00, max: 42.00, fixedPacks: [1, 2, 5], finishes: ["Preto"] },
      ],
      defaultSize: "Trava Ø 4,5–5 mm",
      finishes: ["Vermelho (Padrão)", "Preto", "Branco"],
      packOptions: [1, 25, 50, 100, 200, 500],
      defaultPack: 100,
    },
    {
      id: "ponteira-pvc",
      category: "acessorios",
      badge: "PROTEÇÃO & REPOSIÇÃO",
      name: "Ponteira PVC & Porta-Etiqueta",
      use: "Protege a ponta do arame e repõe visores de preço",
      keywords: "ponteira pvc protecao tampa borracha porta etiqueta cristal visor",
      svg: PRODUCT_SVGS.ponteiraPvc,
      sizes: [
        { label: "Ponteira PVC Ø 4–5 mm", min: 0.24, max: 0.36 },
        { label: "Ponteira PVC Ø 6 mm", min: 0.30, max: 0.44 },
        { label: "Porta-Etiqueta Cristal 4×6", min: 0.85, max: 1.25, finishes: ["Transparente"] },
      ],
      defaultSize: "Ponteira PVC Ø 4–5 mm",
      finishes: ["Preto", "Branco", "Transparente", "Vermelho"],
      packOptions: [1, 50, 100, 200, 500],
      defaultPack: 100,
    },
  ];

  // ============================================================
  // 6. ESTADO GLOBAL, ABAS PRINCIPAIS E CARRINHO
  // ============================================================
  const CART_STORAGE_KEY = "sp_ganchos_canaletado_cart_v1";
  const VALID_TABS = ["catalogo", "simulador", "guia", "orcamento"];

  let activeTab = "catalogo";
  let activeGuideTab = "kits";
  let activeCategory = "todos";
  let searchQuery = "";
  let globalPack = 100;
  let activeModalProductId = null;

  const cardState = {};

  function getValidPackOptions(product, sizeLabel) {
    const sizeObj = product.sizes.find((s) => s.label === sizeLabel) || product.sizes[0];
    return Array.isArray(sizeObj.fixedPacks) ? sizeObj.fixedPacks : product.packOptions;
  }

  function getValidFinishes(product, sizeLabel) {
    const sizeObj = product.sizes.find((s) => s.label === sizeLabel) || product.sizes[0];
    return Array.isArray(sizeObj.finishes) ? sizeObj.finishes : product.finishes;
  }

  function pickClosestPack(options, desired) {
    if (options.includes(desired)) return desired;
    let best = options[0];
    for (const opt of options) {
      if (opt <= desired) best = opt;
    }
    return best;
  }

  PRODUCTS.forEach((prod) => {
    const validFinishes = getValidFinishes(prod, prod.defaultSize);
    const validPacks = getValidPackOptions(prod, prod.defaultSize);
    cardState[prod.id] = {
      size: prod.defaultSize,
      finish: validFinishes[0],
      qty: pickClosestPack(validPacks, globalPack),
    };
  });

  function calcItemPricing(product, sizeLabel, finish, qty) {
    const sizeObj = product.sizes.find((s) => s.label === sizeLabel) || product.sizes[0];
    const finishMult = FINISH_FACTOR[finish] || 1.0;
    const isChave = sizeObj.label.toLowerCase().includes("chave");
    const volMult = isChave ? (qty >= 5 ? 0.90 : 1.0) : getVolumeFactor(qty);
    const unitMin = sizeObj.min * finishMult * volMult;
    const unitMax = sizeObj.max * finishMult * volMult;
    const discountPct = Math.round((1 - volMult) * 100);
    return {
      unitMin,
      unitMax,
      totalMin: unitMin * qty,
      totalMax: unitMax * qty,
      discountPct,
    };
  }

  function recalcCartItemPrice(item) {
    const prod = PRODUCTS.find((p) => p.id === item.productId);
    if (!prod) return;
    const parts = String(item.details || "").split(" · ");
    const p = calcItemPricing(prod, parts[0] || prod.defaultSize, parts[1] || prod.finishes[0], item.qty);
    item.unitMin = p.unitMin;
    item.unitMax = p.unitMax;
  }

  function loadCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw
        .filter((it) => it && typeof it.key === "string" && typeof it.name === "string")
        .map((it) => {
          const normalized = {
            key: String(it.key).slice(0, 180),
            productId: String(it.productId || ""),
            name: String(it.name).slice(0, 120),
            details: String(it.details || "").slice(0, 180),
            qty: clampQty(it.qty, 1),
            unitMin: Number.isFinite(Number(it.unitMin)) ? Number(it.unitMin) : 0,
            unitMax: Number.isFinite(Number(it.unitMax)) ? Number(it.unitMax) : 0,
          };
          recalcCartItemPrice(normalized);
          return normalized;
        });
    } catch {
      return [];
    }
  }

  let cart = loadCart();
  let isSubmitting = false;
  let lastSummaryText = "";
  let toastTimer = null;
  let lastFocusedBeforeOverlay = null;

  function saveCart() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignora erro de quota/privacidade
    }
  }

  function showToast(msg) {
    const toastEl = document.getElementById("toast");
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2600);
  }

  function addToCart(item) {
    const qty = clampQty(item.qty, 1);
    const existing = cart.find((it) => it.key === item.key);
    if (existing) {
      existing.qty = clampQty(existing.qty + qty, qty);
      if (existing.productId) {
        recalcCartItemPrice(existing);
      } else if (item.unitMin > 0) {
        existing.unitMin = item.unitMin;
        existing.unitMax = item.unitMax;
      }
    } else {
      const entry = {
        key: item.key,
        productId: item.productId || "",
        name: item.name,
        details: item.details,
        qty,
        unitMin: item.unitMin || 0,
        unitMax: item.unitMax || 0,
      };
      if (entry.productId) recalcCartItemPrice(entry);
      cart.push(entry);
    }
    saveCart();
    renderCart();
  }

  function stepCartQty(key, direction) {
    const idx = cart.findIndex((it) => it.key === key);
    if (idx === -1) return;
    const item = cart[idx];
    let nextQty;
    if (direction > 0) {
      const step = item.qty >= 25 ? 25 : item.qty >= 10 ? 5 : 1;
      nextQty = item.qty + step;
    } else {
      if (item.qty <= 1) {
        cart.splice(idx, 1);
        saveCart();
        renderCart();
        return;
      }
      if (item.qty > 25) {
        nextQty = Math.max(25, item.qty - 25);
      } else if (item.qty > 10) {
        nextQty = Math.max(10, item.qty - 5);
      } else {
        nextQty = item.qty - 1;
      }
    }
    item.qty = clampQty(nextQty, 1);
    recalcCartItemPrice(item);
    saveCart();
    renderCart();
  }

  function setCartQty(key, rawQty) {
    const idx = cart.findIndex((it) => it.key === key);
    if (idx === -1) return;
    const item = cart[idx];
    item.qty = clampQty(rawQty, item.qty);
    recalcCartItemPrice(item);
    saveCart();
    renderCart();
  }

  function removeCartItem(key) {
    cart = cart.filter((it) => it.key !== key);
    saveCart();
    renderCart();
  }

  function clearCart() {
    cart = [];
    saveCart();
    renderCart();
    showToast("Lista de ganchos limpa.");
  }

  // ============================================================
  // 7. SISTEMA DE ABAS PRINCIPAIS + SUB-ABAS DO GUIA
  // ============================================================
  const desktopTabs = document.getElementById("desktopTabs");
  const mobileTabs = document.getElementById("mobileTabs");
  const guideSubTabs = document.getElementById("guideSubTabs");

  function setActiveTab(tabKey, { updateHash = true, scrollTop = true } = {}) {
    const target = VALID_TABS.includes(tabKey) ? tabKey : "catalogo";
    activeTab = target;

    document.querySelectorAll("[data-app-tab]").forEach((btn) => {
      const isMatch = btn.dataset.appTab === target;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });

    document.querySelectorAll("[data-view]").forEach((panel) => {
      const isMatch = panel.dataset.view === target;
      panel.hidden = !isMatch;
      panel.classList.toggle("active", isMatch);
    });

    if (updateHash && window.location.hash !== `#${target}`) {
      try {
        history.replaceState(null, "", `#${target}`);
      } catch {
        // Ignora ambientes restritos
      }
    }

    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  function handleTabBarClick(e) {
    const btn = e.target.closest("[data-app-tab]");
    if (!btn) return;
    setActiveTab(btn.dataset.appTab);
  }

  function handleTabBarKeydown(e, container) {
    const tabs = Array.from(container.querySelectorAll("[data-app-tab]"));
    const idx = tabs.indexOf(document.activeElement);
    if (idx === -1) return;
    let next = -1;
    if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
    if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = tabs.length - 1;
    if (next !== -1) {
      e.preventDefault();
      tabs[next].focus();
      setActiveTab(tabs[next].dataset.appTab);
    }
  }

  desktopTabs.addEventListener("click", handleTabBarClick);
  mobileTabs.addEventListener("click", handleTabBarClick);
  desktopTabs.addEventListener("keydown", (e) => handleTabBarKeydown(e, desktopTabs));
  mobileTabs.addEventListener("keydown", (e) => handleTabBarKeydown(e, mobileTabs));

  document.addEventListener("click", (e) => {
    const jump = e.target.closest("[data-go-tab]");
    if (!jump) return;
    const targetTab = jump.dataset.goTab;
    const subTab = jump.dataset.goGuideTab;
    setActiveTab(targetTab);
    if (targetTab === "guia" && subTab) {
      setGuideTab(subTab);
    }
  });

  function setGuideTab(tabKey) {
    activeGuideTab = tabKey;
    guideSubTabs.querySelectorAll("[data-guide-tab]").forEach((btn) => {
      const active = btn.dataset.guideTab === tabKey;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    ["kits", "bitolas", "faq"].forEach((key) => {
      const panel = document.getElementById(`guide-panel-${key}`);
      if (panel) panel.hidden = key !== tabKey;
    });
  }

  guideSubTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-guide-tab]");
    if (!btn) return;
    setGuideTab(btn.dataset.guideTab);
  });

  window.addEventListener("hashchange", () => {
    const hash = window.location.hash.replace("#", "").toLowerCase();
    if (VALID_TABS.includes(hash) && hash !== activeTab) {
      setActiveTab(hash, { updateHash: false });
    }
  });

  // ============================================================
  // 8. CATÁLOGO LIMPO + BUSCA + CONFIGURADOR RÁPIDO (SHEET)
  // ============================================================
  const catalogGrid = document.getElementById("catalogGrid");
  const catalogEmptyState = document.getElementById("catalogEmptyState");
  const catalogMetaText = document.getElementById("catalogMetaText");
  const catalogSearch = document.getElementById("catalogSearch");
  const resetSearchBtn = document.getElementById("resetSearchBtn");
  const categoryTabs = document.getElementById("categoryTabs");
  const globalPackSwitch = document.getElementById("globalPackSwitch");

  function syncGlobalPackHighlight() {
    globalPackSwitch.querySelectorAll("[data-global-pack]").forEach((b) => {
      const targetPack = clampQty(b.dataset.globalPack, 100);
      const isMatch = targetPack === globalPack;
      b.classList.toggle("active", isMatch);
      b.setAttribute("aria-pressed", String(isMatch));
    });
  }

  function renderCatalog() {
    const q = normalizeText(searchQuery.trim());
    const filtered = PRODUCTS.filter((prod) => {
      const catMatch = activeCategory === "todos" || prod.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      const haystack = normalizeText(`${prod.name} ${prod.use} ${prod.badge} ${prod.keywords || ""}`);
      return haystack.includes(q);
    });

    catalogEmptyState.hidden = filtered.length > 0;
    catalogGrid.hidden = filtered.length === 0;
    catalogMetaText.textContent =
      filtered.length === PRODUCTS.length
        ? "Referência de atacado em SP · Clique no produto para escolher medida e cor"
        : `Mostrando ${filtered.length} de ${PRODUCTS.length} modelos · Clique para configurar`;

    catalogGrid.innerHTML = filtered
      .map((prod) => {
        const st = cardState[prod.id];
        const validFinishes = getValidFinishes(prod, st.size);
        if (!validFinishes.includes(st.finish)) st.finish = validFinishes[0];
        const validPacks = getValidPackOptions(prod, st.size);
        if (!validPacks.includes(st.qty) && st.qty <= 1) st.qty = validPacks[0];

        const price = calcItemPricing(prod, st.size, st.finish, st.qty);
        const discountHtml =
          price.discountPct > 0
            ? `<span class="card-discount-pill">-${price.discountPct}%</span>`
            : "";

        return `
          <article class="product-card" data-product-id="${escapeHtml(prod.id)}">
            <button type="button" class="card-preview-trigger" data-open-config="${escapeHtml(prod.id)}" aria-label="Configurar ${escapeHtml(prod.name)}">
              <div class="card-visual-top">
                <span class="card-tag">${escapeHtml(prod.badge)}</span>
                ${discountHtml}
              </div>
              <div class="card-svg-wrap">${prod.svg}</div>
            </button>

            <div class="card-body">
              <div class="card-heading">
                <h3>${escapeHtml(prod.name)}</h3>
                <p class="card-use">${escapeHtml(prod.use)}</p>
              </div>

              <div class="card-selected-summary">
                <span class="summary-chip">${escapeHtml(st.size)}</span>
                <span class="summary-chip">
                  <span class="swatch-dot" style="${getSwatchStyle(st.finish)}" aria-hidden="true"></span>
                  ${escapeHtml(st.finish)}
                </span>
                <span class="summary-chip">${st.qty} un.</span>
              </div>

              <div class="card-price-row">
                <span class="price-unit">${formatUnitRange(price.unitMin, price.unitMax)}</span>
                <span class="price-lot">Lote: <strong>${formatBRL(price.totalMin, 0)}–${formatBRL(price.totalMax, 0)}</strong></span>
              </div>

              <div class="card-actions">
                <button type="button" class="btn btn-secondary" data-open-config="${escapeHtml(prod.id)}">
                  Configurar
                </button>
                <button type="button" class="btn btn-primary" data-quick-add="${escapeHtml(prod.id)}">
                  + Adicionar (${st.qty})
                </button>
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  categoryTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-category]");
    if (!btn) return;
    activeCategory = btn.dataset.category;
    categoryTabs.querySelectorAll("[data-category]").forEach((t) => {
      const active = t === btn;
      t.classList.toggle("active", active);
      t.setAttribute("aria-pressed", String(active));
    });
    renderCatalog();
  });

  catalogSearch.addEventListener("input", () => {
    searchQuery = catalogSearch.value;
    renderCatalog();
  });

  resetSearchBtn.addEventListener("click", () => {
    searchQuery = "";
    catalogSearch.value = "";
    activeCategory = "todos";
    categoryTabs.querySelectorAll("[data-category]").forEach((t) => {
      const active = t.dataset.category === "todos";
      t.classList.toggle("active", active);
      t.setAttribute("aria-pressed", String(active));
    });
    renderCatalog();
    catalogSearch.focus();
  });

  globalPackSwitch.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-global-pack]");
    if (!btn) return;
    globalPack = clampQty(btn.dataset.globalPack, 100);
    PRODUCTS.forEach((prod) => {
      const st = cardState[prod.id];
      const validPacks = getValidPackOptions(prod, st.size);
      st.qty = pickClosestPack(validPacks, globalPack);
    });
    syncGlobalPackHighlight();
    renderCatalog();
  });

  catalogGrid.addEventListener("click", (e) => {
    const configTrigger = e.target.closest("[data-open-config]");
    if (configTrigger) {
      openProductModal(configTrigger.dataset.openConfig, configTrigger);
      return;
    }
    const quickAddBtn = e.target.closest("[data-quick-add]");
    if (quickAddBtn) {
      const prod = PRODUCTS.find((p) => p.id === quickAddBtn.dataset.quickAdd);
      if (!prod) return;
      const st = cardState[prod.id];
      const price = calcItemPricing(prod, st.size, st.finish, st.qty);
      addToCart({
        key: `${prod.id}|${st.size}|${st.finish}`,
        productId: prod.id,
        name: prod.name,
        details: `${st.size} · ${st.finish}`,
        qty: st.qty,
        unitMin: price.unitMin,
        unitMax: price.unitMax,
      });

      const originalText = quickAddBtn.textContent;
      quickAddBtn.textContent = "✓ Adicionado";
      quickAddBtn.classList.add("added-flash");
      setTimeout(() => {
        if (document.body.contains(quickAddBtn)) {
          quickAddBtn.textContent = originalText;
          quickAddBtn.classList.remove("added-flash");
        }
      }, 950);

      showToast(`${st.qty}x ${prod.name} (${st.size}) adicionado!`);
    }
  });

  // Configurador Rápido (Modal / Sheet)
  const productModal = document.getElementById("productModal");
  const closeProductModalBtn = document.getElementById("closeProductModalBtn");
  const productModalBadge = document.getElementById("productModalBadge");
  const productModalTitle = document.getElementById("productModalTitle");
  const productModalSvg = document.getElementById("productModalSvg");
  const productModalUse = document.getElementById("productModalUse");
  const modalSizeOptions = document.getElementById("modalSizeOptions");
  const modalFinishOptions = document.getElementById("modalFinishOptions");
  const modalPackOptions = document.getElementById("modalPackOptions");
  const modalCustomQty = document.getElementById("modalCustomQty");
  const productModalPrice = document.getElementById("productModalPrice");
  const modalAddToCartBtn = document.getElementById("modalAddToCartBtn");

  function renderProductModal() {
    const prod = PRODUCTS.find((p) => p.id === activeModalProductId);
    if (!prod) return;
    const st = cardState[prod.id];

    const validFinishes = getValidFinishes(prod, st.size);
    if (!validFinishes.includes(st.finish)) st.finish = validFinishes[0];
    const validPacks = getValidPackOptions(prod, st.size);

    productModalBadge.textContent = prod.badge;
    productModalTitle.textContent = prod.name;
    productModalSvg.innerHTML = prod.svg;
    productModalUse.textContent = prod.use;

    modalSizeOptions.innerHTML = prod.sizes
      .map(
        (s) => `
          <button type="button" class="opt-pill ${s.label === st.size ? "active" : ""}" data-modal-size="${escapeHtml(s.label)}" aria-pressed="${s.label === st.size}">
            ${escapeHtml(s.label)}
          </button>`
      )
      .join("");

    modalFinishOptions.innerHTML = validFinishes
      .map(
        (f) => `
          <button type="button" class="opt-pill ${f === st.finish ? "active" : ""}" data-modal-finish="${escapeHtml(f)}" aria-pressed="${f === st.finish}">
            <span class="swatch-dot" style="${getSwatchStyle(f)}" aria-hidden="true"></span>
            <span>${escapeHtml(f)}</span>
          </button>`
      )
      .join("");

    modalPackOptions.innerHTML = validPacks
      .map((q) => {
        const tierPrice = calcItemPricing(prod, st.size, st.finish, q);
        const label = q === 1 ? "Unitário" : `${q} un.`;
        const off = tierPrice.discountPct > 0 ? `<span class="tier-off">-${tierPrice.discountPct}%</span>` : "";
        return `
          <button type="button" class="tier-btn ${q === st.qty ? "active" : ""}" data-modal-qty="${q}" aria-pressed="${q === st.qty}">
            <div class="tier-btn-top">
              <span>${label}</span>
              ${off}
            </div>
            <span class="tier-unit">${formatUnitRange(tierPrice.unitMin, tierPrice.unitMax)}</span>
          </button>`;
      })
      .join("");

    modalCustomQty.value = String(st.qty);

    const activePrice = calcItemPricing(prod, st.size, st.finish, st.qty);
    productModalPrice.innerHTML = `
      <strong>${formatBRL(activePrice.totalMin, 0)} – ${formatBRL(activePrice.totalMax, 0)}</strong>
      <span>${st.qty} un. × ${formatUnitRange(activePrice.unitMin, activePrice.unitMax)}${activePrice.discountPct > 0 ? ` (-${activePrice.discountPct}%)` : ""}</span>`;
    modalAddToCartBtn.textContent = `+ Adicionar ${st.qty} un. à lista`;
  }

  function openProductModal(prodId, triggerEl) {
    const prod = PRODUCTS.find((p) => p.id === prodId);
    if (!prod) return;
    activeModalProductId = prodId;
    lastFocusedBeforeOverlay = triggerEl || document.activeElement;
    renderProductModal();
    productModal.hidden = false;
    document.body.classList.add("scroll-locked");
    closeProductModalBtn.focus();
  }

  function closeProductModal() {
    productModal.hidden = true;
    activeModalProductId = null;
    if (cartDrawer.hidden && successModal.hidden) {
      document.body.classList.remove("scroll-locked");
    }
    renderCatalog();
    if (lastFocusedBeforeOverlay && typeof lastFocusedBeforeOverlay.focus === "function") {
      lastFocusedBeforeOverlay.focus();
    }
  }

  modalSizeOptions.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-modal-size]");
    if (!btn || !activeModalProductId) return;
    const prod = PRODUCTS.find((p) => p.id === activeModalProductId);
    if (!prod) return;
    const nextSize = btn.dataset.modalSize;
    cardState[prod.id].size = nextSize;
    const validPacks = getValidPackOptions(prod, nextSize);
    if (!validPacks.includes(cardState[prod.id].qty)) {
      cardState[prod.id].qty = pickClosestPack(validPacks, cardState[prod.id].qty);
    }
    renderProductModal();
  });

  modalFinishOptions.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-modal-finish]");
    if (!btn || !activeModalProductId) return;
    cardState[activeModalProductId].finish = btn.dataset.modalFinish;
    renderProductModal();
  });

  modalPackOptions.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-modal-qty]");
    if (!btn || !activeModalProductId) return;
    cardState[activeModalProductId].qty = clampQty(btn.dataset.modalQty, 1);
    renderProductModal();
  });

  modalCustomQty.addEventListener("input", () => {
    if (!activeModalProductId) return;
    const val = parseInt(modalCustomQty.value, 10);
    if (!Number.isFinite(val) || val < 1) return;
    cardState[activeModalProductId].qty = clampQty(val, 1);
    renderProductModal();
  });

  modalCustomQty.addEventListener("blur", () => {
    if (!activeModalProductId) return;
    modalCustomQty.value = String(cardState[activeModalProductId].qty);
  });

  modalAddToCartBtn.addEventListener("click", () => {
    const prod = PRODUCTS.find((p) => p.id === activeModalProductId);
    if (!prod) return;
    const st = cardState[prod.id];
    const price = calcItemPricing(prod, st.size, st.finish, st.qty);
    addToCart({
      key: `${prod.id}|${st.size}|${st.finish}`,
      productId: prod.id,
      name: prod.name,
      details: `${st.size} · ${st.finish}`,
      qty: st.qty,
      unitMin: price.unitMin,
      unitMax: price.unitMax,
    });
    showToast(`${st.qty}x ${prod.name} (${st.size}) adicionado à lista!`);
    closeProductModal();
  });

  closeProductModalBtn.addEventListener("click", closeProductModal);
  productModal.addEventListener("click", (e) => {
    if (e.target === productModal) closeProductModal();
  });

  // ============================================================
  // 9. SIMULADOR DE PAINEL CANALETADO
  // ============================================================
  const panelPresetGroup = document.getElementById("panelPresetGroup");
  const panelWidthRange = document.getElementById("panelWidthRange");
  const panelWidthInput = document.getElementById("panelWidthInput");
  const panelWidthReadout = document.getElementById("panelWidthReadout");
  const panelHeightRange = document.getElementById("panelHeightRange");
  const panelHeightInput = document.getElementById("panelHeightInput");
  const panelHeightReadout = document.getElementById("panelHeightReadout");
  const cardWidthRange = document.getElementById("cardWidthRange");
  const cardWidthReadout = document.getElementById("cardWidthReadout");
  const cardHeightRange = document.getElementById("cardHeightRange");
  const cardHeightReadout = document.getElementById("cardHeightReadout");
  const simHookType = document.getElementById("simHookType");
  const simHookSize = document.getElementById("simHookSize");
  const simHookFinish = document.getElementById("simHookFinish");
  const simAddStopLock = document.getElementById("simAddStopLock");
  const simAddPonteira = document.getElementById("simAddPonteira");
  const simSmartTip = document.getElementById("simSmartTip");
  const simBadgeDims = document.getElementById("simBadgeDims");
  const simSvgMount = document.getElementById("simSvgMount");
  const simMetricsGrid = document.getElementById("simMetricsGrid");
  const simEstimateNote = document.getElementById("simEstimateNote");
  const addSimToCartBtn = document.getElementById("addSimToCartBtn");

  const simState = {
    widthM: 2.44,
    heightM: 1.22,
    cardWcm: 10,
    cardHcm: 18,
    hookId: "simples-padrao",
    size: "15 cm",
    finish: "Zincado",
    addStopLock: false,
    addPonteira: true,
    lastResult: null,
  };

  function syncSimSelectsForHook() {
    const prod = PRODUCTS.find((p) => p.id === simState.hookId) || PRODUCTS[0];
    const validSizes = prod.sizes.map((s) => s.label);
    if (!validSizes.includes(simState.size)) {
      simState.size = validSizes.includes("15 cm") ? "15 cm" : validSizes[0];
    }
    simHookSize.innerHTML = validSizes
      .map((s) => `<option value="${escapeHtml(s)}" ${s === simState.size ? "selected" : ""}>${escapeHtml(s)}</option>`)
      .join("");

    if (!prod.finishes.includes(simState.finish)) {
      simState.finish = prod.finishes[0];
    }
    simHookFinish.innerHTML = prod.finishes
      .map((f) => `<option value="${escapeHtml(f)}" ${f === simState.finish ? "selected" : ""}>${escapeHtml(f)}</option>`)
      .join("");
  }

  function renderSimulator() {
    const wCm = Math.round(simState.widthM * 100);
    const hCm = Math.round(simState.heightM * 100);

    const usableW = Math.max(20, wCm - 8);
    const pitchX = simState.cardWcm + 2;
    const cols = Math.max(1, Math.floor(usableW / pitchX));

    const totalGrooves = Math.max(2, Math.floor((hCm - 10) / 10));
    const grooveStep = Math.max(1, Math.ceil((simState.cardHcm + 2) / 10));
    const rows = Math.max(1, Math.floor(totalGrooves / grooveStep));
    const exactHooks = cols * rows;
    const suggestedPack = chooseSuggestedPack(exactHooks);

    const prod = PRODUCTS.find((p) => p.id === simState.hookId) || PRODUCTS[0];
    const hookPrice = calcItemPricing(prod, simState.size, simState.finish, suggestedPack);

    const lockProd = PRODUCTS.find((p) => p.id === "stop-lock");
    const pontProd = PRODUCTS.find((p) => p.id === "ponteira-pvc");
    const is6mm = prod.id === "reforcado-6mm";
    const lengthCm = parseInt(simState.size, 10) || 15;

    let extraMin = 0;
    let extraMax = 0;
    if (simState.addStopLock && lockProd) {
      const lockLabel = is6mm ? "Trava Ø 6 mm (Reforçado)" : "Trava Ø 4,5–5 mm";
      const lp = calcItemPricing(lockProd, lockLabel, "Vermelho (Padrão)", suggestedPack);
      const keyP = calcItemPricing(lockProd, "Chave Magnética Neodímio", "Preto", 1);
      extraMin += lp.totalMin + keyP.totalMin;
      extraMax += lp.totalMax + keyP.totalMax;
    }
    if (simState.addPonteira && pontProd) {
      const pontLabel = is6mm ? "Ponteira PVC Ø 6 mm" : "Ponteira PVC Ø 4–5 mm";
      const pp = calcItemPricing(pontProd, pontLabel, "Preto", suggestedPack);
      extraMin += pp.totalMin;
      extraMax += pp.totalMax;
    }

    // Dica inteligente de engenharia do painel
    if (is6mm || lengthCm >= 25) {
      simSmartTip.innerHTML =
        "<strong>Dica técnica:</strong> Para ganchos de 6 mm ou acima de 25 cm (maior efeito alavanca), utilize <strong>friso de alumínio</strong> nas canaletas do MDF para evitar que o rasgo lasque com o peso.";
      simSmartTip.hidden = false;
    } else if (prod.id === "simples-leve" && lengthCm >= 20) {
      simSmartTip.innerHTML =
        "<strong>Dica técnica:</strong> Em 20 cm, se os blisters forem pesados, prefira o <strong>Simples Padrão (4,76 mm)</strong> para a ponta não ceder.";
      simSmartTip.hidden = false;
    } else {
      simSmartTip.hidden = true;
    }

    simState.lastResult = { cols, rows, exactHooks, suggestedPack, prod, hookPrice, is6mm };

    panelWidthReadout.textContent = formatMeters(simState.widthM);
    panelHeightReadout.textContent = formatMeters(simState.heightM);
    cardWidthReadout.textContent = `${simState.cardWcm} cm`;
    cardHeightReadout.textContent = `${simState.cardHcm} cm`;
    simBadgeDims.textContent = `${formatMeters(simState.widthM)} × ${formatMeters(simState.heightM)}`;

    const svgW = 480;
    const svgH = 212;
    const maxDrawW = 412;
    const maxDrawH = 152;
    const aspect = simState.widthM / simState.heightM;
    let drawW = maxDrawW;
    let drawH = drawW / aspect;
    if (drawH > maxDrawH) {
      drawH = maxDrawH;
      drawW = drawH * aspect;
    }
    const ox = (svgW - drawW) / 2;
    const oy = 26 + (maxDrawH - drawH) / 2;

    const visualGrooves = Math.min(22, totalGrooves);
    let groovesSvg = "";
    for (let g = 1; g <= visualGrooves; g += 1) {
      const gy = oy + (drawH / (visualGrooves + 1)) * g;
      groovesSvg += `<line x1="${ox.toFixed(1)}" y1="${gy.toFixed(1)}" x2="${(ox + drawW).toFixed(1)}" y2="${gy.toFixed(1)}" stroke="#D8D2C6" stroke-width="1"/>`;
    }

    const drawCols = Math.min(cols, 18);
    const drawRows = Math.min(rows, 9);
    const cellW = drawW / drawCols;
    const cellH = drawH / drawRows;
    const boxW = Math.max(4, Math.min(cellW * 0.72, 22));
    const boxH = Math.max(5, Math.min(cellH * 0.68, 26));
    let hooksSvg = "";
    for (let r = 0; r < drawRows; r += 1) {
      for (let c = 0; c < drawCols; c += 1) {
        const cx = ox + cellW * (c + 0.5);
        const cy = oy + cellH * (r + 0.32);
        hooksSvg += `<rect x="${(cx - boxW / 2).toFixed(1)}" y="${(cy + 2).toFixed(1)}" width="${boxW.toFixed(1)}" height="${boxH.toFixed(1)}" rx="1" fill="#ECF4F6" stroke="#1F4E5F" stroke-width="0.8"/>`;
        hooksSvg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.2" fill="#C84B24"/>`;
      }
    }

    const scaleHint =
      cols > drawCols || rows > drawRows
        ? ` · GRADE EXATA: ${cols} COL × ${rows} FIL`
        : "";

    simSvgMount.innerHTML = `
      <svg viewBox="0 0 ${svgW} ${svgH}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Simulação do painel canaletado de ${formatMeters(simState.widthM)} por ${formatMeters(simState.heightM)} comportando ${exactHooks} ganchos em ${cols} colunas e ${rows} fileiras">
        <line x1="${ox.toFixed(1)}" y1="14" x2="${(ox + drawW).toFixed(1)}" y2="14" stroke="#565C65" stroke-width="1"/>
        <text x="${(ox + drawW / 2).toFixed(1)}" y="11" text-anchor="middle" fill="#15171A" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700">${formatMeters(simState.widthM)} (${cols} colunas)</text>
        <rect x="${ox.toFixed(1)}" y="${oy.toFixed(1)}" width="${drawW.toFixed(1)}" height="${drawH.toFixed(1)}" fill="#FAF9F6" stroke="#15171A" stroke-width="1.6"/>
        ${groovesSvg}
        ${hooksSvg}
        <text x="${(svgW / 2).toFixed(1)}" y="198" text-anchor="middle" fill="#565C65" font-family="JetBrains Mono, monospace" font-size="8.8">
          ${rows} FILEIRAS ÚTEIS · ${exactHooks} GANCHOS EXATOS${scaleHint}
        </text>
      </svg>`;

    const totalMin = hookPrice.totalMin + extraMin;
    const totalMax = hookPrice.totalMax + extraMax;

    simMetricsGrid.innerHTML = `
      <div class="sim-metric">
        <span class="mono-label">CABEM NO PAINEL</span>
        <strong>${exactHooks} ganchos</strong>
        <span>${cols} col × ${rows} fileiras</span>
      </div>
      <div class="sim-metric">
        <span class="mono-label">LOTE IDEAL</span>
        <strong>${suggestedPack} un.</strong>
        <span>${hookPrice.discountPct > 0 ? `-${hookPrice.discountPct}% atacado` : "Varejo"}</span>
      </div>
      <div class="sim-metric">
        <span class="mono-label">UNITÁRIO REF.</span>
        <strong>${formatBRL(hookPrice.unitMin)}</strong>
        <span>a ${formatBRL(hookPrice.unitMax)}/un</span>
      </div>
      <div class="sim-metric">
        <span class="mono-label">LOTE ESTIMADO</span>
        <strong>${formatBRL(totalMin, 0)}–${formatBRL(totalMax, 0)}</strong>
        <span>${simState.addStopLock || simState.addPonteira ? "c/ acessórios" : "só ganchos"}</span>
      </div>`;

    const extrasLabel = [
      simState.addStopLock ? `${suggestedPack}x Stop Lock + 1x Chave Mag.` : "",
      simState.addPonteira ? `${suggestedPack}x Ponteira PVC` : "",
    ]
      .filter(Boolean)
      .join(" + ");

    simEstimateNote.innerHTML = `Lote sugerido: <strong>${suggestedPack}x ${escapeHtml(prod.name)} ${escapeHtml(simState.size)} (${escapeHtml(simState.finish)})</strong>${extrasLabel ? ` + ${escapeHtml(extrasLabel)}` : ""}.`;
  }

  function updatePanelDim(axis, rawVal) {
    const num = parseFloat(String(rawVal).replace(",", "."));
    if (!Number.isFinite(num)) return;
    if (axis === "w") {
      simState.widthM = clamp(Number(num.toFixed(2)), 0.6, 6.1);
      panelWidthRange.value = String(simState.widthM);
      panelWidthInput.value = String(simState.widthM);
    } else {
      simState.heightM = clamp(Number(num.toFixed(2)), 0.6, 2.44);
      panelHeightRange.value = String(simState.heightM);
      panelHeightInput.value = String(simState.heightM);
    }
    panelPresetGroup.querySelectorAll("[data-panel-preset]").forEach((b) => {
      const [pw, ph] = b.dataset.panelPreset.split(",").map(Number);
      b.classList.toggle("active", Math.abs(pw - simState.widthM) < 0.01 && Math.abs(ph - simState.heightM) < 0.01);
    });
    renderSimulator();
  }

  panelPresetGroup.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-panel-preset]");
    if (!btn) return;
    const [w, h] = btn.dataset.panelPreset.split(",").map(Number);
    updatePanelDim("w", w);
    updatePanelDim("h", h);
  });

  panelWidthRange.addEventListener("input", () => updatePanelDim("w", panelWidthRange.value));
  panelWidthInput.addEventListener("change", () => {
    if (!panelWidthInput.value.trim()) panelWidthInput.value = String(simState.widthM);
    updatePanelDim("w", panelWidthInput.value);
  });
  panelHeightRange.addEventListener("input", () => updatePanelDim("h", panelHeightRange.value));
  panelHeightInput.addEventListener("change", () => {
    if (!panelHeightInput.value.trim()) panelHeightInput.value = String(simState.heightM);
    updatePanelDim("h", panelHeightInput.value);
  });
  cardWidthRange.addEventListener("input", () => {
    simState.cardWcm = clamp(parseInt(cardWidthRange.value, 10) || 10, 6, 24);
    renderSimulator();
  });
  cardHeightRange.addEventListener("input", () => {
    simState.cardHcm = clamp(parseInt(cardHeightRange.value, 10) || 18, 10, 36);
    renderSimulator();
  });
  simHookType.addEventListener("change", () => {
    simState.hookId = simHookType.value;
    syncSimSelectsForHook();
    renderSimulator();
  });
  simHookSize.addEventListener("change", () => {
    simState.size = simHookSize.value;
    renderSimulator();
  });
  simHookFinish.addEventListener("change", () => {
    simState.finish = simHookFinish.value;
    renderSimulator();
  });
  simAddStopLock.addEventListener("change", () => {
    simState.addStopLock = simAddStopLock.checked;
    renderSimulator();
  });
  simAddPonteira.addEventListener("change", () => {
    simState.addPonteira = simAddPonteira.checked;
    renderSimulator();
  });

  addSimToCartBtn.addEventListener("click", () => {
    if (!simState.lastResult) return;
    const { prod, suggestedPack, hookPrice, is6mm } = simState.lastResult;

    addToCart({
      key: `${prod.id}|${simState.size}|${simState.finish}`,
      productId: prod.id,
      name: prod.name,
      details: `${simState.size} · ${simState.finish}`,
      qty: suggestedPack,
      unitMin: hookPrice.unitMin,
      unitMax: hookPrice.unitMax,
    });

    if (simState.addStopLock) {
      const lockProd = PRODUCTS.find((p) => p.id === "stop-lock");
      const lockLabel = is6mm ? "Trava Ø 6 mm (Reforçado)" : "Trava Ø 4,5–5 mm";
      const lp = calcItemPricing(lockProd, lockLabel, "Vermelho (Padrão)", suggestedPack);
      addToCart({
        key: `stop-lock|${lockLabel}|Vermelho (Padrão)`,
        productId: "stop-lock",
        name: "Trava Stop Lock & Chave",
        details: `${lockLabel} · Vermelho (Padrão)`,
        qty: suggestedPack,
        unitMin: lp.unitMin,
        unitMax: lp.unitMax,
      });
      const kp = calcItemPricing(lockProd, "Chave Magnética Neodímio", "Preto", 1);
      addToCart({
        key: `stop-lock|Chave Magnética Neodímio|Preto`,
        productId: "stop-lock",
        name: "Trava Stop Lock & Chave",
        details: `Chave Magnética Neodímio · Preto`,
        qty: 1,
        unitMin: kp.unitMin,
        unitMax: kp.unitMax,
      });
    }

    if (simState.addPonteira) {
      const pontProd = PRODUCTS.find((p) => p.id === "ponteira-pvc");
      const pontLabel = is6mm ? "Ponteira PVC Ø 6 mm" : "Ponteira PVC Ø 4–5 mm";
      const pp = calcItemPricing(pontProd, pontLabel, "Preto", suggestedPack);
      addToCart({
        key: `ponteira-pvc|${pontLabel}|Preto`,
        productId: "ponteira-pvc",
        name: "Ponteira PVC & Porta-Etiqueta",
        details: `${pontLabel} · Preto`,
        qty: suggestedPack,
        unitMin: pp.unitMin,
        unitMax: pp.unitMax,
      });
    }

    showToast(`Lote de ${suggestedPack} ganchos adicionado à lista!`);
  });

  // ============================================================
  // 10. GUIA TÉCNICO: CORTE SVG, BITOLAS & KITS PRONTOS
  // ============================================================
  const heroProfileCode = document.getElementById("heroProfileCode");
  const heroProfileSpec = document.getElementById("heroProfileSpec");
  const heroSvgMount = document.getElementById("heroSvgMount");
  const heroProfileSwitch = document.getElementById("heroProfileSwitch");
  const gaugeSelector = document.getElementById("gaugeSelector");
  const gaugeDetailMount = document.getElementById("gaugeDetailMount");
  const combosGrid = document.getElementById("combosGrid");

  function renderHeroProfile(key) {
    const data = HERO_PROFILE_DATA[key] || HERO_PROFILE_DATA.simples;
    heroProfileCode.textContent = data.code;
    heroProfileSpec.textContent = data.spec;
    heroSvgMount.innerHTML = data.svg;
    heroProfileSwitch.querySelectorAll("[data-hero-profile]").forEach((btn) => {
      const active = btn.dataset.heroProfile === key;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  heroProfileSwitch.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-hero-profile]");
    if (!btn) return;
    renderHeroProfile(btn.dataset.heroProfile);
  });

  const GAUGE_DATA = {
    leve: {
      title: "Arame Leve Ø 3,8 – 4,0 mm",
      desc: "Menor custo unitário para grandes volumes de produtos leves em cartelas plásticas ou papelão.",
      radius: 13,
      rows: [
        { len: "5 a 10 cm", load: "até 2,5 kg", use: "Bijuterias, lacinhos, pilhas" },
        { len: "15 cm", load: "até 2,0 kg", use: "Capinhas leves, papelaria" },
        { len: "20 cm", load: "até 1,5 kg", use: "Acessórios de baixo peso" },
      ],
      tip: "Dica técnica: acima de 20 cm ou para caixas mais pesadas, migre para o arame 4,76 mm para evitar que a ponta ceda.",
    },
    padrao: {
      title: "Arame Padrão Comercial Ø 4,2 – 4,76 mm",
      desc: "O padrão mais vendido em São Paulo. Equilíbrio entre rigidez, compatibilidade com Stop Lock e ótimo preço no atacado.",
      radius: 18,
      rows: [
        { len: "5 a 15 cm", load: "até 5,0 kg", use: "Celulares, cabos, fones, farmácia" },
        { len: "20 cm", load: "até 4,0 kg", use: "Blisters médios, cosméticos" },
        { len: "25 a 30 cm", load: "até 3,0 kg", use: "Estoque profundo na haste" },
      ],
      tip: "Dica técnica: funciona direto em MDF 18mm ou PVC. Aceita trava antifurto Stop Lock Ø 4,5–5 mm sem folga.",
    },
    reforcado: {
      title: "Arame Grosso Reforçado Ø 5,0 – 6,0 mm",
      desc: "Chapa de encaixe mais larga + haste grossa. Projetado para lojas de ferramentas, autopeças e pet shop.",
      radius: 24,
      rows: [
        { len: "10 a 15 cm", load: "até 12,0 kg", use: "Alicates, chaves, peitorais pet" },
        { len: "20 cm", load: "até 10,0 kg", use: "Embalagens pesadas, peças" },
        { len: "25 a 30 cm", load: "até 8,0 kg", use: "Ferragens longas em estoque" },
      ],
      tip: "Atenção ao painel: acima de 6 kg por gancho, use friso de alumínio dentro da canaleta MDF para o rasgo não lascar.",
    },
  };

  const COMBOS = [
    {
      id: "combo-celulares",
      tag: "CELULARES & ACESSÓRIOS",
      title: "Kit Loja de Celulares + Antifurto",
      bullets: [
        "100x Gancho Duplo c/ Porta-Preço 15 cm (Branco Epóxi)",
        "100x Trava Stop Lock Ø 4,5–5 mm (Vermelho)",
        "1x Chave Magnética Neodímio",
      ],
      items: [
        { productId: "duplo-etiqueta", size: "15 cm", finish: "Branco Epóxi", qty: 100 },
        { productId: "stop-lock", size: "Trava Ø 4,5–5 mm", finish: "Vermelho (Padrão)", qty: 100 },
        { productId: "stop-lock", size: "Chave Magnética Neodímio", finish: "Preto", qty: 1 },
      ],
    },
    {
      id: "combo-variedades",
      tag: "VARIEDADES & PAPELARIA",
      title: "Kit Variedades / Papelaria (150 un.)",
      bullets: [
        "100x Gancho Simples Padrão 15 cm (Zincado)",
        "50x Gancho Simples Padrão 20 cm (Zincado)",
        "150x Ponteira PVC Ø 4–5 mm (Preto)",
      ],
      items: [
        { productId: "simples-padrao", size: "15 cm", finish: "Zincado", qty: 100 },
        { productId: "simples-padrao", size: "20 cm", finish: "Zincado", qty: 50 },
        { productId: "ponteira-pvc", size: "Ponteira PVC Ø 4–5 mm", finish: "Preto", qty: 150 },
      ],
    },
    {
      id: "combo-ferragens",
      tag: "FERRAGENS & PET SHOP",
      title: "Kit Carga Pesada Reforçado 6 mm",
      bullets: [
        "50x Gancho Reforçado 6 mm · 15 cm (Preto Epóxi)",
        "50x Gancho Reforçado 6 mm · 20 cm (Preto Epóxi)",
        "100x Ponteira PVC Ø 6 mm (Preto)",
      ],
      items: [
        { productId: "reforcado-6mm", size: "15 cm", finish: "Preto Epóxi", qty: 50 },
        { productId: "reforcado-6mm", size: "20 cm", finish: "Preto Epóxi", qty: 50 },
        { productId: "ponteira-pvc", size: "Ponteira PVC Ø 6 mm", finish: "Preto", qty: 100 },
      ],
    },
  ];

  function renderGauge(key) {
    const g = GAUGE_DATA[key] || GAUGE_DATA.padrao;
    gaugeSelector.querySelectorAll("[data-gauge]").forEach((btn) => {
      const active = btn.dataset.gauge === key;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    gaugeDetailMount.innerHTML = `
      <div class="bitola-top">
        <div class="bitola-svg-box">
          <svg viewBox="0 0 96 86" fill="none" aria-hidden="true">
            <circle cx="48" cy="38" r="${g.radius}" fill="#1F4E5F" fill-opacity="0.22" stroke="#15171A" stroke-width="2.2"/>
            <line x1="${48 - g.radius}" y1="38" x2="${48 + g.radius}" y2="38" stroke="#C84B24" stroke-width="1.4" stroke-dasharray="2 2"/>
            <text x="48" y="76" text-anchor="middle" fill="#15171A" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700">SEÇÃO REAL</text>
          </svg>
        </div>
        <div>
          <h3>${escapeHtml(g.title)}</h3>
          <p class="bitola-desc">${escapeHtml(g.desc)}</p>
        </div>
      </div>

      <table class="load-table">
        <thead>
          <tr>
            <th>Comprimento</th>
            <th>Carga segura</th>
            <th>Aplicação indicada</th>
          </tr>
        </thead>
        <tbody>
          ${g.rows
            .map(
              (r) => `
                <tr>
                  <td><strong>${escapeHtml(r.len)}</strong></td>
                  <td>${escapeHtml(r.load)}</td>
                  <td>${escapeHtml(r.use)}</td>
                </tr>`
            )
            .join("")}
        </tbody>
      </table>

      <div class="bitola-tip">${escapeHtml(g.tip)}</div>`;
  }

  gaugeSelector.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-gauge]");
    if (!btn) return;
    renderGauge(btn.dataset.gauge);
  });

  function renderCombos() {
    combosGrid.innerHTML = COMBOS.map((combo) => {
      let minSum = 0;
      let maxSum = 0;
      combo.items.forEach((ci) => {
        const prod = PRODUCTS.find((p) => p.id === ci.productId);
        if (!prod) return;
        const pr = calcItemPricing(prod, ci.size, ci.finish, ci.qty);
        minSum += pr.totalMin;
        maxSum += pr.totalMax;
      });
      return `
        <article class="combo-card">
          <div class="combo-top">
            <span class="card-tag">${escapeHtml(combo.tag)}</span>
            <h3>${escapeHtml(combo.title)}</h3>
            <span class="combo-price">Ref. ${formatBRL(minSum, 0)} – ${formatBRL(maxSum, 0)}</span>
          </div>
          <ul class="combo-items-list">
            ${combo.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
          </ul>
          <div class="combo-foot">
            <button type="button" class="btn btn-primary btn-block" data-add-combo="${escapeHtml(combo.id)}">
              + Adicionar kit à lista
            </button>
          </div>
        </article>`;
    }).join("");
  }

  combosGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add-combo]");
    if (!btn) return;
    const combo = COMBOS.find((c) => c.id === btn.dataset.addCombo);
    if (!combo) return;
    combo.items.forEach((ci) => {
      const prod = PRODUCTS.find((p) => p.id === ci.productId);
      if (!prod) return;
      const pr = calcItemPricing(prod, ci.size, ci.finish, ci.qty);
      addToCart({
        key: `${prod.id}|${ci.size}|${ci.finish}`,
        productId: prod.id,
        name: prod.name,
        details: `${ci.size} · ${ci.finish}`,
        qty: ci.qty,
        unitMin: pr.unitMin,
        unitMax: pr.unitMax,
      });
    });
    showToast(`${combo.title} adicionado à lista!`);
  });

  // ============================================================
  // 11. RENDERIZAÇÃO DA LISTA DE ORÇAMENTO, BADGES E DRAWER
  // ============================================================
  const cartCount = document.getElementById("cartCount");
  const desktopQuoteBadge = document.getElementById("desktopQuoteBadge");
  const mobileQuoteBadge = document.getElementById("mobileQuoteBadge");
  const inlineCartCountLabel = document.getElementById("inlineCartCountLabel");
  const clearCartInlineBtn = document.getElementById("clearCartInlineBtn");
  const inlineCartList = document.getElementById("inlineCartList");
  const inlineCartEstimate = document.getElementById("inlineCartEstimate");
  const drawerSubtitle = document.getElementById("drawerSubtitle");
  const drawerCartList = document.getElementById("drawerCartList");
  const drawerEstimate = document.getElementById("drawerEstimate");
  const clearCartDrawerBtn = document.getElementById("clearCartDrawerBtn");

  function renderCartMarkup() {
    if (cart.length === 0) {
      return `
        <div class="cart-empty">
          <span>Sua lista ainda está vazia. Escolha modelos no Catálogo, use o Simulador ou envie sua dúvida direto pelo formulário.</span>
          <button type="button" class="btn btn-secondary" data-go-tab="catalogo">Explorar Catálogo</button>
        </div>`;
    }
    return cart
      .map(
        (it) => `
          <div class="cart-item" data-cart-key="${escapeHtml(it.key)}">
            <div class="cart-item-info">
              <strong>${escapeHtml(it.name)}</strong>
              <span>${escapeHtml(it.details)}${it.unitMin > 0 ? ` · ref. ${formatBRL(it.unitMin * it.qty, 0)}–${formatBRL(it.unitMax * it.qty, 0)}` : ""}</span>
            </div>
            <div class="cart-item-controls">
              <button type="button" class="qty-btn" data-qty-delta="-1" aria-label="Diminuir quantidade">−</button>
              <input type="number" class="qty-input" data-qty-input min="1" max="99999" inputmode="numeric" value="${it.qty}" aria-label="Quantidade de ${escapeHtml(it.name)}" />
              <button type="button" class="qty-btn" data-qty-delta="1" aria-label="Aumentar quantidade">+</button>
              <button type="button" class="remove-btn" data-remove-item aria-label="Remover item">&times;</button>
            </div>
          </div>`
      )
      .join("");
  }

  function renderCart() {
    const totalPieces = cart.reduce((acc, it) => acc + it.qty, 0);
    const totalMin = cart.reduce((acc, it) => acc + it.unitMin * it.qty, 0);
    const totalMax = cart.reduce((acc, it) => acc + it.unitMax * it.qty, 0);
    const hasItems = cart.length > 0;

    cartCount.textContent = String(cart.length);
    cartCount.classList.toggle("has-items", hasItems);

    desktopQuoteBadge.textContent = String(cart.length);
    desktopQuoteBadge.hidden = !hasItems;
    mobileQuoteBadge.textContent = String(cart.length);
    mobileQuoteBadge.hidden = !hasItems;

    inlineCartCountLabel.textContent = !hasItems
      ? "0 ITENS NA LISTA"
      : `${cart.length} ${cart.length === 1 ? "ITEM" : "ITENS"} · ${totalPieces} PEÇAS`;
    drawerSubtitle.textContent = `${cart.length} ${cart.length === 1 ? "item" : "itens"} · ${totalPieces} peças`;

    const markup = renderCartMarkup();
    inlineCartList.innerHTML = markup;
    drawerCartList.innerHTML = markup;

    clearCartInlineBtn.hidden = !hasItems;
    clearCartDrawerBtn.hidden = !hasItems;

    if (hasItems && totalMin > 0) {
      const estHtml = `<span>Faixa de referência (${totalPieces} peças):</span><strong>${formatBRL(totalMin, 0)} – ${formatBRL(totalMax, 0)}</strong>`;
      inlineCartEstimate.innerHTML = estHtml;
      inlineCartEstimate.hidden = false;
      drawerEstimate.innerHTML = estHtml;
      drawerEstimate.hidden = false;
    } else {
      inlineCartEstimate.hidden = true;
      drawerEstimate.hidden = true;
    }
  }

  function handleCartClick(e) {
    if (e.target.closest("[data-go-tab]")) {
      if (!cartDrawer.hidden) closeDrawer();
      return;
    }
    const row = e.target.closest("[data-cart-key]");
    if (!row) return;
    const key = row.dataset.cartKey;
    const deltaBtn = e.target.closest("[data-qty-delta]");
    if (deltaBtn) {
      stepCartQty(key, parseInt(deltaBtn.dataset.qtyDelta, 10));
      return;
    }
    if (e.target.closest("[data-remove-item]")) {
      removeCartItem(key);
    }
  }

  function handleCartQtyChange(e) {
    const input = e.target.closest("[data-qty-input]");
    if (!input) return;
    const row = input.closest("[data-cart-key]");
    if (!row) return;
    setCartQty(row.dataset.cartKey, input.value);
  }

  inlineCartList.addEventListener("click", handleCartClick);
  drawerCartList.addEventListener("click", handleCartClick);
  inlineCartList.addEventListener("change", handleCartQtyChange);
  drawerCartList.addEventListener("change", handleCartQtyChange);
  clearCartInlineBtn.addEventListener("click", clearCart);
  clearCartDrawerBtn.addEventListener("click", clearCart);

  // ============================================================
  // 12. OVERLAYS (DRAWER, MODAL DE SUCESSO) & FOCO ACESSÍVEL
  // ============================================================
  const openCartBtn = document.getElementById("openCartBtn");
  const closeCartBtn = document.getElementById("closeCartBtn");
  const cartBackdrop = document.getElementById("cartBackdrop");
  const cartDrawer = document.getElementById("cartDrawer");
  const goToQuoteBtn = document.getElementById("goToQuoteBtn");
  const successModal = document.getElementById("successModal");
  const successModalText = document.getElementById("successModalText");
  const modalWhatsappLink = document.getElementById("modalWhatsappLink");
  const closeModalBtn = document.getElementById("closeModalBtn");

  function openDrawer(triggerEl) {
    lastFocusedBeforeOverlay = triggerEl || document.activeElement;
    cartBackdrop.hidden = false;
    cartDrawer.hidden = false;
    openCartBtn.setAttribute("aria-expanded", "true");
    document.body.classList.add("scroll-locked");
    closeCartBtn.focus();
  }

  function closeDrawer() {
    cartBackdrop.hidden = true;
    cartDrawer.hidden = true;
    openCartBtn.setAttribute("aria-expanded", "false");
    if (successModal.hidden && productModal.hidden) {
      document.body.classList.remove("scroll-locked");
    }
    if (lastFocusedBeforeOverlay && typeof lastFocusedBeforeOverlay.focus === "function") {
      lastFocusedBeforeOverlay.focus();
    }
  }

  function openSuccessModal(triggerEl) {
    lastFocusedBeforeOverlay = triggerEl || document.activeElement;
    successModal.hidden = false;
    document.body.classList.add("scroll-locked");
    modalWhatsappLink.focus();
  }

  function closeSuccessModal() {
    successModal.hidden = true;
    if (cartDrawer.hidden && productModal.hidden) {
      document.body.classList.remove("scroll-locked");
    }
    if (lastFocusedBeforeOverlay && typeof lastFocusedBeforeOverlay.focus === "function") {
      lastFocusedBeforeOverlay.focus();
    }
  }

  function trapFocusInDialog(e, container) {
    if (e.key !== "Tab") return;
    const focusables = Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => !el.hidden && el.offsetParent !== null);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  openCartBtn.addEventListener("click", () => openDrawer(openCartBtn));
  closeCartBtn.addEventListener("click", closeDrawer);
  cartBackdrop.addEventListener("click", closeDrawer);
  closeModalBtn.addEventListener("click", closeSuccessModal);
  successModal.addEventListener("click", (e) => {
    if (e.target === successModal) closeSuccessModal();
  });

  goToQuoteBtn.addEventListener("click", () => {
    closeDrawer();
    setActiveTab("orcamento");
    setTimeout(() => {
      const nomeEl = document.getElementById("nome");
      if (nomeEl) nomeEl.focus({ preventScroll: true });
    }, 120);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!successModal.hidden) {
        closeSuccessModal();
      } else if (!productModal.hidden) {
        closeProductModal();
      } else if (!cartDrawer.hidden) {
        closeDrawer();
      }
      return;
    }
    if (!successModal.hidden) {
      trapFocusInDialog(e, successModal);
    } else if (!productModal.hidden) {
      trapFocusInDialog(e, productModal);
    } else if (!cartDrawer.hidden) {
      trapFocusInDialog(e, cartDrawer);
    }
  });

  // ============================================================
  // 13. FORMULÁRIO, GOOGLE SHEETS (8 CHAVES) & WHATSAPP
  // ============================================================
  const quoteForm = document.getElementById("quoteForm");
  const formFeedback = document.getElementById("formFeedback");
  const submitQuoteBtn = document.getElementById("submitQuoteBtn");
  const nomeInput = document.getElementById("nome");
  const whatsappInput = document.getElementById("whatsapp");
  const cidadeInput = document.getElementById("cidade");
  const segmentoInput = document.getElementById("segmento");
  const tipoServicoInput = document.getElementById("tipoServico");
  const observacoesInput = document.getElementById("observacoes");

  whatsappInput.addEventListener("input", () => {
    whatsappInput.value = formatPhoneMask(whatsappInput.value);
  });

  [nomeInput, whatsappInput, cidadeInput, segmentoInput, tipoServicoInput].forEach((field) => {
    field.addEventListener("input", () => field.removeAttribute("aria-invalid"));
    field.addEventListener("change", () => field.removeAttribute("aria-invalid"));
  });

  function buildItemsPlainText() {
    if (cart.length === 0) return "Cotação de ganchos p/ painel canaletado (itens a definir)";
    return cart.map((it) => `${it.qty}x ${it.name} (${it.details})`).join(" | ");
  }

  function buildWhatsappMessage(payload) {
    const itemsLines =
      cart.length === 0
        ? "• A definir no atendimento (ganchos para painel canaletado)"
        : cart.map((it) => `• *${it.qty}x* ${it.name} — ${it.details}`).join("\n");

    const lines = [
      `Olá! Quero orçamento de *Ganchos para Painel Canaletado* com a *${cfg.nomeEmpresa}* 👇`,
      "",
      `👤 *Cliente:* ${payload.nome}`,
      `📱 *WhatsApp:* ${payload.whatsapp}`,
      `📍 *Cidade/Bairro:* ${payload.cidade}`,
      `🏪 *Ramo da Loja:* ${payload.segmento}`,
      `📦 *Modalidade:* ${payload.tipoServico}`,
      "",
      `🪝 *Itens selecionados:*`,
      itemsLines,
    ];

    if (payload.observacoes) {
      lines.push("", "📝 *Observações / CEP:*", payload.observacoes);
    }

    return lines.join("\n");
  }

  function validateForm() {
    const checks = [
      { el: nomeInput, valid: nomeInput.value.trim().length >= 2, msg: "Informe seu nome (mínimo 2 caracteres)." },
      { el: whatsappInput, valid: isValidBrWhatsapp(whatsappInput.value), msg: "Informe um WhatsApp válido com DDD (10 ou 11 dígitos)." },
      { el: cidadeInput, valid: cidadeInput.value.trim().length >= 2, msg: "Informe sua cidade ou bairro." },
      { el: segmentoInput, valid: segmentoInput.value.trim().length > 0, msg: "Selecione o ramo da loja." },
      { el: tipoServicoInput, valid: tipoServicoInput.value.trim().length > 0, msg: "Selecione o tipo de compra ou entrega." },
    ];

    let firstInvalid = null;
    for (const check of checks) {
      if (!check.valid) {
        check.el.setAttribute("aria-invalid", "true");
        if (!firstInvalid) firstInvalid = check;
      } else {
        check.el.removeAttribute("aria-invalid");
      }
    }

    if (firstInvalid) {
      formFeedback.textContent = firstInvalid.msg;
      formFeedback.className = "form-feedback error";
      firstInvalid.el.focus();
      return false;
    }
    return true;
  }

  quoteForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    formFeedback.textContent = "";
    formFeedback.className = "form-feedback";
    if (!validateForm()) return;

    isSubmitting = true;
    const rawPayload = {
      nome: nomeInput.value.trim(),
      whatsapp: formatPhoneMask(whatsappInput.value.trim()),
      cidade: cidadeInput.value.trim(),
      segmento: segmentoInput.value.trim(),
      tipoServico: tipoServicoInput.value.trim(),
      itensResumo: buildItemsPlainText(),
      observacoes: observacoesInput.value.trim(),
      totalItens: cart.reduce((acc, it) => acc + it.qty, 0),
    };

    const sheetPayload = {
      nome: sanitizeSheetCell(rawPayload.nome),
      whatsapp: sanitizeSheetCell(rawPayload.whatsapp),
      cidade: sanitizeSheetCell(rawPayload.cidade),
      segmento: sanitizeSheetCell(rawPayload.segmento),
      tipoServico: sanitizeSheetCell(rawPayload.tipoServico),
      itensResumo: sanitizeSheetCell(rawPayload.itensResumo),
      observacoes: sanitizeSheetCell(rawPayload.observacoes),
      totalItens: Number(rawPayload.totalItens || 0),
    };

    const originalLabel = submitQuoteBtn.innerHTML;
    submitQuoteBtn.disabled = true;
    submitQuoteBtn.textContent = "Preparando orçamento...";

    let sheetRequestAttempted = false;
    let sheetRequestError = false;

    if (cfg.googleSheetsWebAppUrl && /^https?:\/\//i.test(cfg.googleSheetsWebAppUrl)) {
      sheetRequestAttempted = true;
      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 7000) : null;
      try {
        await fetch(cfg.googleSheetsWebAppUrl, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(sheetPayload),
          signal: controller ? controller.signal : undefined,
        });
      } catch (err) {
        sheetRequestError = true;
        console.warn("Aviso no envio para planilha:", err);
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    }

    try {
      const saved = JSON.parse(localStorage.getItem("orcamentos_enviados") || "[]");
      const safeHistory = Array.isArray(saved) ? saved.slice(-19) : [];
      safeHistory.push({ ...rawPayload, criadoEm: new Date().toISOString() });
      localStorage.setItem("orcamentos_enviados", JSON.stringify(safeHistory));
    } catch {
      // Ignora erro de storage
    }

    lastSummaryText = buildWhatsappMessage(rawPayload);
    const cleanPhone = (cfg.whatsappNumero || "").replace(/\D/g, "");
    const hasValidPhone = cleanPhone.length >= 10;

    if (hasValidPhone) {
      modalWhatsappLink.href = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lastSummaryText)}`;
      modalWhatsappLink.removeAttribute("aria-disabled");
      modalWhatsappLink.classList.remove("disabled");
      modalWhatsappLink.textContent = "Abrir Resumo no WhatsApp";
    } else {
      modalWhatsappLink.href = "#orcamento";
      modalWhatsappLink.setAttribute("aria-disabled", "true");
      modalWhatsappLink.classList.add("disabled");
      modalWhatsappLink.textContent = "Configure whatsappNumero em config.js";
    }

    if (sheetRequestAttempted && !sheetRequestError) {
      successModalText.textContent =
        "Enviamos sua solicitação para nossa equipe de atendimento. Clique abaixo para abrir o resumo pronto no WhatsApp e agilizar o preço fechado.";
    } else if (sheetRequestError) {
      successModalText.textContent =
        "Não foi possível confirmar o registro automático na planilha agora, mas o resumo do pedido está pronto! Envie direto no WhatsApp abaixo ou copie o texto.";
    } else {
      successModalText.textContent =
        "Resumo do orçamento pronto! Clique abaixo para enviar direto no WhatsApp da nossa equipe ou copie o texto.";
    }

    formFeedback.textContent = "Orçamento preparado! Use o botão do WhatsApp na janela aberta.";
    formFeedback.className = "form-feedback success";

    submitQuoteBtn.disabled = false;
    submitQuoteBtn.innerHTML = originalLabel;
    isSubmitting = false;

    openSuccessModal(submitQuoteBtn);
  });

  async function copyTextWithFallback(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Segue para fallback
      }
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }

  document.getElementById("copySummaryBtn").addEventListener("click", async () => {
    const ok = await copyTextWithFallback(lastSummaryText);
    showToast(ok ? "Resumo copiado!" : "Não foi possível copiar automaticamente.");
  });

  modalWhatsappLink.addEventListener("click", (e) => {
    if (modalWhatsappLink.getAttribute("aria-disabled") === "true") {
      e.preventDefault();
      showToast("Número do WhatsApp não configurado em config.js.");
    }
  });

  // ============================================================
  // 14. INICIALIZAÇÃO
  // ============================================================
  renderHeroProfile("simples");
  renderCatalog();
  syncGlobalPackHighlight();
  syncSimSelectsForHook();
  renderSimulator();
  renderGauge("padrao");
  renderCombos();
  renderCart();

  const initialHash = window.location.hash.replace("#", "").toLowerCase();
  setActiveTab(VALID_TABS.includes(initialHash) ? initialHash : "catalogo", {
    updateHash: false,
    scrollTop: false,
  });
})();
