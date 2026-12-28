import { html } from "../../comum/html.js";
import { buscarMedida, buscarProduto, LOCAIS, opcoesDaMedida } from "../../dados/catalogo.js";
import { adicionarItem, QUANTIDADE_MAXIMA } from "../../servicos/pedido.js";
import { calcularItem, descontoPorQuantidade, emReais } from "../../servicos/precos.js";
import { fotoDoProduto } from "../fotos.js";
import { ligarPilula } from "../movimento.js";
import { ligarPalco } from "../palco.js";
import { amostraDeCor } from "../partes.js";

const opcao = ({ grupo, valor, escolhido, conteudo = valor }) => html`
  <label class="opcao">
    <input type="radio" name="${grupo}" value="${valor}" ${valor === escolhido && "checked"} />
    <span><span class="rotulo">${conteudo}</span></span>
  </label>`;

const loteComDesconto = (lote) => {
  const desconto = Math.round(descontoPorQuantidade(lote) * 100);
  return html`<b>${lote}</b><small>${desconto ? `−${desconto}%` : "peça"}</small>`;
};

const linhaDaFicha = (nome, valor) => html`
  <div><dt><span class="txt">${nome}</span></dt><dd><span class="txt">${valor}</span></dd></div>`;

const ficha = (produto) => html`
  <section class="ficha"><h2><span class="txt">Ficha do produto</span></h2>
    <dl>
      ${linhaDaFicha("Para que serve", produto.uso)}
      ${linhaDaFicha(produto.local === "acessorios" ? "Detalhe" : "Carga", produto.carga)}
      ${linhaDaFicha("Onde vai", LOCAIS.find(({ id }) => id === produto.local).nome)}
      ${linhaDaFicha("Cores", produto.cores.join(", "))}
      ${linhaDaFicha("Imagem", "Ilustração em 3D")}
    </dl></section>`;

const quantidadeValida = (valor) => {
  const numero = Math.floor(Number(valor));
  return numero >= 1 && numero <= QUANTIDADE_MAXIMA ? numero : 0;
};

export function telaProduto({ tela, acao, parametro, opcoes: pedidas, abrirPedido }) {
  const produto = buscarProduto(parametro);
  if (!produto) return null;

  const medidaPedida = buscarMedida(produto, pedidas.medida)?.nome;
  const escolha = {
    medida: medidaPedida ?? (produto.medidas.length === 1 ? produto.medidas[0].nome : null),
    cor: produto.cores.includes(pedidas.cor) ? pedidas.cor : produto.cores[0],
    quantidade: quantidadeValida(pedidas.quantidade) || produto.loteInicial,
  };
  const opcoes = () =>
    opcoesDaMedida(produto, buscarMedida(produto, escolha.medida) ?? produto.medidas[0]);

  tela.innerHTML = html`
    <div class="palco"><div class="palco-cena"><img src="${fotoDoProduto(produto, escolha)}" alt="${produto.nome}" /></div>
      <svg class="cota" aria-hidden="true"><path /></svg><output class="cota-texto"></output></div>
    <form class="escolhas">
      <fieldset><legend><span class="txt">Cor</span></legend><div class="opcoes cores" data-cores></div></fieldset>
      <fieldset><legend><span class="txt">Medida</span></legend>
        <div class="opcoes ${produto.medidas.some(({ nome }) => nome.length > 6) && "largas"}">
          ${produto.medidas.map(({ nome }) => opcao({ grupo: "medida", valor: nome, escolhido: escolha.medida }))}
        </div></fieldset>
      <fieldset><legend><span class="txt">Quantidade</span></legend>
        <div class="opcoes lotes" data-lotes></div>
        <label class="outra"><span class="txt">Outra quantidade</span>
          <input name="quantidade" type="number" inputmode="numeric" min="1" max="${QUANTIDADE_MAXIMA}" /></label>
      </fieldset>
      ${produto.calculaParede &&
      html`<a class="ajuda" href="#/calcular/${produto.id}"><span class="txt">Calcular quantos cabem na parede</span></a>`}
    </form>
    ${ficha(produto)}`;
  acao.innerHTML = html`<div class="fechar"><span data-preco></span>
    <button class="botao principal" type="button"></button></div>`;

  const formulario = tela.querySelector(".escolhas");
  const campoQuantidade = formulario.elements.quantidade;
  const botao = acao.querySelector("button");
  let mostrarNoPalco = () => {};
  const atualizarDesenho = () =>
    mostrarNoPalco(escolha.medida ?? produto.medidas[0].nome, escolha.cor);

  function atualizarCores() {
    const { cores } = opcoes();
    if (!cores.includes(escolha.cor)) escolha.cor = cores[0];
    tela.querySelector("[data-cores]").innerHTML = html`${cores.map((cor) =>
      opcao({
        grupo: "cor",
        valor: cor,
        escolhido: escolha.cor,
        conteudo: html`${amostraDeCor(cor)}${cor}`,
      }),
    )}`;
  }

  function atualizarLotes() {
    tela.querySelector("[data-lotes]").innerHTML = html`${opcoes().lotes.map((lote) =>
      opcao({
        grupo: "lote",
        valor: lote,
        escolhido: escolha.quantidade,
        conteudo: loteComDesconto(lote),
      }),
    )}`;
  }

  function atualizarPreco() {
    const falta = (!escolha.medida && "a medida") || (!escolha.quantidade && "a quantidade");
    botao.disabled = Boolean(falta);
    botao.textContent = falta ? `Escolha ${falta}` : "Colocar no pedido";
    const preco = acao.querySelector("[data-preco]");
    preco.classList.toggle("sem-preco", Boolean(falta));
    if (falta) return;
    const { unitario, total } = calcularItem({ produtoId: produto.id, ...escolha });
    preco.innerHTML = html`<b>${emReais(total)}</b>${emReais(unitario)} cada`;
  }

  function mudarQuantidade(quantidade) {
    escolha.quantidade = quantidade;
    campoQuantidade.value = quantidade;
    atualizarLotes();
    atualizarPreco();
  }

  function mudarMedida(medida) {
    const lotesAntes = opcoes().lotes;
    escolha.medida = medida;
    atualizarCores();
    const { lotes } = opcoes();
    // A chave magnética, por exemplo, sai de 1 em 1 e não de 100 em 100.
    if (lotes !== lotesAntes) mudarQuantidade(lotes === produto.lotes ? produto.loteInicial : lotes[0]);
  }

  formulario.addEventListener("submit", (evento) => evento.preventDefault());
  formulario.addEventListener("input", ({ target }) => {
    if (target.name === "lote") {
      escolha.quantidade = Number(target.value);
      campoQuantidade.value = target.value;
    }
    if (target.name === "quantidade") {
      escolha.quantidade = quantidadeValida(target.value);
      atualizarLotes();
    }
    if (target.name === "cor") escolha.cor = target.value;
    if (target.name === "medida") mudarMedida(target.value);
    if (target.name === "cor" || target.name === "medida") atualizarDesenho();
    atualizarPreco();
  });
  botao.addEventListener("click", () => {
    abrirPedido(botao, adicionarItem({ produtoId: produto.id, ...escolha }));
  });

  atualizarCores();
  mudarQuantidade(escolha.quantidade);
  for (const opcoesDoGrupo of tela.querySelectorAll(".opcoes")) ligarPilula(opcoesDoGrupo);
  ligarPalco(...prepararPalco(tela.querySelector(".palco"), produto.desenho, (mostrar) => {
    mostrarNoPalco = mostrar;
    atualizarDesenho();
  }));
  return { titulo: produto.nome };
}

const CRESCER_MS = 320;
const SO_COMPRIMENTO = /^(\d+) cm$/;

/** Argumentos do palco do produto: gira com o dedo, mostra a medida e cresce até o novo tamanho. */
function prepararPalco(palco, tipo, aoLigar) {
  const linha = palco.querySelector(".cota path");
  const texto = palco.querySelector(".cota-texto");
  let cota = null;
  let comprimento = null;
  let animacao = 0;

  function posicionarCota(naTela) {
    linha.parentElement.toggleAttribute("hidden", !cota);
    texto.hidden = !cota;
    if (!cota) return;
    const [x1, y1] = naTela(cota.de);
    const [x2, y2] = naTela(cota.ate);
    linha.setAttribute("d", `M${x1} ${y1 - 6}v12M${x1} ${y1}L${x2} ${y2}M${x2} ${y2 - 6}v12`);
    texto.textContent = cota.texto;
    texto.style.translate = `calc(${(x1 + x2) / 2}px - 50%) calc(${(y1 + y2) / 2}px - 50%)`;
  }

  const usar = (estudio, { criarModelo }) => {
    const pintar = (medida, cor) => {
      const pronto = criarModelo(tipo, { medida, cor });
      cota = pronto.cota && { ...pronto.cota, texto: pronto.texto };
      estudio.mostrar(pronto);
    };
    aoLigar((medida, cor) => {
      cancelAnimationFrame(animacao);
      const novo = Number(SO_COMPRIMENTO.exec(medida)?.[1]) || null;
      const antigo = comprimento;
      comprimento = novo;
      if (!novo || !antigo || novo === antigo) {
        pintar(medida, cor);
        return;
      }
      const inicio = performance.now();
      const crescer = (agora) => {
        const t = Math.min(1, Math.max(0, (agora - inicio) / CRESCER_MS));
        pintar(`${Math.round(antigo + (novo - antigo) * (1 - (1 - t) ** 3))} cm`, cor);
        if (t < 1) animacao = requestAnimationFrame(crescer);
      };
      animacao = requestAnimationFrame(crescer);
    });
  };
  return [palco.querySelector(".palco-cena"), { margem: 0.82, entrada: 0.5, aoDesenhar: posicionarCota }, usar];
}
