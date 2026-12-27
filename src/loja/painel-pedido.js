import { html } from "../comum/html.js";
import { ICONES } from "../comum/icones.js";
import { listarItens, removerItem } from "../servicos/pedido.js";
import { calcularTotal, emReais } from "../servicos/precos.js";
import { recolherLinha, semMovimento } from "./movimento.js";
import { contarItens, linhaDoItem } from "./partes.js";

const CURVA = "cubic-bezier(.22,1,.36,1)";
const MARGEM = 16;
const VAO = 10;
const ALTURA_MAXIMA = 620;
const FECHAR_MS = 340;
const TOQUE_DUPLO_MS = 300;

const MOLDURA = html`
  <div class="painel-veu"></div>
  <div class="painel-sombra"></div>
  <div class="painel-folha">
    <div class="painel-caixa" role="dialog" aria-modal="true" aria-labelledby="titulo-pedido" tabindex="-1">
      <div class="painel-topo"><h2 id="titulo-pedido">Meu pedido</h2><span></span>
        <button type="button" aria-label="Fechar pedido">${ICONES.fechar}</button></div>
      <ul class="itens"></ul>
      <div class="painel-fim"></div>
    </div>
  </div>
  <p class="so-leitor" role="status"></p>`;

const fimComItens = (itens) => html`
  <p class="total"><span>Total estimado</span><b>${emReais(calcularTotal(itens))}</b></p>
  <a class="botao principal whatsapp" href="#/pedido">Continuar pedido</a>
  <a class="ajuda" href="#/" data-produtos>Colocar mais produtos</a>`;

const FIM_VAZIO = html`
  <p><strong>Seu pedido está vazio.</strong></p>
  <p class="aviso">Escolha um produto e toque em “Colocar no pedido”.</p>
  <a class="botao principal" href="#/" data-produtos>Escolher produtos</a>`;

const visivel = (elemento) => Boolean(elemento?.isConnected && elemento.offsetWidth);

/**
 * Painel do pedido que cresce do botão tocado e volta para ele.
 * Uma folha do tamanho da tela é recortada do contorno do botão até o do painel, então nenhum texto estica.
 */
export function criarPainelDoPedido(camada, { botoesFixos }) {
  camada.innerHTML = MOLDURA;
  const parte = (classe) => camada.querySelector(`.${classe}`);
  const [veu, sombra, folha, caixa] = ["painel-veu", "painel-sombra", "painel-folha", "painel-caixa"].map(parte);
  const lista = camada.querySelector(".itens");
  const fim = parte("painel-fim");
  const aviso = camada.querySelector("[role=status]");

  let aberto = false;
  let origem = null;
  let lugar = null;
  let altura = 0;
  let relogio = 0;
  let abriuEm = 0;
  let tirouEm = 0;
  let tirando = 0;

  const botaoFixo = () => botoesFixos.find(visivel) ?? null;

  function contornoDe(elemento) {
    const { left: x, top: y, width: largura, height } = elemento.getBoundingClientRect();
    const estilo = getComputedStyle(elemento);
    const semCor = /^(transparent|rgba\(.*, 0\))$/.test(estilo.backgroundColor);
    const canto = estilo.borderTopLeftRadius;
    const raio = canto.endsWith("%") ? height / 2 : Number.parseFloat(canto) || 0;
    return {
      x, y, largura, altura: height,
      raio: Math.min(raio, largura / 2, height / 2),
      cor: semCor ? "var(--grafite)" : estilo.backgroundColor,
    };
  }

  const recorte = (c) =>
    `inset(${c.y}px ${camada.offsetWidth - c.x - c.largura}px ${camada.offsetHeight - c.y - c.altura}px ${c.x}px round ${c.raio}px)`;

  // Abre para o lado com mais espaço e alinha pela borda do botão mais perto do canto.
  function posicionar(botao) {
    const tela = { largura: camada.offsetWidth, altura: camada.offsetHeight };
    const largura = Math.min(tela.largura >= 860 ? 400 : 358, tela.largura - 2 * MARGEM);
    const acima = botao.y - VAO - MARGEM;
    const abaixo = tela.altura - botao.y - botao.altura - VAO - MARGEM;
    const sobe = acima >= abaixo;
    const naDireita = botao.x + botao.largura / 2 > tela.largura / 2;
    const encostado = naDireita ? botao.x + botao.largura - largura : botao.x;
    const x = Math.max(MARGEM, Math.min(encostado, tela.largura - MARGEM - largura));
    const borda = sobe ? botao.y - VAO : botao.y + botao.altura + VAO;
    Object.assign(caixa.style, {
      left: `${x}px`,
      width: `${largura}px`,
      maxHeight: `${Math.min(ALTURA_MAXIMA, sobe ? acima : abaixo)}px`,
      top: sobe ? "auto" : `${borda}px`,
      bottom: sobe ? `${tela.altura - borda}px` : "auto",
    });
    lugar = { x, largura, sobe, borda };
    altura = caixa.offsetHeight;
  }

  const contornoDoPainel = () => ({
    ...lugar,
    y: lugar.sobe ? lugar.borda - altura : lugar.borda,
    altura,
    raio: 20,
  });

  function mover(elemento, transicao, estilos) {
    elemento.style.transition = semMovimento() ? "none" : transicao;
    Object.assign(elemento.style, estilos);
  }

  function moverSombra(transicao) {
    const c = contornoDoPainel();
    mover(sombra, transicao, {
      left: `${c.x}px`, top: `${c.y}px`, width: `${c.largura}px`, height: `${c.altura}px`, opacity: 1,
    });
  }

  function desenhar() {
    const itens = listarItens();
    lista.innerHTML = html`${itens.map(linhaDoItem)}`;
    atualizarFim();
  }

  function atualizarFim() {
    const itens = listarItens();
    parte("painel-topo").querySelector("span").textContent = itens.length ? contarItens(itens) : "";
    fim.innerHTML = itens.length ? fimComItens(itens) : FIM_VAZIO;
  }

  function abrir(botao, { mostrarItem } = {}) {
    origem = visivel(botao) ? botao : botaoFixo();
    if (!origem) return;
    clearTimeout(relogio);
    const estavaParado = getComputedStyle(folha).visibility === "hidden";
    aberto = true;
    abriuEm = Date.now();
    desenhar();
    const inicio = contornoDe(origem);
    posicionar(inicio);
    if (estavaParado) {
      for (const elemento of [folha, caixa, veu]) elemento.style.transition = "none";
      Object.assign(folha.style, { clipPath: recorte(inicio), backgroundColor: inicio.cor, opacity: 0 });
      Object.assign(caixa.style, { opacity: 0 });
      lista.scrollTop = lista.children[mostrarItem]?.offsetTop ?? 0;
    }
    camada.classList.add("visivel", "aberto");
    void folha.offsetWidth;
    mover(folha, `clip-path 420ms ${CURVA}, background-color 140ms linear, opacity 40ms linear`, {
      clipPath: recorte(contornoDoPainel()),
      backgroundColor: "#ffffff",
      opacity: 1,
    });
    mover(caixa, "opacity 180ms linear 110ms", { opacity: 1 });
    mover(veu, "opacity 180ms linear", { opacity: 1 });
    moverSombra("opacity 180ms linear 240ms");
    caixa.focus({ preventScroll: true });
    for (const fixo of botoesFixos) fixo.setAttribute("aria-expanded", "true");
  }

  function fechar({ devolverFoco = true } = {}) {
    if (!aberto) return;
    aberto = false;
    const alvo = visivel(origem) ? origem : botaoFixo();
    camada.classList.remove("aberto");
    const contorno = alvo && contornoDe(alvo);
    mover(folha, `clip-path 320ms ${CURVA}, background-color 160ms linear 120ms, opacity 100ms linear 220ms`, {
      ...(contorno && { clipPath: recorte(contorno), backgroundColor: contorno.cor }),
      opacity: 0,
    });
    mover(caixa, "opacity 100ms linear", { opacity: 0 });
    mover(veu, "opacity 180ms linear", { opacity: 0 });
    mover(sombra, "opacity 80ms linear", { opacity: 0 });
    if (devolverFoco) alvo?.focus({ preventScroll: true });
    for (const fixo of botoesFixos) fixo.setAttribute("aria-expanded", "false");
    relogio = setTimeout(() => camada.classList.remove("visivel"), semMovimento() ? 0 : FECHAR_MS);
  }

  // O conteúdo mudou de altura: o recorte acompanha. Enquanto uma linha recolhe, segue quadro a quadro.
  function ajustarAltura() {
    if (!aberto || caixa.offsetHeight === altura) return;
    altura = caixa.offsetHeight;
    const junto = tirando > 0;
    mover(folha, junto ? "none" : `clip-path 320ms ${CURVA}`, { clipPath: recorte(contornoDoPainel()) });
    moverSombra(junto ? "none" : `top 320ms ${CURVA}, height 320ms ${CURVA}`);
  }

  function reposicionar() {
    if (!aberto) return;
    if (!visivel(origem)) origem = botaoFixo();
    if (!origem) return;
    posicionar(contornoDe(origem));
    mover(folha, "none", { clipPath: recorte(contornoDoPainel()) });
    moverSombra("none");
  }

  async function tirar(botao) {
    const linha = botao.closest("li");
    const restantes = [...lista.querySelectorAll("li:not(.saindo)")];
    const indice = restantes.indexOf(linha);
    if (indice < 0) return;
    const vizinha = restantes[indice + 1] ?? restantes[indice - 1];
    (vizinha?.querySelector("button") ?? caixa).focus({ preventScroll: true });
    aviso.textContent = `${linha.querySelector("strong").textContent} tirado do pedido.`;
    removerItem(indice);
    tirando += 1;
    if (vizinha) atualizarFim();
    await recolherLinha(linha);
    linha.remove();
    tirando -= 1;
    if (!listarItens().length) atualizarFim();
  }

  // A lista encolhe ao tirar um item: o segundo toque de um toque duplo cairia em outro botão.
  const toqueRepetido = ({ detail }, desde, limite) => detail !== 0 && Date.now() - desde < limite;

  veu.addEventListener("click", () => {
    if (Date.now() - abriuEm > TOQUE_DUPLO_MS) fechar();
  });
  caixa.addEventListener("click", (evento) => {
    const alvo = evento.target.closest("button, a");
    if (!alvo) return;
    if ("tirar" in alvo.dataset) {
      if (toqueRepetido(evento, tirouEm, 500)) return;
      tirouEm = Date.now();
      tirar(alvo);
    } else if (alvo.matches(".painel-topo button")) {
      if (!toqueRepetido(evento, tirouEm, 500)) fechar();
    } else if ("produtos" in alvo.dataset && document.body.dataset.tela === "inicio") {
      evento.preventDefault();
      fechar();
      document.querySelector(".catalogo").scrollIntoView({ behavior: semMovimento() ? "auto" : "smooth" });
    }
  });
  camada.addEventListener("keydown", (evento) => {
    if (!aberto) return;
    if (evento.key === "Escape") {
      evento.preventDefault();
      fechar();
    }
    if (evento.key !== "Tab") return;
    const alcancaveis = [...caixa.querySelectorAll("li:not(.saindo) button, .painel-topo button, .painel-fim a")];
    const indice = alcancaveis.indexOf(document.activeElement);
    const naPonta = evento.shiftKey ? indice <= 0 : indice === alcancaveis.length - 1;
    if (!naPonta) return;
    evento.preventDefault();
    alcancaveis.at(evento.shiftKey ? -1 : 0).focus();
  });
  for (const botao of botoesFixos) {
    botao.addEventListener("click", (evento) => {
      if (toqueRepetido(evento, abriuEm, TOQUE_DUPLO_MS)) return;
      if (aberto) fechar();
      else abrir(botao);
    });
  }
  new ResizeObserver(ajustarAltura).observe(caixa);
  new ResizeObserver(reposicionar).observe(camada);

  return { abrir, fechar, estaAberto: () => aberto, atualizar: () => aberto && desenhar() };
}
