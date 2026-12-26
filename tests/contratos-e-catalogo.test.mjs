// ============================================================================
// TESTES UNITÁRIOS E DE CONTRATO — ANDREXPO
// ----------------------------------------------------------------------------
// Valida contratos de `config.js`, `google-apps-script.gs`, catálogo de 9
// produtos, motor de preços, store reativa com migração de localStorage,
// integrações WhatsApp/Google Sheets (com mock de fetch), higiene pt-BR e
// `.vercelignore`.
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  CATALOGO_ANDREXPO,
  buscarProdutoPorId,
} from "../src/dados/catalogo.js";
import { renderizarIlustracaoProduto } from "../src/componentes/ilustracaoProduto.js";
import {
  CONFIGURACAO_PADRAO,
  MAPA_VARIAVEIS_TEMA,
  REGEX_COR_HEX,
  obterConfiguracao,
} from "../src/servicos/configuracao.js";
import {
  FATOR_ACABAMENTO,
  ajustarLoteParaProduto,
  calcularPrecoUnitario,
  fatorVolume,
  formatarMoedaBRL,
} from "../src/servicos/precos.js";
import {
  CHAVE_LEGADO,
  CHAVE_LISTA,
  criarEstadoLista,
} from "../src/servicos/estadoLista.js";
import {
  TEXTO_LISTA_VAZIA_PADRAO,
  enviarOrcamentoPlanilha,
  formatarMascaraWhatsapp,
  gerarLinkWhatsapp,
  gerarTextoWhatsapp,
  montarPayloadPlanilha,
  sanitizeSheetCell,
  validarWhatsappBrasileiro,
} from "../src/servicos/integracoes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RAIZ_PROJETO = path.resolve(__dirname, "..");

function carregarSiteConfig() {
  const codigo = fs.readFileSync(path.join(RAIZ_PROJETO, "config.js"), "utf8");
  const contexto = { window: {} };
  vm.runInNewContext(codigo, contexto, { filename: "config.js" });
  return contexto.window.SITE_CONFIG;
}

function criarStorageMemoria(inicial = {}) {
  const mapa = new Map(Object.entries(inicial));
  return {
    getItem: (chave) => (mapa.has(chave) ? mapa.get(chave) : null),
    setItem: (chave, valor) => {
      mapa.set(chave, String(valor));
    },
    removeItem: (chave) => {
      mapa.delete(chave);
    },
  };
}

function listarArquivosRecursivo(diretorio) {
  const resultado = [];
  for (const entrada of fs.readdirSync(diretorio, { withFileTypes: true })) {
    const completo = path.join(diretorio, entrada.name);
    if (entrada.isDirectory()) {
      resultado.push(...listarArquivosRecursivo(completo));
    } else {
      resultado.push(completo);
    }
  }
  return resultado;
}

describe("Contrato de config.js e nova paleta", () => {
  it("preserva marca Andrexpo, WhatsApp 5511982051563, URL do Apps Script e 16 chaves hex válidas", () => {
    const cfg = carregarSiteConfig();
    assert.ok(cfg, "window.SITE_CONFIG deve estar definido");
    assert.equal(cfg.nomeEmpresa, "Andrexpo");
    assert.equal(cfg.whatsappNumero, "5511982051563");
    assert.match(
      cfg.googleSheetsWebAppUrl,
      /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/
    );
    assert.ok(cfg.cidadeBase && cfg.cidadeBase.includes("Itaquera"));
    assert.ok(cfg.regioesAtendidas && cfg.regioesAtendidas.length > 10);
    assert.ok(cfg.horarioAtendimento && cfg.horarioAtendimento.length > 5);

    const chavesTemaEsperadas = Object.keys(MAPA_VARIAVEIS_TEMA);
    assert.equal(chavesTemaEsperadas.length, 16);
    for (const chave of chavesTemaEsperadas) {
      const cor = cfg.tema?.[chave];
      assert.equal(
        typeof cor,
        "string",
        `Chave de tema ausente: ${chave}`
      );
      assert.match(
        cor,
        REGEX_COR_HEX,
        `Cor hex inválida em tema.${chave}: ${cor}`
      );
    }

    // Garante distinção da antiga paleta Ardósia & Cobalto
    assert.notEqual(cfg.tema.bg.toUpperCase(), "#F4F6F9");
    assert.notEqual(cfg.tema.accent.toUpperCase(), "#1D4ED8");
  });
});

describe("Contrato de google-apps-script.gs", () => {
  it("permanece intocado no git e contempla as 8 chaves esperadas", () => {
    const diff = execFileSync("git", ["diff", "--", "google-apps-script.gs"], {
      cwd: RAIZ_PROJETO,
      encoding: "utf8",
    }).trim();
    assert.equal(diff, "", "google-apps-script.gs não pode ter alterações no git diff");

    const status = execFileSync(
      "git",
      ["status", "--porcelain", "--", "google-apps-script.gs"],
      {
        cwd: RAIZ_PROJETO,
        encoding: "utf8",
      }
    ).trim();
    assert.equal(status, "", "google-apps-script.gs não pode estar sujo no git status");

    const conteudoGs = fs.readFileSync(
      path.join(RAIZ_PROJETO, "google-apps-script.gs"),
      "utf8"
    );
    const chavesEsperadas = [
      "nome",
      "whatsapp",
      "cidade",
      "segmento",
      "tipoServico",
      "itensResumo",
      "observacoes",
      "totalItens",
    ];
    for (const chave of chavesEsperadas) {
      assert.ok(
        conteudoGs.includes(`data.${chave}`),
        `google-apps-script.gs deve ler data.${chave}`
      );
    }
  });
});

describe("Contrato do catálogo Andrexpo (src/dados/catalogo.js)", () => {
  it("contém os 9 produtos obrigatórios, acabamentos, medidas 5cm–30cm, barra 40cm, combos, encaixes e acabamentosInfo", () => {
    const idsObrigatorios = [
      "gancho-painel-canaletado",
      "gancho-regua",
      "barra-40cm-pinos",
      "duplo-etiqueta",
      "reforcado-6mm",
      "rt-cabideiro",
      "cascata-esferas",
      "stop-lock",
      "ponteira-pvc",
    ];

    assert.equal(CATALOGO_ANDREXPO.produtos.length, 9);
    assert.deepEqual(
      CATALOGO_ANDREXPO.produtos.map((p) => p.id),
      idsObrigatorios
    );

    const medidas5a30 = ["5cm", "10cm", "15cm", "20cm", "25cm", "30cm"];
    for (const id of ["gancho-painel-canaletado", "gancho-regua"]) {
      const prod = buscarProdutoPorId(id);
      assert.ok(prod);
      assert.deepEqual(prod.finishes, ["Branco", "Zincado", "Cromado"]);
      assert.deepEqual(
        prod.sizes.map((s) => s.label),
        medidas5a30
      );
    }

    const barra = buscarProdutoPorId("barra-40cm-pinos");
    assert.ok(barra);
    assert.match(barra.sizes[0].label, /40cm/i);
    assert.match(barra.sizes[0].label, /12 pinos pretos/i);
    assert.deepEqual(barra.sizes[0].fixedPacks, [1, 5, 10, 25, 50]);

    assert.deepEqual(
      CATALOGO_ANDREXPO.combos.map((c) => c.id),
      ["combo-celulares", "combo-variedades", "combo-ferragens"]
    );
    for (const combo of CATALOGO_ANDREXPO.combos) {
      assert.ok(Array.isArray(combo.items) && combo.items.length > 0);
      for (const item of combo.items) {
        assert.ok(
          buscarProdutoPorId(item.productId),
          `Produto inválido no combo ${combo.id}: ${item.productId}`
        );
      }
    }

    assert.deepEqual(
      Object.keys(CATALOGO_ANDREXPO.encaixes),
      ["painel", "regua", "reforcado", "barra"]
    );
    assert.deepEqual(
      Object.keys(CATALOGO_ANDREXPO.acabamentosInfo),
      ["Branco", "Zincado", "Cromado"]
    );
  });
});

describe("Motor de preços e lotes (src/servicos/precos.js)", () => {
  it("aplica descontos progressivos 1/10/25/50/100/200/500 e fatores de acabamento", () => {
    const tabelaVolume = [
      [1, 1.0],
      [9, 1.0],
      [10, 0.92],
      [25, 0.88],
      [50, 0.8],
      [100, 0.7],
      [200, 0.64],
      [500, 0.58],
    ];
    for (const [qtd, esperado] of tabelaVolume) {
      assert.equal(fatorVolume(qtd), esperado, `Fator incorreto para ${qtd} un.`);
    }

    assert.equal(FATOR_ACABAMENTO.Zincado, 1.0);
    assert.equal(FATOR_ACABAMENTO.Branco, 1.05);
    assert.equal(FATOR_ACABAMENTO.Cromado, 1.14);

    const zincado100 = calcularPrecoUnitario({
      produtoId: "gancho-painel-canaletado",
      tamanho: "15cm",
      acabamento: "Zincado",
      quantidade: 100,
    });
    const cromado100 = calcularPrecoUnitario({
      produtoId: "gancho-painel-canaletado",
      tamanho: "15cm",
      acabamento: "Cromado",
      quantidade: 100,
    });

    assert.equal(zincado100.unitMin, Number((1.35 * 1.0 * 0.7).toFixed(2)));
    assert.equal(cromado100.unitMin, Number((1.35 * 1.14 * 0.7).toFixed(2)));
    assert.equal(zincado100.descontoPercentual, 30);
  });

  it("faz clamp de fixedPacks na barra 40cm e chave neodímio e formata moeda sem NaN", () => {
    const barra = buscarProdutoPorId("barra-40cm-pinos");
    const ajusteMaior = ajustarLoteParaProduto(barra, "40cm · 12 pinos pretos", 200);
    assert.equal(ajusteMaior.quantidade, 50);
    assert.equal(ajusteMaior.ajustado, true);

    const ajusteIntermediario = ajustarLoteParaProduto(barra, "40cm · 12 pinos pretos", 8);
    assert.equal(ajusteIntermediario.quantidade, 5);
    assert.equal(ajusteIntermediario.ajustado, true);

    const stopLock = buscarProdutoPorId("stop-lock");
    const ajusteChave = ajustarLoteParaProduto(stopLock, "Chave Magnética Neodímio", 100);
    assert.equal(ajusteChave.quantidade, 5);

    assert.equal(formatarMoedaBRL(Number.NaN), "R$ 0,00");
    assert.equal(formatarMoedaBRL(1234.5), "R$ 1.234,50");
  });
});

describe("Store da lista e migração de localStorage (src/servicos/estadoLista.js)", () => {
  it("adiciona, edita, remove itens e migra sp_ganchos_canaletado_cart_v1 -> andrexpo_cart_v1 sem NaN", () => {
    const legadoBruto = [
      {
        productId: "simples-padrao",
        size: "15cm",
        finish: "Branco",
        qty: 50,
      },
      {
        productId: "simples-leve",
        size: "10cm",
        finish: "Zincado",
        qty: "25",
      },
      {
        productId: "item-legado-desconhecido",
        productName: "Suporte Antigo",
        size: "Único",
        finish: "Preto",
        qty: "texto-invalido",
        unitMin: "NaN",
        unitMax: -10,
      },
    ];

    const storage = criarStorageMemoria({
      [CHAVE_LEGADO]: JSON.stringify(legadoBruto),
    });

    const store = criarEstadoLista(storage);
    const itensMigrados = store.obterItens();

    assert.equal(itensMigrados.length, 3);
    assert.equal(itensMigrados[0].productId, "gancho-painel-canaletado");
    assert.equal(itensMigrados[1].productId, "gancho-painel-canaletado");
    assert.equal(itensMigrados[2].productId, "item-legado-desconhecido");
    assert.equal(itensMigrados[2].qty, 1);
    assert.equal(Number.isFinite(itensMigrados[2].unitMin), true);
    assert.equal(Number.isFinite(itensMigrados[2].unitMax), true);

    assert.equal(storage.getItem(CHAVE_LEGADO), null);
    assert.ok(storage.getItem(CHAVE_LISTA), "Deve persistir em andrexpo_cart_v1");

    // Adição, edição e remoção
    store.adicionarItem({
      productId: "gancho-regua",
      size: "20cm",
      finish: "Cromado",
      qty: 100,
    });
    const chaveRegua = "gancho-regua__20cm__Cromado";
    assert.equal(
      store.obterItens().find((i) => i.key === chaveRegua)?.qty,
      100
    );

    store.alterarQuantidade(chaveRegua, 100);
    const item200 = store.obterItens().find((i) => i.key === chaveRegua);
    assert.equal(item200?.qty, 200);
    assert.equal(item200?.unitMin, Number((1.65 * 1.14 * 0.64).toFixed(2)));

    store.definirQuantidade(chaveRegua, 50);
    assert.equal(
      store.obterItens().find((i) => i.key === chaveRegua)?.qty,
      50
    );

    store.removerItem(chaveRegua);
    assert.equal(
      store.obterItens().some((i) => i.key === chaveRegua),
      false
    );

    const totais = store.obterTotais();
    assert.equal(Number.isFinite(totais.totalMin), true);
    assert.equal(Number.isFinite(totais.totalMax), true);
    assert.equal(Number.isFinite(totais.totalPecas), true);
  });
});

describe("Integrações WhatsApp/Sheets e fallbacks (integracoes.js e configuracao.js)", () => {
  it("aplica máscara e valida números de WhatsApp brasileiros", () => {
    assert.equal(formatarMascaraWhatsapp("11982051563"), "(11) 98205-1563");
    assert.equal(formatarMascaraWhatsapp("551133334444"), "(11) 3333-4444");

    assert.equal(validarWhatsappBrasileiro("(11) 98205-1563"), true);
    assert.equal(validarWhatsappBrasileiro("5511982051563"), true);
    assert.equal(validarWhatsappBrasileiro("(11) 3333-4444"), true);

    assert.equal(validarWhatsappBrasileiro("(01) 98205-1563"), false);
    assert.equal(validarWhatsappBrasileiro("(11) 11111-1111"), false);
    assert.equal(validarWhatsappBrasileiro("1198205"), false);
  });

  it("sanitiza fórmulas potencialmente perigosas para Google Sheets", () => {
    assert.equal(sanitizeSheetCell("=SOMA(1,1)"), "'=SOMA(1,1)");
    assert.equal(sanitizeSheetCell("  =HYPERLINK(\"http://x\")"), "'=HYPERLINK(\"http://x\")");
    assert.equal(sanitizeSheetCell("+1+1"), "'+1+1");
    assert.equal(sanitizeSheetCell("-cmd"), "'-cmd");
    assert.equal(sanitizeSheetCell("@import"), "'@import");
    assert.equal(sanitizeSheetCell("\t=1"), "'=1");
    assert.equal(sanitizeSheetCell("Marcos Silva"), "Marcos Silva");
  });

  it("aplica fallbacks seguros quando SITE_CONFIG falta/é parcial, URL está vazia ou lista está vazia", async () => {
    const cfgAusente = obterConfiguracao(undefined);
    assert.equal(cfgAusente.nomeEmpresa, CONFIGURACAO_PADRAO.nomeEmpresa);
    assert.equal(cfgAusente.whatsappNumero, CONFIGURACAO_PADRAO.whatsappNumero);

    const cfgParcial = obterConfiguracao({
      nomeEmpresa: "   ",
      tema: { bg: "cor-invalida", accent: "#0F766E" },
    });
    assert.equal(cfgParcial.nomeEmpresa, "Andrexpo");
    assert.equal(cfgParcial.tema.bg, CONFIGURACAO_PADRAO.tema.bg);
    assert.equal(cfgParcial.tema.accent, "#0F766E");

    // URL vazia deve pular fetch sem lançar erro
    let chamadasFetch = 0;
    const resVazia = await enviarOrcamentoPlanilha(
      { nome: "Teste" },
      "",
      {
        fetchImpl: async () => {
          chamadasFetch += 1;
          return { ok: true };
        },
      }
    );
    assert.equal(chamadasFetch, 0);
    assert.equal(resVazia.enviado, false);
    assert.equal(resVazia.ignorado, true);

    // Lista vazia deve produzir totalItens: 0 e itensResumo padrão
    const dadosCliente = {
      nome: "Loja Teste",
      whatsapp: "11982051563",
      cidade: "Itaquera, SP",
      segmento: "Variedades e Bazar",
      tipoServico: "Cotação de atacado / reposição",
      observacoes: "",
    };
    const payloadVazio = montarPayloadPlanilha(dadosCliente, []);
    assert.equal(payloadVazio.totalItens, 0);
    assert.equal(payloadVazio.itensResumo, TEXTO_LISTA_VAZIA_PADRAO);

    const textoZapVazio = gerarTextoWhatsapp(dadosCliente, [], null, cfgAusente);
    assert.ok(textoZapVazio.includes("Andrexpo"));
    assert.ok(textoZapVazio.includes(TEXTO_LISTA_VAZIA_PADRAO));
  });

  it("envia POST no-cors com Content-Type text/plain e JSON exato de 8 chaves via globalThis.fetch", async () => {
    const payload = montarPayloadPlanilha(
      {
        nome: "=SOMA(1,1)",
        whatsapp: "11982051563",
        cidade: "São Paulo",
        segmento: "Celulares e Eletrônicos",
        tipoServico: "Cotação de atacado / reposição",
        observacoes: "Entrega rápida",
      },
      [
        {
          productId: "gancho-painel-canaletado",
          productName: "Gancho para Painel Canaletado",
          size: "15cm",
          finish: "Branco",
          qty: 100,
        },
      ]
    );

    assert.deepEqual(Object.keys(payload), [
      "nome",
      "whatsapp",
      "cidade",
      "segmento",
      "tipoServico",
      "itensResumo",
      "observacoes",
      "totalItens",
    ]);
    assert.equal(payload.nome, "'=SOMA(1,1)");
    assert.equal(payload.totalItens, 100);

    const requisicoes = [];
    const fetchOriginal = globalThis.fetch;
    globalThis.fetch = async (url, init) => {
      requisicoes.push({ url, init });
      return { ok: true };
    };

    try {
      const urlDestino = "https://script.google.com/macros/s/teste-mock/exec";
      const resultado = await enviarOrcamentoPlanilha(payload, urlDestino);
      assert.equal(resultado.enviado, true);
      assert.equal(requisicoes.length, 1);

      const { url, init } = requisicoes[0];
      assert.equal(url, urlDestino);
      assert.equal(init.method, "POST");
      assert.equal(init.mode, "no-cors");
      assert.equal(init.headers["Content-Type"], "text/plain;charset=utf-8");

      const corpo = JSON.parse(init.body);
      assert.deepEqual(Object.keys(corpo), [
        "nome",
        "whatsapp",
        "cidade",
        "segmento",
        "tipoServico",
        "itensResumo",
        "observacoes",
        "totalItens",
      ]);
      assert.equal(corpo.nome, "'=SOMA(1,1)");
      assert.equal(corpo.totalItens, 100);
    } finally {
      globalThis.fetch = fetchOriginal;
    }

    const link = gerarLinkWhatsapp("5511982051563", "Olá Andrexpo");
    assert.equal(
      link,
      "https://wa.me/5511982051563?text=Ol%C3%A1%20Andrexpo"
    );
  });
});

describe("Higiene pt-BR, remoção de legado e .vercelignore", () => {
  it("não contém menções ao nome antigo 'SP Montagem de Lojas' nem arquivos legados", () => {
    const arquivosParaVerificar = [
      path.join(RAIZ_PROJETO, "index.html"),
      path.join(RAIZ_PROJETO, "config.js"),
      path.join(RAIZ_PROJETO, "README.md"),
      path.join(RAIZ_PROJETO, "COMO-PUBLICAR.md"),
      ...listarArquivosRecursivo(path.join(RAIZ_PROJETO, "src")),
    ];

    for (const arquivo of arquivosParaVerificar) {
      const conteudo = fs.readFileSync(arquivo, "utf8");
      assert.equal(
        /SP\s+Montagem\s+de\s+Lojas/i.test(conteudo),
        false,
        `Menção legada encontrada em ${path.relative(RAIZ_PROJETO, arquivo)}`
      );
    }

    const arquivosLegados = [
      "app.js",
      "styles.css",
      "catalog-data.js",
      "tests/contracts-and-catalog.test.mjs",
      "tests/dom-and-ui.test.mjs",
      "tests/regression.test.mjs",
    ];
    for (const relativo of arquivosLegados) {
      assert.equal(
        fs.existsSync(path.join(RAIZ_PROJETO, relativo)),
        false,
        `Arquivo legado ainda existe: ${relativo}`
      );
    }
  });

  it(".vercelignore exclui tests/, README.md, COMO-PUBLICAR.md e google-apps-script.gs", () => {
    const conteudoIgnore = fs.readFileSync(
      path.join(RAIZ_PROJETO, ".vercelignore"),
      "utf8"
    );
    const linhas = conteudoIgnore
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    for (const entrada of [
      "tests/",
      "README.md",
      "COMO-PUBLICAR.md",
      "google-apps-script.gs",
    ]) {
      assert.ok(
        linhas.includes(entrada),
        `.vercelignore deve listar '${entrada}'`
      );
    }
  });

  it("escapa atributos HTML/SVG em renderizarIlustracaoProduto contra XSS", () => {
    const payloadXss = '"><img src=x onerror="window.__xss=(window.__xss||0)+1">';
    const svg = renderizarIlustracaoProduto({
      mountType: payloadXss,
      sizeLabel: payloadXss,
      finish: payloadXss,
      classeExtra: payloadXss,
    });
    assert.equal(svg.includes("<img"), false, "SVG não deve conter tag <img> não escapada");
    assert.equal(svg.includes("&lt;img"), true, "Payload deve estar escapado como entidade HTML");
  });
});
