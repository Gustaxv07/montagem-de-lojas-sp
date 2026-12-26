// ============================================================================
// TESTES E2E EM NAVEGADOR REAL (CHROME HEADLESS CDP) — ANDREXPO
// ----------------------------------------------------------------------------
// Executa validações completas nos viewports Celular (390×844) e Computador
// (1280×800), verificando:
// - Carregamento limpo com 0 erros de console/exceções
// - Ausência de estouro horizontal (scrollWidth <= clientWidth) em todas as
//   visões e overlays
// - Hidratação visível de dados da empresa (`config.js`)
// - Seleção na vitrine (Branco/Zincado/Cromado, 5cm–30cm, SVGs L/U/12 pinos)
// - Interatividade das 3 ferramentas mobile (Régua, Calculadora, Comparador)
// - Fluxo de orçamento com validação, interceptação CDP da chamada ao Sheets
//   (sem tocar na planilha real) e geração do link WhatsApp
// ============================================================================

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

import { iniciarNavegadorCdp } from "./auxiliares/chromeCdp.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RAIZ_PROJETO = path.resolve(__dirname, "..");

function carregarUrlPlanilhaConfig() {
  const codigo = fs.readFileSync(path.join(RAIZ_PROJETO, "config.js"), "utf8");
  const contexto = { window: {} };
  vm.runInNewContext(codigo, contexto, { filename: "config.js" });
  return contexto.window.SITE_CONFIG?.googleSheetsWebAppUrl || "";
}

const URL_PLANILHA_CONFIG = carregarUrlPlanilhaConfig();

describe("Andrexpo E2E em Chrome Headless (Celular 390×844 e Computador 1280×800)", () => {
  let nav;

  before(async () => {
    nav = await iniciarNavegadorCdp({
      diretorioRaiz: RAIZ_PROJETO,
      urlPlanilhaAlvo: URL_PLANILHA_CONFIG,
    });
  });

  after(async () => {
    if (nav) {
      await nav.fechar();
    }
  });

  async function verificarSemEstouroHorizontal(contexto) {
    const medidas = await nav.avaliar(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    assert.ok(
      medidas.scrollWidth <= medidas.clientWidth,
      `Estouro horizontal em ${contexto}: scrollWidth=${medidas.scrollWidth} > clientWidth=${medidas.clientWidth}`
    );
  }

  async function reiniciarSessaoNoViewport(largura, altura) {
    nav.limparErros();
    nav.limparRequisicoesPlanilha();
    await nav.definirViewport(largura, altura);
    await nav.navegar("/");
    await nav.avaliar(() => {
      localStorage.clear();
    });
    await nav.navegar("/");
  }

  it("carrega sem erros de console/JS, sem aviso file:// e sem estouro horizontal em 390×844 e 1280×800 (todas as visões e overlays)", async () => {
    for (const vp of [
      { nome: "Celular", largura: 390, altura: 844, ehMobile: true },
      { nome: "Computador", largura: 1280, altura: 800, ehMobile: false },
    ]) {
      await reiniciarSessaoNoViewport(vp.largura, vp.altura);

      const avisoFileOculto = await nav.avaliar(() => {
        const aviso = document.getElementById("aviso-protocolo-file");
        return Boolean(aviso && aviso.hidden);
      });
      assert.equal(avisoFileOculto, true, `Aviso file:// deve permanecer oculto (${vp.nome})`);

      // Visão Catálogo
      await verificarSemEstouroHorizontal(`${vp.nome} · Catálogo`);

      // Abrir e fechar Ficha de Produto (#ficha-produto)
      await nav.clicar('.linha-produto[data-produto-id="gancho-painel-canaletado"] [data-acao="configurar"]');
      await nav.aguardarCondicao(() => {
        const f = document.getElementById("ficha-produto");
        return Boolean(f && !f.hidden);
      });
      await verificarSemEstouroHorizontal(`${vp.nome} · Ficha do Produto`);
      await nav.clicar("#btn-ficha-adicionar");
      await nav.aguardarCondicao(() => {
        const f = document.getElementById("ficha-produto");
        return Boolean(f && f.hidden);
      });

      // Abrir e fechar Gaveta Rápida (#gaveta-lista)
      await nav.clicar("#botao-abrir-lista");
      await nav.aguardarCondicao(() => {
        const g = document.getElementById("gaveta-lista");
        return Boolean(g && !g.hidden);
      });
      await verificarSemEstouroHorizontal(`${vp.nome} · Gaveta da Lista`);
      await nav.clicar("[data-gaveta-fechar]");

      // Visão Ferramentas (todas as 3 abas)
      const seletorNavFerramentas = vp.ehMobile
        ? '#nav-inferior [data-ir-visao="ferramentas"]'
        : '#nav-desktop [data-ir-visao="ferramentas"]';
      await nav.clicar(seletorNavFerramentas);
      await verificarSemEstouroHorizontal(`${vp.nome} · Ferramentas (Régua)`);

      await nav.clicar('#painel-ferramentas [data-ferramenta="calculadora"]');
      await verificarSemEstouroHorizontal(`${vp.nome} · Ferramentas (Calculadora)`);

      await nav.clicar('#painel-ferramentas [data-ferramenta="comparador"]');
      await verificarSemEstouroHorizontal(`${vp.nome} · Ferramentas (Comparador)`);

      // Visão Orçamento + hidratação visível de atendimento
      const seletorNavOrcamento = vp.ehMobile
        ? '#nav-inferior [data-ir-visao="orcamento"]'
        : '#nav-desktop [data-ir-visao="orcamento"]';
      await nav.clicar(seletorNavOrcamento);
      await verificarSemEstouroHorizontal(`${vp.nome} · Orçamento`);

      const atendimento = await nav.avaliar(() => {
        const visivel = (el) => {
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        const cidade = document.querySelector(".cartao-atendimento [data-cidade-base]");
        const regioes = document.querySelector(".cartao-atendimento [data-regioes]");
        const horario = document.querySelector(".cartao-atendimento [data-horario]");
        return {
          cidadeVisivel: visivel(cidade),
          cidadeTexto: cidade?.textContent?.trim() || "",
          regioesVisivel: visivel(regioes),
          regioesTexto: regioes?.textContent?.trim() || "",
          horarioVisivel: visivel(horario),
          horarioTexto: horario?.textContent?.trim() || "",
        };
      });

      assert.equal(atendimento.cidadeVisivel, true, `[data-cidade-base] visível (${vp.nome})`);
      assert.match(atendimento.cidadeTexto, /Itaquera/i);
      assert.equal(atendimento.regioesVisivel, true, `[data-regioes] visível (${vp.nome})`);
      assert.match(atendimento.regioesTexto, /Santos/i);
      assert.equal(atendimento.horarioVisivel, true, `[data-horario] visível (${vp.nome})`);
      assert.match(atendimento.horarioTexto, /08h às 18h/i);

      assert.deepEqual(
        nav.obterErros(),
        [],
        `Não deve haver erros de console/JS em ${vp.nome}: ${nav.obterErros().join("; ")}`
      );
    }
  });

  it("atualiza preço e SVG na vitrine ao alternar acabamentos/tamanhos e distingue geometrias L, U e Barra 40cm (12 pinos)", async () => {
    await reiniciarSessaoNoViewport(390, 844);

    // Confirma geometria distinta entre Painel (L), Régua (U) e Barra 40cm (12 pinos)
    const geometrias = await nav.avaliar(() => {
      const painelL = document.querySelector(
        '.linha-produto[data-produto-id="gancho-painel-canaletado"] svg [data-perfil="L"]'
      );
      const reguaU = document.querySelector(
        '.linha-produto[data-produto-id="gancho-regua"] svg [data-perfil="U"]'
      );
      const pinosBarra = document.querySelectorAll(
        '.linha-produto[data-produto-id="barra-40cm-pinos"] svg [data-pino]'
      );
      return {
        temPainelL: Boolean(painelL),
        temReguaU: Boolean(reguaU),
        qtdPinosBarra: pinosBarra.length,
      };
    });

    assert.equal(geometrias.temPainelL, true, "Gancho de painel deve ter perfil L");
    assert.equal(geometrias.temReguaU, true, "Gancho de régua deve ter perfil U");
    assert.equal(geometrias.qtdPinosBarra, 12, "Barra 40cm deve renderizar 12 pinos pretos");

    // Alternar acabamentos Branco, Zincado, Cromado no gancho para painel canaletado
    const leiturasAcabamento = {};
    for (const acab of ["Zincado", "Branco", "Cromado"]) {
      await nav.clicar(
        `.linha-produto[data-produto-id="gancho-painel-canaletado"] [data-acao="acabamento"][data-valor="${acab}"]`
      );
      leiturasAcabamento[acab] = await nav.avaliar(() => {
        const linha = document.querySelector(
          '.linha-produto[data-produto-id="gancho-painel-canaletado"]'
        );
        return {
          preco: linha?.querySelector(".produto-preco-unit")?.textContent?.trim() || "",
          finishSvg: linha?.querySelector("svg")?.getAttribute("data-finish") || "",
          rotulo: linha?.querySelector("[data-acabamento-ativo]")?.textContent?.trim() || "",
        };
      });
      assert.equal(leiturasAcabamento[acab].finishSvg, acab);
      assert.equal(leiturasAcabamento[acab].rotulo, acab);
    }

    assert.notEqual(leiturasAcabamento.Zincado.preco, leiturasAcabamento.Branco.preco);
    assert.notEqual(leiturasAcabamento.Branco.preco, leiturasAcabamento.Cromado.preco);

    // Alternar tamanho 5cm vs 30cm e validar preço + escala da haste SVG
    await nav.clicar(
      '.linha-produto[data-produto-id="gancho-painel-canaletado"] [data-acao="tamanho"][data-valor="5cm"]'
    );
    const estado5cm = await nav.avaliar(() => {
      const linha = document.querySelector(
        '.linha-produto[data-produto-id="gancho-painel-canaletado"]'
      );
      return {
        preco: linha?.querySelector(".produto-preco-unit")?.textContent?.trim() || "",
        cmSvg: linha?.querySelector("svg")?.getAttribute("data-size-cm"),
        hastePx: Number(
          linha?.querySelector("svg [data-comprimento-haste]")?.getAttribute("data-comprimento-haste")
        ),
      };
    });

    await nav.clicar(
      '.linha-produto[data-produto-id="gancho-painel-canaletado"] [data-acao="tamanho"][data-valor="30cm"]'
    );
    const estado30cm = await nav.avaliar(() => {
      const linha = document.querySelector(
        '.linha-produto[data-produto-id="gancho-painel-canaletado"]'
      );
      return {
        preco: linha?.querySelector(".produto-preco-unit")?.textContent?.trim() || "",
        cmSvg: linha?.querySelector("svg")?.getAttribute("data-size-cm"),
        hastePx: Number(
          linha?.querySelector("svg [data-comprimento-haste]")?.getAttribute("data-comprimento-haste")
        ),
      };
    });

    assert.equal(estado5cm.cmSvg, "5");
    assert.equal(estado30cm.cmSvg, "30");
    assert.ok(estado30cm.hastePx > estado5cm.hastePx, "Haste 30cm deve ser maior que 5cm no SVG");
    assert.notEqual(estado5cm.preco, estado30cm.preco);
    assert.deepEqual(nav.obterErros(), []);
  });

  it("valida interatividade das 3 ferramentas mobile (Régua 5–30cm, Calculadora e Comparador & Kits)", async () => {
    await reiniciarSessaoNoViewport(390, 844);
    await nav.clicar('#nav-inferior [data-ir-visao="ferramentas"]');

    // --- 1. Régua Visual 5–30cm ---
    await nav.clicar('#ferramenta-regua [data-regua-medida="5cm"]');
    const regua5 = await nav.avaliar(() => ({
      cmSvg: document.querySelector("#ferramenta-regua svg.regua-ilustracao-svg")?.getAttribute("data-size-cm"),
      hastePx: Number(
        document.querySelector("#ferramenta-regua [data-comprimento-haste]")?.getAttribute("data-comprimento-haste")
      ),
      capacidade: document.querySelector("#ferramenta-regua .metrica-valor")?.textContent?.trim() || "",
      ideal: document.querySelector("#ferramenta-regua .metrica-texto-ideal")?.textContent?.trim() || "",
    }));

    await nav.clicar('#ferramenta-regua [data-regua-medida="30cm"]');
    const regua30 = await nav.avaliar(() => ({
      cmSvg: document.querySelector("#ferramenta-regua svg.regua-ilustracao-svg")?.getAttribute("data-size-cm"),
      hastePx: Number(
        document.querySelector("#ferramenta-regua [data-comprimento-haste]")?.getAttribute("data-comprimento-haste")
      ),
      capacidade: document.querySelector("#ferramenta-regua .metrica-valor")?.textContent?.trim() || "",
      ideal: document.querySelector("#ferramenta-regua .metrica-texto-ideal")?.textContent?.trim() || "",
    }));

    assert.equal(regua5.cmSvg, "5");
    assert.equal(regua30.cmSvg, "30");
    assert.ok(regua30.hastePx > regua5.hastePx);
    assert.notEqual(regua5.capacidade, regua30.capacidade);
    assert.notEqual(regua5.ideal, regua30.ideal);

    // Regra Reforçado 6mm: volta para 5cm e troca para reforcado-6mm -> desabilita 5cm e ajusta para 10cm
    await nav.clicar('#ferramenta-regua [data-regua-medida="5cm"]');
    await nav.clicar('#ferramenta-regua [data-regua-modelo="reforcado-6mm"]');
    const estadoReforcado = await nav.avaliar(() => ({
      desabilitado5cm: Boolean(
        document.querySelector('#ferramenta-regua [data-regua-medida="5cm"]')?.disabled
      ),
      ativoTexto:
        document.querySelector("#ferramenta-regua .regua-valor-ativo")?.textContent?.trim() || "",
      cmSvg: document
        .querySelector("#ferramenta-regua svg.regua-ilustracao-svg")
        ?.getAttribute("data-size-cm"),
    }));

    assert.equal(estadoReforcado.desabilitado5cm, true);
    assert.match(estadoReforcado.ativoTexto, /^10cm\b/);
    assert.equal(estadoReforcado.cmSvg, "10");

    await nav.clicar("#ferramenta-regua [data-regua-adicionar]");
    const linhasAposRegua = await nav.avaliar(
      () => Number(document.getElementById("contador-lista-topo")?.textContent || "0")
    );
    assert.equal(linhasAposRegua, 1);

    // --- 2. Calculadora Rápida de Parede ---
    await nav.clicar('#painel-ferramentas [data-ferramenta="calculadora"]');

    const rotulosPadrao = await nav.avaliar(() => ({
      trava: document.querySelector("[data-calc-rotulo-trava]")?.textContent?.trim() || "",
      ponteira: document.querySelector("[data-calc-rotulo-ponteira]")?.textContent?.trim() || "",
    }));
    assert.match(rotulosPadrao.trava, /Ø 4,5–5mm/);
    assert.match(rotulosPadrao.ponteira, /Ø 4–5mm/);

    await nav.clicar('#ferramenta-calculadora [data-calc-modelo="reforcado-6mm"]');
    await nav.clicar('#ferramenta-calculadora [data-calc-largura="3.66"]');
    await nav.clicar("#calc-opt-travas");
    await nav.clicar("#calc-opt-ponteiras");

    const calcReforcado = await nav.avaliar(() => ({
      trava: document.querySelector("[data-calc-rotulo-trava]")?.textContent?.trim() || "",
      ponteira: document.querySelector("[data-calc-rotulo-ponteira]")?.textContent?.trim() || "",
      resultadoTexto: document.querySelector("#calc-area-resultado")?.textContent || "",
    }));
    assert.match(calcReforcado.trava, /Ø 6mm/);
    assert.match(calcReforcado.ponteira, /Ø 6mm/);
    assert.equal(calcReforcado.resultadoTexto.includes("NaN"), false);

    // Entrada extrema no campo numérico não deve produzir NaN
    await nav.preencher("#calc-largura", "999");
    const calcClamp = await nav.avaliar(() => ({
      larguraFinal: document.querySelector("#calc-largura")?.value,
      texto: document.querySelector("#calc-area-resultado")?.textContent || "",
    }));
    assert.equal(calcClamp.larguraFinal, "6.1");
    assert.equal(calcClamp.texto.includes("NaN"), false);

    await nav.clicar("#ferramenta-calculadora [data-calc-aplicar]");
    const itensAposCalc = await nav.avaliar(() =>
      JSON.parse(localStorage.getItem("andrexpo_cart_v1") || "[]")
    );
    assert.ok(
      itensAposCalc.some((i) => i.productId === "reforcado-6mm"),
      "Calculadora deve adicionar Reforçado 6mm"
    );
    assert.ok(
      itensAposCalc.some((i) => i.productId === "stop-lock" && i.size.includes("Ø 6mm")),
      "Calculadora deve parear Trava Stop Lock Ø 6mm"
    );
    assert.ok(
      itensAposCalc.some((i) => i.productId === "ponteira-pvc" && i.size.includes("Ø 6mm")),
      "Calculadora deve parear Ponteira PVC Ø 6mm"
    );

    // --- 3. Comparador & Kits Prontos ---
    await nav.clicar('#painel-ferramentas [data-ferramenta="comparador"]');
    await nav.clicar('#ferramenta-comparador [data-comp-acabamento="Cromado"]');
    await nav.clicar('#ferramenta-comparador [data-comp-encaixe="barra"]');

    const estadoComparador = await nav.avaliar(() => {
      const svgs = document.querySelectorAll("#ferramenta-comparador svg");
      return {
        finishSvg: svgs[0]?.getAttribute("data-finish") || "",
        textoComparador: document.querySelector("#ferramenta-comparador")?.textContent || "",
        pinosBarra: document.querySelectorAll("#ferramenta-comparador [data-pino]").length,
      };
    });
    assert.equal(estadoComparador.finishSvg, "Cromado");
    assert.match(estadoComparador.textoComparador, /\+14%/);
    assert.equal(estadoComparador.pinosBarra, 12);

    const linhasAntesCombo = await nav.avaliar(
      () => Number(document.getElementById("contador-lista-topo")?.textContent || "0")
    );
    await nav.clicar('#ferramenta-comparador [data-adicionar-combo="combo-variedades"]');
    const linhasDepoisCombo = await nav.avaliar(
      () => Number(document.getElementById("contador-lista-topo")?.textContent || "0")
    );
    assert.ok(linhasDepoisCombo > linhasAntesCombo, "Kit pronto deve adicionar itens à lista");
    assert.deepEqual(nav.obterErros(), []);
  });

  it("valida bloqueio de envio inválido, intercepta POST ao Google Sheets (com sanitização '=...) sem tocar na planilha real e gera link WhatsApp", async () => {
    await reiniciarSessaoNoViewport(390, 844);

    // Adiciona 1 item na vitrine antes de ir ao orçamento
    await nav.clicar(
      '.linha-produto[data-produto-id="gancho-painel-canaletado"] [data-acao="adicionar"]'
    );
    await nav.clicar('#nav-inferior [data-ir-visao="orcamento"]');

    // 1) Submissão inválida deve bloquear rede e marcar aria-invalid="true"
    await nav.clicar("#btn-enviar-orcamento");
    const validacaoInvalida = await nav.avaliar(() => ({
      nomeInvalido: document.getElementById("nome")?.getAttribute("aria-invalid"),
      whatsappInvalido: document.getElementById("whatsapp")?.getAttribute("aria-invalid"),
      cidadeInvalida: document.getElementById("cidade")?.getAttribute("aria-invalid"),
      feedbackVisivel: !document.getElementById("feedback-formulario")?.hidden,
    }));

    assert.equal(validacaoInvalida.nomeInvalido, "true");
    assert.equal(validacaoInvalida.whatsappInvalido, "true");
    assert.equal(validacaoInvalida.cidadeInvalida, "true");
    assert.equal(validacaoInvalida.feedbackVisivel, true);
    assert.equal(nav.obterRequisicoesPlanilha().length, 0);

    // 2) Submissão válida com fórmula '=SOMA(1,1)' e máscara de WhatsApp
    await nav.preencher("#nome", "=SOMA(1,1)");
    const zapMascarado = await nav.preencher("#whatsapp", "11982051563");
    assert.equal(zapMascarado, "(11) 98205-1563");

    await nav.preencher("#cidade", "Itaquera, São Paulo");
    await nav.selecionar("#segmento", "Celulares e Eletrônicos");
    await nav.selecionar("#tipoServico", "Cotação de atacado / reposição");
    await nav.preencher("#observacoes", "-teste formula");

    await nav.clicar("#btn-enviar-orcamento");

    await nav.aguardarCondicao(() => {
      const modal = document.getElementById("modal-sucesso");
      return Boolean(modal && !modal.hidden);
    });

    const requisicoes = nav.obterRequisicoesPlanilha();
    assert.equal(
      requisicoes.length,
      1,
      "Deve disparar exatamente 1 POST interceptado para o Google Sheets"
    );

    const req = requisicoes[0];
    assert.equal(req.url, URL_PLANILHA_CONFIG);
    assert.equal(req.method, "POST");
    assert.match(
      req.headersNormalizados["content-type"] || "",
      /^text\/plain;\s*charset=utf-8$/i
    );
    if (req.headersNormalizados["sec-fetch-mode"]) {
      assert.equal(req.headersNormalizados["sec-fetch-mode"], "no-cors");
    }

    const corpo = JSON.parse(req.postData);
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
    assert.equal(corpo.whatsapp, "(11) 98205-1563");
    assert.equal(corpo.cidade, "Itaquera, São Paulo");
    assert.equal(corpo.segmento, "Celulares e Eletrônicos");
    assert.equal(corpo.tipoServico, "Cotação de atacado / reposição");
    assert.equal(corpo.observacoes, "'-teste formula");
    assert.equal(corpo.totalItens, 100);
    assert.match(corpo.itensResumo, /100x Gancho para Painel Canaletado/);

    const feedbackTexto = await nav.avaliar(
      () => document.getElementById("feedback-formulario")?.textContent?.trim() || ""
    );
    assert.match(feedbackTexto, /Orçamento registrado/i);

    const linkWhatsapp = await nav.avaliar(
      () => document.getElementById("link-whatsapp-modal")?.getAttribute("href") || ""
    );
    assert.match(
      linkWhatsapp,
      /^https:\/\/wa\.me\/5511982051563\?text=/,
      "Modal deve exibir link válido para WhatsApp configurado em config.js"
    );
    const textoDecodificado = decodeURIComponent(linkWhatsapp.split("?text=")[1] || "");
    assert.match(textoDecodificado, /Andrexpo/);
    assert.match(textoDecodificado, /Gancho para Painel Canaletado/);

    await verificarSemEstouroHorizontal("Celular · Modal de Sucesso");
    assert.deepEqual(nav.obterErros(), []);
  });

  it("regressão anti-XSS via localStorage envenenado (sp_ganchos_canaletado_cart_v1 -> gaveta e orçamento)", async () => {
    await reiniciarSessaoNoViewport(390, 844);

    const payloadXss = '"><img src=x onerror="window.__xss=(window.__xss||0)+1">';
    await nav.avaliar((xss) => {
      localStorage.clear();
      localStorage.setItem(
        "sp_ganchos_canaletado_cart_v1",
        JSON.stringify([
          {
            productId: "item-envenenado-desconhecido",
            productName: xss,
            size: xss,
            finish: xss,
            qty: "abc",
            unitMin: "NaN",
            unitMax: -999,
          },
        ])
      );
    }, payloadXss);

    await nav.navegar("/");

    // 1) Abrir gaveta rápida (#gaveta-lista)
    await nav.clicar("#botao-abrir-lista");
    await nav.aguardarCondicao(() => {
      const g = document.getElementById("gaveta-lista");
      return Boolean(g && !g.hidden);
    });

    const checkGaveta = await nav.avaliar(() => ({
      qtdImgsDom: document.querySelectorAll("img").length,
      xssGlobal: window.__xss,
      textoGaveta: document.getElementById("gaveta-lista")?.textContent || "",
    }));
    assert.equal(checkGaveta.qtdImgsDom, 0, "Nenhuma tag <img> deve ser injetada na gaveta");
    assert.equal(checkGaveta.xssGlobal, undefined, "Script XSS não deve executar na gaveta");
    assert.equal(checkGaveta.textoGaveta.includes("NaN"), false, "Gaveta não deve exibir NaN");

    await nav.clicar("[data-gaveta-fechar]");

    // 2) Navegar para #orcamento (renderiza lista inline + resumo + SVGs)
    await nav.clicar('#nav-inferior [data-ir-visao="orcamento"]');
    await nav.aguardarCondicao(() => window.location.hash === "#orcamento");

    const checkOrcamento = await nav.avaliar(() => ({
      qtdImgsDom: document.querySelectorAll("img").length,
      xssGlobal: window.__xss,
      textoLista: document.getElementById("lista-orcamento-inline")?.textContent || "",
      textoResumo: document.getElementById("resumo-orcamento-inline")?.textContent || "",
      legadoRemovido: localStorage.getItem("sp_ganchos_canaletado_cart_v1") === null,
      chaveNovaPresente: localStorage.getItem("andrexpo_cart_v1") !== null,
    }));
    assert.equal(checkOrcamento.qtdImgsDom, 0, "Nenhuma tag <img> deve ser injetada no orçamento");
    assert.equal(checkOrcamento.xssGlobal, undefined, "Script XSS não deve executar no orçamento");
    assert.equal(checkOrcamento.textoLista.includes("NaN"), false, "Lista inline não deve exibir NaN");
    assert.equal(checkOrcamento.textoResumo.includes("NaN"), false, "Resumo não deve exibir NaN");
    assert.equal(checkOrcamento.legadoRemovido, true);
    assert.equal(checkOrcamento.chaveNovaPresente, true);
    assert.deepEqual(nav.obterErros(), []);
  });

  it("regressão de largura/altura do .toast-aviso em viewport estreito 320×568", async () => {
    await reiniciarSessaoNoViewport(320, 568);
    await verificarSemEstouroHorizontal("Viewport estreito 320×568 · Catálogo");

    await nav.clicar(
      '.linha-produto[data-produto-id="gancho-painel-canaletado"] [data-acao="adicionar"]'
    );

    await nav.aguardarCondicao(() => {
      const toast = document.getElementById("toast-aviso");
      return Boolean(toast && !toast.hidden && toast.classList.contains("visivel"));
    });

    const rectToast = await nav.avaliar(() => {
      const toast = document.getElementById("toast-aviso");
      const r = toast.getBoundingClientRect();
      return {
        width: r.width,
        height: r.height,
        left: r.left,
        right: r.right,
        texto: toast.textContent?.trim() || "",
      };
    });

    assert.ok(rectToast.texto.length > 0, "Toast deve exibir mensagem");
    assert.ok(
      rectToast.width > 180,
      `Toast não pode colapsar para metade da tela em 320px (width=${rectToast.width})`
    );
    assert.ok(
      rectToast.height <= 80,
      `Toast não pode esticar em excesso verticalmente (height=${rectToast.height})`
    );
    assert.ok(rectToast.left >= 0, `Toast saiu à esquerda (left=${rectToast.left})`);
    assert.ok(rectToast.right <= 320, `Toast saiu à direita de 320px (right=${rectToast.right})`);

    await verificarSemEstouroHorizontal("Viewport estreito 320×568 · Com Toast visível");
    assert.deepEqual(nav.obterErros(), []);
  });
});
