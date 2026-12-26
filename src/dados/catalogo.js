// ============================================================================
// CATÁLOGO OFICIAL ANDREXPO
// ----------------------------------------------------------------------------
// Reúne os 9 produtos/linhas de exposição e acessórios, os kits prontos por
// segmento (combos), as especificações técnicas de encaixe e o guia de
// acabamentos (Branco, Zincado e Cromado).
//
// Como editar preços ou medidas:
// - Cada produto possui uma lista `sizes`, com `label`, `min` e `max` (em R$).
// - Os valores `min` e `max` representam a faixa unitária no acabamento base
//   antes da aplicação do desconto progressivo por volume (ver `precos.js`).
// ============================================================================

/**
 * Categorias exibidas nos filtros da vitrine do catálogo.
 */
export const CATEGORIAS_CATALOGO = [
  { id: "todos", rotulo: "Todos" },
  { id: "painel", rotulo: "Painel (L)" },
  { id: "regua", rotulo: "Régua (U)" },
  { id: "expositores", rotulo: "Expositores" },
  { id: "acessorios", rotulo: "Acessórios" },
];

/**
 * Estrutura principal do catálogo Andrexpo.
 */
export const CATALOGO_ANDREXPO = {
  // Os 3 primeiros produtos correspondem aos modelos de referência:
  // 1) Gancho para Painel Canaletado (chapa em L)
  // 2) Gancho para Régua (encaixe em U)
  // 3) Barra Expositora 40cm com 12 Pinos Pretos
  produtos: [
    {
      id: "gancho-painel-canaletado",
      category: "painel",
      mountType: "slatwall",
      badge: "PAINEL CANALETADO · Ø 4,76 MM",
      name: "Gancho para Painel Canaletado",
      use: "Chapa em L p/ MDF/PVC · Capinhas, cabos, papelaria e blisters (3–5 kg)",
      keywords:
        "painel canaletado slatwall chapa l 4.76mm 4,76mm branco zincado cromado 5cm 10cm 15cm 20cm 25cm 30cm",
      destaqueCurto: "Chapa em L p/ MDF/PVC · 5cm a 30cm",
      sizes: [
        { label: "5cm", min: 1.05, max: 1.40 },
        { label: "10cm", min: 1.20, max: 1.60 },
        { label: "15cm", min: 1.35, max: 1.80 },
        { label: "20cm", min: 1.55, max: 2.10 },
        { label: "25cm", min: 1.85, max: 2.40 },
        { label: "30cm", min: 2.15, max: 2.80 },
      ],
      defaultSize: "15cm",
      finishes: ["Branco", "Zincado", "Cromado"],
      packOptions: [1, 25, 50, 100, 200, 500],
      defaultPack: 100,
    },
    {
      id: "gancho-regua",
      category: "regua",
      mountType: "regua",
      badge: "ENCAIXE RÉGUA · Ø 4,76 MM",
      name: "Gancho para Régua",
      use: "Encaixe traseiro em U p/ barra ou régua expositora · Mesmos tamanhos (3–5 kg)",
      keywords:
        "regua barra tubo quadrado encaixe u branco zincado cromado 5cm 10cm 15cm 20cm 25cm 30cm",
      destaqueCurto: "Encaixe em U p/ barra · 5cm a 30cm",
      sizes: [
        { label: "5cm", min: 1.15, max: 1.50 },
        { label: "10cm", min: 1.30, max: 1.70 },
        { label: "15cm", min: 1.45, max: 1.90 },
        { label: "20cm", min: 1.65, max: 2.20 },
        { label: "25cm", min: 1.95, max: 2.55 },
        { label: "30cm", min: 2.25, max: 2.95 },
      ],
      defaultSize: "15cm",
      finishes: ["Branco", "Zincado", "Cromado"],
      packOptions: [1, 25, 50, 100, 200, 500],
      defaultPack: 100,
    },
    {
      id: "barra-40cm-pinos",
      category: "expositores",
      mountType: "barra-pinos",
      badge: "EXIBIDOR 40 CM · 12 PINOS",
      name: "Barra Expositora 40cm c/ Pinos Pretos",
      use: "Barra branca de 40cm com 12 pinos pretos p/ bijuterias, cabos, chaveiros e blisters",
      keywords:
        "barra expositora exibidor 40cm pinos pretos 12 pinos bijuteria chaveiro cabo",
      destaqueCurto: "40cm branca · 12 pinos pretos",
      sizes: [
        {
          label: "40cm · 12 pinos pretos",
          min: 14.90,
          max: 19.90,
          fixedPacks: [1, 5, 10, 25, 50],
        },
      ],
      defaultSize: "40cm · 12 pinos pretos",
      finishes: ["Branco c/ Pinos Pretos"],
      packOptions: [1, 5, 10, 25, 50],
      defaultPack: 10,
    },
    {
      id: "duplo-etiqueta",
      category: "painel",
      mountType: "slatwall-duplo",
      badge: "Ø 4,76 MM · PORTA-PREÇO",
      name: "Gancho Duplo c/ Porta-Preço",
      use: "Haste dupla com visor superior de preço e código visível (4–6 kg)",
      keywords:
        "duplo porta preco etiqueta visor blister farmacia celular papelaria",
      destaqueCurto: "Haste dupla com visor superior",
      sizes: [
        { label: "10cm", min: 3.40, max: 4.50 },
        { label: "15cm", min: 3.90, max: 5.20 },
        { label: "20cm", min: 4.30, max: 5.80 },
        { label: "25cm", min: 4.70, max: 6.20 },
        { label: "30cm", min: 5.10, max: 6.70 },
      ],
      defaultSize: "15cm",
      finishes: ["Branco", "Zincado", "Cromado"],
      packOptions: [1, 25, 50, 100, 200, 500],
      defaultPack: 100,
    },
    {
      id: "reforcado-6mm",
      category: "painel",
      mountType: "slatwall-reforcado",
      badge: "Ø 6,0 MM · CARGA PESADA",
      name: "Gancho Reforçado Grosso 6mm",
      use: "Arame grosso soldado p/ ferramentas, ferragens, autopeças e pet shop (8–12 kg)",
      keywords:
        "reforcado grosso 6mm 5mm ferramenta ferragem autopeca pet shop pesado",
      destaqueCurto: "Arame grosso Ø 6mm · 8 a 12 kg",
      sizes: [
        { label: "10cm", min: 2.60, max: 3.40 },
        { label: "15cm", min: 3.00, max: 3.90 },
        { label: "20cm", min: 3.45, max: 4.45 },
        { label: "25cm", min: 3.95, max: 5.10 },
        { label: "30cm", min: 4.50, max: 5.80 },
      ],
      defaultSize: "15cm",
      finishes: ["Branco", "Zincado", "Cromado"],
      packOptions: [1, 25, 50, 100, 200, 500],
      defaultPack: 100,
    },
    {
      id: "rt-cabideiro",
      category: "expositores",
      mountType: "rt",
      badge: "MODA & BOLSAS · 8–10 KG",
      name: "Gancho RT Reto / Inclinado",
      use: "Exposição frontal de cabides, roupas, bolsas e mochilas no painel",
      keywords: "rt cabideiro roupa moda bolsa reto inclinado pino",
      destaqueCurto: "Cabides, bolsas e vestuário",
      sizes: [
        { label: "RT Reto 30cm", min: 11.50, max: 15.00 },
        { label: "RT Reto 40cm", min: 13.50, max: 17.50 },
        { label: "RT Inclinado 35cm (6 pinos)", min: 14.50, max: 18.90 },
        { label: "RT Inclinado 40cm (8 pinos)", min: 16.50, max: 21.50 },
      ],
      defaultSize: "RT Reto 30cm",
      finishes: ["Branco", "Zincado", "Cromado", "Preto Epóxi"],
      packOptions: [1, 10, 25, 50],
      defaultPack: 25,
    },
    {
      id: "cascata-esferas",
      category: "expositores",
      mountType: "cascata",
      badge: "ESCALONADO · 6–9 KG",
      name: "Gancho Cascata (Esferas)",
      use: "Exposição frontal em degraus p/ vestuário, cintos e mochilas",
      keywords: "cascata esfera bolinha roupa vestuario mochila moda",
      destaqueCurto: "Degraus c/ 6, 8 ou 10 esferas",
      sizes: [
        { label: "6 Esferas (30cm)", min: 12.50, max: 16.50 },
        { label: "8 Esferas (35cm)", min: 14.50, max: 18.90 },
        { label: "10 Esferas (40cm)", min: 16.90, max: 21.90 },
      ],
      defaultSize: "8 Esferas (35cm)",
      finishes: ["Cromado", "Branco", "Zincado", "Preto Epóxi"],
      packOptions: [1, 10, 25, 50],
      defaultPack: 25,
    },
    {
      id: "stop-lock",
      category: "acessorios",
      mountType: "stop-lock",
      badge: "ANTIFURTO · SEGURANÇA",
      name: "Trava Stop Lock & Chave",
      use: "Trava blisters contra furtos em lojas de celular, eletrônicos e cosméticos",
      keywords: "trava stop lock antifurto seguranca chave magnetica celular",
      destaqueCurto: "Antifurto p/ blisters + chave",
      sizes: [
        { label: "Trava Ø 4,5–5mm", min: 2.40, max: 3.20 },
        { label: "Trava Ø 6mm (Reforçado)", min: 2.80, max: 3.70 },
        {
          label: "Chave Magnética Neodímio",
          min: 29.00,
          max: 42.00,
          fixedPacks: [1, 2, 5],
          finishes: ["Preto"],
        },
      ],
      defaultSize: "Trava Ø 4,5–5mm",
      finishes: ["Vermelho (Padrão)", "Preto", "Branco"],
      packOptions: [1, 25, 50, 100, 200, 500],
      defaultPack: 100,
    },
    {
      id: "ponteira-pvc",
      category: "acessorios",
      mountType: "ponteira",
      badge: "PROTEÇÃO & REPOSIÇÃO",
      name: "Ponteira PVC & Porta-Etiqueta",
      use: "Protege a ponta do arame e repõe visores de preço no gancho duplo",
      keywords: "ponteira pvc protecao tampa borracha porta etiqueta cristal visor",
      destaqueCurto: "Acabamento na ponta e visor",
      sizes: [
        { label: "Ponteira PVC Ø 4–5mm", min: 0.24, max: 0.36 },
        { label: "Ponteira PVC Ø 6mm", min: 0.30, max: 0.44 },
        {
          label: "Porta-Etiqueta Cristal 4×6",
          min: 0.85,
          max: 1.25,
          finishes: ["Transparente"],
        },
      ],
      defaultSize: "Ponteira PVC Ø 4–5mm",
      finishes: ["Preto", "Branco", "Transparente", "Vermelho"],
      packOptions: [1, 50, 100, 200, 500],
      defaultPack: 100,
    },
  ],

  // Kits prontos por segmento de loja (adicionam todos os itens em 1 toque)
  combos: [
    {
      id: "combo-celulares",
      tag: "CELULARES & ACESSÓRIOS",
      title: "Kit Loja de Celulares + Antifurto",
      bullets: [
        "100x Gancho Duplo c/ Porta-Preço 15cm (Branco)",
        "100x Trava Stop Lock Ø 4,5–5mm (Vermelho)",
        "1x Chave Magnética Neodímio",
      ],
      items: [
        { productId: "duplo-etiqueta", size: "15cm", finish: "Branco", qty: 100 },
        {
          productId: "stop-lock",
          size: "Trava Ø 4,5–5mm",
          finish: "Vermelho (Padrão)",
          qty: 100,
        },
        {
          productId: "stop-lock",
          size: "Chave Magnética Neodímio",
          finish: "Preto",
          qty: 1,
        },
      ],
    },
    {
      id: "combo-variedades",
      tag: "VARIEDADES & EXPOSITORES",
      title: "Kit Misto Painel + Régua + Barra 40cm",
      bullets: [
        "100x Gancho para Painel Canaletado 15cm (Zincado)",
        "50x Gancho para Régua 15cm (Branco)",
        "5x Barra Expositora 40cm c/ Pinos Pretos",
      ],
      items: [
        {
          productId: "gancho-painel-canaletado",
          size: "15cm",
          finish: "Zincado",
          qty: 100,
        },
        { productId: "gancho-regua", size: "15cm", finish: "Branco", qty: 50 },
        {
          productId: "barra-40cm-pinos",
          size: "40cm · 12 pinos pretos",
          finish: "Branco c/ Pinos Pretos",
          qty: 5,
        },
      ],
    },
    {
      id: "combo-ferragens",
      tag: "FERRAGENS & PET SHOP",
      title: "Kit Carga Pesada Reforçado 6mm",
      bullets: [
        "50x Gancho Reforçado Grosso 6mm · 15cm (Zincado)",
        "50x Gancho Reforçado Grosso 6mm · 20cm (Cromado)",
        "100x Ponteira PVC Ø 6mm (Preto)",
      ],
      items: [
        { productId: "reforcado-6mm", size: "15cm", finish: "Zincado", qty: 50 },
        { productId: "reforcado-6mm", size: "20cm", finish: "Cromado", qty: 50 },
        {
          productId: "ponteira-pvc",
          size: "Ponteira PVC Ø 6mm",
          finish: "Preto",
          qty: 100,
        },
      ],
    },
  ],

  // Especificações técnicas dos encaixes e cargas (usadas no Comparador e Ferramentas)
  encaixes: {
    painel: {
      key: "painel",
      productId: "gancho-painel-canaletado",
      shortLabel: "Painel (L)",
      diameter: "CHAPA EM L · Ø 4,76 MM",
      title: 'Painel Canaletado — Chapa em "L" (Ø 4,76mm)',
      desc: "Encaixe universal para canaletas de MDF 18mm ou PVC com passo de 10cm. Disponível em Branco, Zincado e Cromado de 5cm a 30cm.",
      cargaResumo: "3 a 5 kg por gancho",
      passoCanaletaCm: 10,
      rows: [
        { len: "5cm a 15cm", load: "até 5,0 kg", use: "Celulares, cabos, blisters e papelaria" },
        { len: "20cm", load: "até 4,0 kg", use: "Embalagens médias e cosméticos" },
        { len: "25cm a 30cm", load: "até 3,0 kg", use: "Estoque profundo na haste" },
      ],
      tip: "Dica técnica: em canaletas MDF sem friso e hastes de 25–30cm, prefira friso de alumínio para proteger o rasgo.",
    },
    regua: {
      key: "regua",
      productId: "gancho-regua",
      shortLabel: "Régua (U)",
      diameter: "ENCAIXE EM U · Ø 4,76 MM",
      title: 'Gancho para Régua — Encaixe em "U" (Ø 4,76mm)',
      desc: "Engate traseiro em formato U invertido para apoiar sobre barras ou réguas expositoras horizontais. Mesmos acabamentos e medidas de 5cm a 30cm.",
      cargaResumo: "3 a 5 kg por gancho",
      passoCanaletaCm: 10,
      rows: [
        { len: "5cm a 15cm", load: "até 5,0 kg", use: "Réguas de balcão, araras e gôndolas" },
        { len: "20cm", load: "até 4,0 kg", use: "Encartelados médios e acessórios" },
        { len: "25cm a 30cm", load: "até 3,0 kg", use: "Exposição profunda em barra metálica" },
      ],
      tip: "Dica técnica: o gancho para régua apoia por cima da barra horizontal — confira se o seu expositor usa canaleta em L ou régua em U.",
    },
    reforcado: {
      key: "reforcado",
      productId: "reforcado-6mm",
      shortLabel: "Reforçado 6mm",
      diameter: "CHAPA ALTA · Ø 6,0 MM",
      title: "Gancho Reforçado Grosso — Ø 5,0 a 6,0mm",
      desc: "Haste grossa soldada em chapa ampliada para cargas elevadas em lojas de ferramentas, autopeças e pet shop.",
      cargaResumo: "8 a 12 kg por gancho",
      passoCanaletaCm: 10,
      rows: [
        { len: "10cm a 15cm", load: "até 12,0 kg", use: "Alicates, chaves e peitorais pet" },
        { len: "20cm", load: "até 10,0 kg", use: "Ferragens embaladas e peças" },
        { len: "25cm a 30cm", load: "até 8,0 kg", use: "Itens pesados de alta profundidade" },
      ],
      tip: "Atenção ao painel: acima de 6 kg por gancho, use friso de alumínio dentro da canaleta MDF para o rasgo não lascar.",
    },
    barra: {
      key: "barra",
      productId: "barra-40cm-pinos",
      shortLabel: "Barra 40cm",
      diameter: "EXIBIDOR · 40 CM / 12 PINOS",
      title: "Barra Expositora 40cm c/ 12 Pinos Pretos",
      desc: "Barra horizontal branca de 40cm com 12 pinos pretos arredondados e ponteira preta, ideal para organizar itens leves em sequência.",
      cargaResumo: "até 4,0 kg total",
      passoCanaletaCm: 10,
      rows: [
        {
          len: "40cm (12 pinos)",
          load: "até 4,0 kg total",
          use: "Bijuterias, cabos USB, chaveiros e fones",
        },
      ],
      tip: "Pronta para uso: combina acabamento branco limpo com 12 pontos de exposição em um único módulo de 40cm.",
    },
  },

  // Comparativo didático dos três acabamentos principais da linha
  acabamentosInfo: {
    Branco: {
      nome: "Branco",
      diferencaCusto: "+5%",
      fator: 1.05,
      corAmostra: "#FFFFFF",
      bordaAmostra: "#CBD5E1",
      resumo: "Pintura epóxi branca limpa com ótimo contraste visual",
      protecaoUmidade: "Boa proteção contra corrosão em lojas internas e climatizadas",
      indicacao: "Lojas de celulares, farmácias, papelarias, cosméticos e painéis brancos",
      destaque: "Visual limpo que valoriza embalagens coloridas",
    },
    Zincado: {
      nome: "Zincado",
      diferencaCusto: "Preço base",
      fator: 1.0,
      corAmostra: "#CBD5E1",
      bordaAmostra: "#94A3B8",
      resumo: "Banho eletrolítico prateado acetinado de excelente custo-benefício",
      protecaoUmidade: "Proteção intermediária, resistente a riscos do dia a dia",
      indicacao: "Lojas de variedades, ferragens, autopeças, pet shops e estoque",
      destaque: "Melhor custo-benefício para compras em grandes lotes",
    },
    Cromado: {
      nome: "Cromado",
      diferencaCusto: "+14%",
      fator: 1.14,
      corAmostra: "#E4E4E7",
      bordaAmostra: "#52525B",
      resumo: "Banho espelhado brilhante com acabamento premium de vitrine",
      protecaoUmidade: "Máxima resistência à umidade e maresia (ideal para litoral)",
      indicacao: "Boutiques, moda, acessórios premium e lojas no litoral (Santos/região)",
      destaque: "Brilho espelhado e proteção extra contra ferrugem",
    },
  },
};

/**
 * Busca um produto pelo ID exato dentro do catálogo Andrexpo.
 * @param {string} idProduto
 * @returns {object|null}
 */
export function buscarProdutoPorId(idProduto) {
  if (!idProduto) return null;
  return CATALOGO_ANDREXPO.produtos.find((p) => p.id === idProduto) || null;
}

/**
 * Retorna o objeto de tamanho correspondente ao rótulo (ou o tamanho padrão).
 * @param {object} produto
 * @param {string} [rotuloTamanho]
 * @returns {object|null}
 */
export function buscarTamanhoDoProduto(produto, rotuloTamanho) {
  if (!produto || !Array.isArray(produto.sizes) || produto.sizes.length === 0) {
    return null;
  }
  const exato = produto.sizes.find((s) => s.label === rotuloTamanho);
  if (exato) return exato;
  const padrao = produto.sizes.find((s) => s.label === produto.defaultSize);
  return padrao || produto.sizes[0];
}

/**
 * Retorna os acabamentos válidos para o produto + tamanho selecionado.
 * (Alguns itens específicos, como a Chave Magnética ou Porta-Etiqueta Cristal,
 * possuem acabamentos próprios definidos dentro do objeto de tamanho.)
 * @param {object} produto
 * @param {string} [rotuloTamanho]
 * @returns {string[]}
 */
export function obterAcabamentosDoTamanho(produto, rotuloTamanho) {
  if (!produto) return [];
  const tamanhoObj = buscarTamanhoDoProduto(produto, rotuloTamanho);
  if (tamanhoObj && Array.isArray(tamanhoObj.finishes) && tamanhoObj.finishes.length > 0) {
    return [...tamanhoObj.finishes];
  }
  return Array.isArray(produto.finishes) ? [...produto.finishes] : [];
}

/**
 * Retorna as opções de lote válidas para o produto + tamanho selecionado,
 * respeitando `fixedPacks` quando existir (ex.: Barra 40cm e Chave Neodímio).
 * @param {object} produto
 * @param {string} [rotuloTamanho]
 * @returns {number[]}
 */
export function obterLotesDoTamanho(produto, rotuloTamanho) {
  if (!produto) return [1];
  const tamanhoObj = buscarTamanhoDoProduto(produto, rotuloTamanho);
  if (tamanhoObj && Array.isArray(tamanhoObj.fixedPacks) && tamanhoObj.fixedPacks.length > 0) {
    return [...tamanhoObj.fixedPacks];
  }
  return Array.isArray(produto.packOptions) && produto.packOptions.length > 0
    ? [...produto.packOptions]
    : [1];
}
