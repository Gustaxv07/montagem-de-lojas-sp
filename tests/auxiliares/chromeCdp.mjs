// ============================================================================
// DRIVER LEVE DE NAVEGADOR VIA CHROME DEVTOOLS PROTOCOL (CDP)
// ----------------------------------------------------------------------------
// Utiliza apenas módulos nativos do Node.js 26 (`node:http`, `node:fs`,
// `node:path`, `node:os`, `node:child_process` e `WebSocket` global), sem
// dependências externas.
//
// Responsabilidades:
// - Subir um servidor HTTP estático temporário em 127.0.0.1 (porta aleatória)
// - Iniciar o Google Chrome headless com depuração remota
// - Interceptar requisições externas de fontes e Google Sheets via CDP Fetch
// - Coletar erros de console, exceções JavaScript e falhas de rede/log
// - Expor auxiliares em pt-BR para navegação, viewport, cliques e formulários
// ============================================================================

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";

const CAMINHO_CHROME_PADRAO =
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const TIPOS_MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizarCabecalhos(headersObj = {}) {
  const mapa = {};
  for (const [chave, valor] of Object.entries(headersObj || {})) {
    mapa[String(chave).toLowerCase()] = String(valor);
  }
  return mapa;
}

/**
 * Sobe um servidor HTTP estático temporário apontando para a raiz do projeto.
 * @param {string} diretorioRaiz
 * @returns {Promise<{ servidor: http.Server, urlBase: string, fechar: () => Promise<void> }>}
 */
export async function criarServidorEstatico(diretorioRaiz) {
  const raizResolvida = path.resolve(diretorioRaiz);

  const servidor = http.createServer((req, res) => {
    try {
      const urlLimpa = (req.url || "/").split("?")[0].split("#")[0];
      const relativo = decodeURIComponent(urlLimpa === "/" ? "/index.html" : urlLimpa);
      const caminhoArquivo = path.resolve(raizResolvida, `.${relativo}`);

      if (
        caminhoArquivo !== raizResolvida &&
        !caminhoArquivo.startsWith(raizResolvida + path.sep)
      ) {
        res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Acesso negado");
        return;
      }

      if (!fs.existsSync(caminhoArquivo) || fs.statSync(caminhoArquivo).isDirectory()) {
        if (relativo === "/favicon.ico") {
          res.writeHead(204);
          res.end();
          return;
        }
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Arquivo não encontrado");
        return;
      }

      const extensao = path.extname(caminhoArquivo).toLowerCase();
      const tipoMime = TIPOS_MIME[extensao] || "application/octet-stream";
      const conteudo = fs.readFileSync(caminhoArquivo);

      res.writeHead(200, {
        "Content-Type": tipoMime,
        "Cache-Control": "no-store",
      });
      res.end(conteudo);
    } catch (erro) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(`Erro interno: ${erro?.message || String(erro)}`);
    }
  });

  await new Promise((resolve, reject) => {
    servidor.once("error", reject);
    servidor.listen(0, "127.0.0.1", resolve);
  });

  const endereco = servidor.address();
  const porta = typeof endereco === "object" && endereco ? endereco.port : 0;
  const urlBase = `http://127.0.0.1:${porta}`;

  return {
    servidor,
    urlBase,
    fechar: () =>
      new Promise((resolve) => {
        servidor.close(() => resolve());
      }),
  };
}

/**
 * Descobre o alvo de página (WebSocket debugger URL) aberto pelo Chrome.
 * @param {number} portaDepuracao
 * @returns {Promise<string>}
 */
async function obterWebSocketPagina(portaDepuracao) {
  const inicio = Date.now();
  while (Date.now() - inicio < 8000) {
    try {
      const resp = await fetch(`http://127.0.0.1:${portaDepuracao}/json/list`);
      if (resp.ok) {
        const alvos = await resp.json();
        const pagina = alvos.find(
          (alvo) => alvo.type === "page" && alvo.webSocketDebuggerUrl
        );
        if (pagina) {
          return pagina.webSocketDebuggerUrl;
        }
      }
    } catch {
      // Aguarda o endpoint HTTP de depuração responder
    }
    await esperar(80);
  }
  throw new Error("Não foi possível obter a URL WebSocket da página no Chrome CDP.");
}

/**
 * Inicia uma sessão completa do Chrome headless conectado via CDP WebSocket.
 *
 * @param {object} opcoes
 * @param {string} opcoes.diretorioRaiz
 * @param {string} [opcoes.chromePath]
 * @param {string} [opcoes.urlPlanilhaAlvo]
 */
export async function iniciarNavegadorCdp({
  diretorioRaiz,
  chromePath = CAMINHO_CHROME_PADRAO,
  urlPlanilhaAlvo = "",
} = {}) {
  if (!diretorioRaiz) {
    throw new Error("Informe `diretorioRaiz` para iniciar o servidor estático.");
  }

  if (!fs.existsSync(chromePath)) {
    throw new Error(`Executável do Chrome não encontrado em: ${chromePath}`);
  }

  const servidorEstatico = await criarServidorEstatico(diretorioRaiz);
  const perfilTemporario = fs.mkdtempSync(
    path.join(os.tmpdir(), "andrexpo-chrome-cdp-")
  );

  const argumentosChrome = [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${perfilTemporario}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    "--disable-extensions",
    "--disable-sync",
    "--disable-gpu",
    "--window-size=1280,800",
    "about:blank",
  ];

  const processoChrome = spawn(chromePath, argumentosChrome, {
    stdio: ["ignore", "ignore", "pipe"],
    windowsHide: true,
  });

  let portaDepuracao = 0;
  try {
    portaDepuracao = await new Promise((resolve, reject) => {
      let acumulado = "";
      const temporizador = setTimeout(() => {
        reject(
          new Error(`Tempo limite ao iniciar Chrome headless. Saída: ${acumulado}`)
        );
      }, 12000);

      processoChrome.once("exit", (codigo) => {
        clearTimeout(temporizador);
        reject(
          new Error(
            `Chrome encerrou inesperadamente (código ${codigo}). Saída: ${acumulado}`
          )
        );
      });

      processoChrome.stderr.on("data", (pedaco) => {
        acumulado += pedaco.toString("utf8");
        const match = acumulado.match(
          /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//
        );
        if (match) {
          clearTimeout(temporizador);
          resolve(Number(match[1]));
        }
      });
    });
  } catch (erro) {
    try {
      processoChrome.kill();
    } catch {
      // Ignora erro ao encerrar processo
    }
    await servidorEstatico.fechar();
    fs.rmSync(perfilTemporario, { recursive: true, force: true });
    throw erro;
  }

  const wsUrl = await obterWebSocketPagina(portaDepuracao);
  const ws = new WebSocket(wsUrl);

  await new Promise((resolve, reject) => {
    const temporizador = setTimeout(
      () => reject(new Error("Tempo limite ao conectar no WebSocket CDP.")),
      8000
    );
    ws.addEventListener("open", () => {
      clearTimeout(temporizador);
      resolve();
    });
    ws.addEventListener("error", (evento) => {
      clearTimeout(temporizador);
      reject(new Error(`Erro no WebSocket CDP: ${evento?.message || "desconhecido"}`));
    });
  });

  let proximoId = 1;
  const pendentes = new Map();
  const ouvintesEvento = new Map();
  const errosConsole = [];
  const requisicoesPlanilha = [];
  const cabecalhosExtraPorNetworkId = new Map();

  function enviarComando(metodo, params = {}) {
    return new Promise((resolve, reject) => {
      if (ws.readyState !== WebSocket.OPEN) {
        reject(new Error(`WebSocket fechado ao chamar ${metodo}`));
        return;
      }
      const id = proximoId++;
      pendentes.set(id, { resolve, reject, metodo });
      ws.send(JSON.stringify({ id, method: metodo, params }));
    });
  }

  function esperarEvento(nomeEvento, timeoutMs = 8000) {
    return new Promise((resolve, reject) => {
      const lista = ouvintesEvento.get(nomeEvento) || [];
      const temporizador = setTimeout(() => {
        const atual = ouvintesEvento.get(nomeEvento) || [];
        ouvintesEvento.set(
          nomeEvento,
          atual.filter((item) => item !== manipulador)
        );
        reject(new Error(`Tempo limite aguardando evento CDP: ${nomeEvento}`));
      }, timeoutMs);

      function manipulador(params) {
        clearTimeout(temporizador);
        resolve(params);
      }

      lista.push(manipulador);
      ouvintesEvento.set(nomeEvento, lista);
    });
  }

  function ehRequisicaoFontes(url) {
    return /https?:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com)\//i.test(url);
  }

  function ehRequisicaoPlanilha(url) {
    if (/https?:\/\/script\.google(usercontent)?\.com\//i.test(url)) return true;
    if (urlPlanilhaAlvo && url.startsWith(urlPlanilhaAlvo)) return true;
    return false;
  }

  async function tratarRequisicaoPausada(params) {
    const requestId = params.requestId;
    const req = params.request || {};
    const url = req.url || "";

    try {
      if (ehRequisicaoFontes(url)) {
        const ehCss = /fonts\.googleapis\.com/i.test(url);
        const corpo = ehCss
          ? Buffer.from("/* Fontes respondidas localmente em modo offline */\n", "utf8").toString("base64")
          : "";
        await enviarComando("Fetch.fulfillRequest", {
          requestId,
          responseCode: 200,
          responseHeaders: [
            {
              name: "Content-Type",
              value: ehCss ? "text/css; charset=utf-8" : "font/woff2",
            },
            { name: "Access-Control-Allow-Origin", value: "*" },
          ],
          body: corpo,
        });
        return;
      }

      if (ehRequisicaoPlanilha(url)) {
        const cabecalhosExtra = params.networkId
          ? cabecalhosExtraPorNetworkId.get(params.networkId) || {}
          : {};
        const cabecalhosCombinados = {
          ...(req.headers || {}),
          ...cabecalhosExtra,
        };

        requisicoesPlanilha.push({
          url,
          method: req.method || "GET",
          headers: cabecalhosCombinados,
          headersNormalizados: normalizarCabecalhos(cabecalhosCombinados),
          postData: req.postData || "",
          resourceType: params.resourceType || "",
        });

        await enviarComando("Fetch.fulfillRequest", {
          requestId,
          responseCode: 200,
          responseHeaders: [
            { name: "Content-Type", value: "application/json; charset=utf-8" },
          ],
          body: Buffer.from(
            JSON.stringify({ ok: true, interceptado: true }),
            "utf8"
          ).toString("base64"),
        });
        return;
      }

      await enviarComando("Fetch.continueRequest", { requestId });
    } catch {
      // Evita rejeição não tratada se a página estiver fechando
    }
  }

  ws.addEventListener("message", (evento) => {
    let mensagem;
    try {
      mensagem = JSON.parse(String(evento.data));
    } catch {
      return;
    }

    if (typeof mensagem.id === "number") {
      const pendente = pendentes.get(mensagem.id);
      if (pendente) {
        pendentes.delete(mensagem.id);
        if (mensagem.error) {
          pendente.reject(
            new Error(`CDP ${pendente.metodo}: ${mensagem.error.message}`)
          );
        } else {
          pendente.resolve(mensagem.result);
        }
      }
      return;
    }

    const metodo = mensagem.method;
    const params = mensagem.params || {};

    if (metodo === "Runtime.consoleAPICalled" && params.type === "error") {
      const texto = (params.args || [])
        .map((a) => a.value ?? a.description ?? a.type)
        .join(" ");
      errosConsole.push(`console.error: ${texto}`);
    } else if (metodo === "Runtime.exceptionThrown") {
      const det = params.exceptionDetails || {};
      const texto =
        det.exception?.description || det.text || "Exceção JavaScript não capturada";
      errosConsole.push(`exceptionThrown: ${texto}`);
    } else if (metodo === "Log.entryAdded" && params.entry?.level === "error") {
      const origem = params.entry.url ? ` (${params.entry.url})` : "";
      errosConsole.push(`Log.error${origem}: ${params.entry.text || "Erro de log"}`);
    } else if (metodo === "Network.requestWillBeSentExtraInfo") {
      if (params.requestId && params.headers) {
        cabecalhosExtraPorNetworkId.set(params.requestId, params.headers);
      }
    } else if (metodo === "Fetch.requestPaused") {
      void tratarRequisicaoPausada(params);
    }

    const lista = ouvintesEvento.get(metodo);
    if (lista && lista.length > 0) {
      ouvintesEvento.set(metodo, []);
      for (const fn of lista) {
        fn(params);
      }
    }
  });

  await enviarComando("Page.enable");
  await enviarComando("Runtime.enable");
  await enviarComando("Log.enable");
  await enviarComando("Network.enable");

  const padroesFetch = [
    { urlPattern: "*fonts.googleapis.com*", requestStage: "Request" },
    { urlPattern: "*fonts.gstatic.com*", requestStage: "Request" },
    { urlPattern: "*script.google.com*", requestStage: "Request" },
    { urlPattern: "*script.googleusercontent.com*", requestStage: "Request" },
  ];

  if (
    urlPlanilhaAlvo &&
    !/script\.google(usercontent)?\.com/i.test(urlPlanilhaAlvo)
  ) {
    padroesFetch.push({
      urlPattern: `${urlPlanilhaAlvo.replace(/\*$/, "")}*`,
      requestStage: "Request",
    });
  }

  await enviarComando("Fetch.enable", { patterns: padroesFetch });

  /**
   * Ajusta o viewport do navegador (ex.: 390×844 celular ou 1280×800 computador).
   */
  async function definirViewport(largura, altura) {
    await enviarComando("Emulation.setDeviceMetricsOverride", {
      width: largura,
      height: altura,
      deviceScaleFactor: 1,
      mobile: largura < 860,
    });
    await esperar(40);
  }

  /**
   * Avalia uma função ou expressão JavaScript no contexto da página.
   */
  async function avaliar(fnOuExpressao, ...args) {
    const expressao =
      typeof fnOuExpressao === "function"
        ? `(${fnOuExpressao.toString()})(...${JSON.stringify(args)})`
        : String(fnOuExpressao);

    const resposta = await enviarComando("Runtime.evaluate", {
      expression: expressao,
      returnByValue: true,
      awaitPromise: true,
    });

    if (resposta?.exceptionDetails) {
      const msg =
        resposta.exceptionDetails.exception?.description ||
        resposta.exceptionDetails.text ||
        "Erro ao avaliar expressão na página";
      throw new Error(msg);
    }

    return resposta?.result?.value;
  }

  /**
   * Navega para um caminho relativo ao servidor estático ou uma URL completa.
   */
  async function navegar(destino = "/") {
    const urlFinal = /^https?:\/\//i.test(destino)
      ? destino
      : `${servidorEstatico.urlBase}${destino.startsWith("/") ? destino : `/${destino}`}`;

    const promessaLoad = esperarEvento("Page.loadEventFired", 10000);
    await enviarComando("Page.navigate", { url: urlFinal });
    await promessaLoad;

    // Aguarda inicialização dos módulos ES e hidratação inicial
    await avaliar(async () => {
      if (document.readyState !== "complete") {
        await new Promise((r) => window.addEventListener("load", r, { once: true }));
      }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
  }

  /**
   * Clica no primeiro elemento correspondente ao seletor CSS.
   */
  async function clicar(seletor) {
    const resultado = await avaliar((sel) => {
      const el = document.querySelector(sel);
      if (!el) return { ok: false, motivo: `Elemento não encontrado: ${sel}` };
      if (el.disabled || el.getAttribute("aria-disabled") === "true") {
        return { ok: false, motivo: `Elemento desabilitado: ${sel}` };
      }
      if (typeof el.scrollIntoView === "function") {
        el.scrollIntoView({ block: "center", inline: "nearest" });
      }
      el.click();
      return { ok: true };
    }, seletor);

    if (!resultado?.ok) {
      throw new Error(resultado?.motivo || `Falha ao clicar em ${seletor}`);
    }
    await esperar(40);
  }

  /**
   * Preenche um campo de texto/número/textarea disparando eventos `input` e `change`.
   */
  async function preencher(seletor, valor) {
    const resultado = await avaliar(
      (sel, val) => {
        const el = document.querySelector(sel);
        if (!el) return { ok: false, motivo: `Campo não encontrado: ${sel}` };
        el.focus();
        el.value = String(val);
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        return { ok: true, valorAtual: el.value };
      },
      seletor,
      valor
    );

    if (!resultado?.ok) {
      throw new Error(resultado?.motivo || `Falha ao preencher ${seletor}`);
    }
    await esperar(30);
    return resultado.valorAtual;
  }

  /**
   * Seleciona uma opção em um elemento `<select>` disparando `change`.
   */
  async function selecionar(seletor, valor) {
    const resultado = await avaliar(
      (sel, val) => {
        const el = document.querySelector(sel);
        if (!el) return { ok: false, motivo: `Select não encontrado: ${sel}` };
        el.value = String(val);
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        return { ok: true, valorAtual: el.value };
      },
      seletor,
      valor
    );

    if (!resultado?.ok) {
      throw new Error(resultado?.motivo || `Falha ao selecionar ${seletor}`);
    }
    await esperar(30);
    return resultado.valorAtual;
  }

  /**
   * Aguarda até que uma função na página retorne valor verdadeiro.
   */
  async function aguardarCondicao(fn, args = [], timeoutMs = 4000) {
    const inicio = Date.now();
    while (Date.now() - inicio < timeoutMs) {
      const ok = await avaliar(fn, ...args);
      if (ok) return ok;
      await esperar(40);
    }
    throw new Error("Tempo limite excedido aguardando condição na página.");
  }

  function obterRequisicoesPlanilha() {
    return requisicoesPlanilha.map((r) => ({
      ...r,
      headers: { ...r.headers },
      headersNormalizados: { ...r.headersNormalizados },
    }));
  }

  function limparRequisicoesPlanilha() {
    requisicoesPlanilha.length = 0;
  }

  function obterErros() {
    return [...errosConsole];
  }

  function limparErros() {
    errosConsole.length = 0;
  }

  async function fechar() {
    try {
      ws.close();
    } catch {
      // Ignora erro ao fechar WebSocket
    }
    try {
      processoChrome.kill();
    } catch {
      // Ignora erro ao finalizar processo
    }
    await esperar(120);
    await servidorEstatico.fechar();
    try {
      fs.rmSync(perfilTemporario, { recursive: true, force: true });
    } catch {
      // Ignora bloqueio transitório de arquivos no Windows
    }
  }

  return {
    urlBase: servidorEstatico.urlBase,
    navegar,
    definirViewport,
    avaliar,
    clicar,
    preencher,
    selecionar,
    aguardarCondicao,
    obterRequisicoesPlanilha,
    limparRequisicoesPlanilha,
    obterErros,
    limparErros,
    fechar,
  };
}
