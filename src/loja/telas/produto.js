import { html } from "../../comum/html.js";
import { criarPalco } from "../../comum/palco.js";
import { buscarMedida, buscarProduto, LOCAIS, opcoesDaMedida } from "../../dados/catalogo.js";
import { adicionarItem, QUANTIDADE_MAXIMA } from "../../servicos/pedido.js";
import { calcularItem, descontoPorQuantidade, emReais } from "../../servicos/precos.js";
import { amostraDeCor, etiqueta } from "../partes.js";

const opcao = ({ grupo, valor, escolhido, conteudo = valor }) => html`
  <label class="opcao">
    <input type="radio" name="${grupo}" value="${valor}" ${valor === escolhido && "checked"} />
    <span>${conteudo}</span>
  </label>`;

const loteComDesconto = (lote) => {
  const desconto = Math.round(descontoPorQuantidade(lote) * 100);
  return html`<b>${lote}</b><small>${desconto ? `−${desconto}%` : "peça"}</small>`;
};

const ficha = (produto) => html`
  <section class="ficha"><h2>Ficha do produto</h2>
    <dl>
      <div><dt>Para que serve</dt><dd>${produto.uso}</dd></div>
      <div><dt>${produto.local === "acessorios" ? "Detalhe" : "Carga"}</dt><dd>${produto.carga}</dd></div>
      <div><dt>Onde vai</dt><dd>${LOCAIS.find(({ id }) => id === produto.local).nome}</dd></div>
      <div><dt>Cores</dt><dd>${produto.cores.join(", ")}</dd></div>
    </dl></section>`;

const quantidadeValida = (valor) => {
  const numero = Math.floor(Number(valor));
  return numero >= 1 && numero <= QUANTIDADE_MAXIMA ? numero : 0;
};

export function telaProduto({ tela, acao, parametro, opcoes: pedidas }) {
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
    <div class="palco"></div>
    <form class="escolhas">
      <fieldset><legend>Cor</legend><div class="opcoes cores" data-cores></div></fieldset>
      <fieldset><legend>Medida</legend>
        <div class="opcoes ${produto.medidas.some(({ nome }) => nome.length > 6) && "largas"}">
          ${produto.medidas.map(({ nome }) => opcao({ grupo: "medida", valor: nome, escolhido: escolha.medida }))}
        </div></fieldset>
      <fieldset><legend>Quantidade</legend>
        <div class="opcoes lotes" data-lotes></div>
        <label class="outra">Outra quantidade
          <input name="quantidade" type="number" inputmode="numeric" min="1" max="${QUANTIDADE_MAXIMA}" /></label>
      </fieldset>
      ${produto.calculaParede &&
      html`<a class="ajuda" href="#/calcular/${produto.id}">Calcular quantos cabem na parede</a>`}
    </form>
    ${ficha(produto)}`;
  acao.innerHTML = html`<div class="fechar"><span data-preco></span>
    <button class="botao principal" type="button"></button></div>`;

  const formulario = tela.querySelector(".escolhas");
  const campoQuantidade = formulario.elements.quantidade;
  const botao = acao.querySelector("button");
  const mostrarNoPalco = criarPalco(tela.querySelector(".palco"), produto.desenho);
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
    if (falta) {
      preco.replaceChildren();
      return;
    }
    const { unitario, total } = calcularItem({ produtoId: produto.id, ...escolha });
    preco.innerHTML = etiqueta(total, `${emReais(unitario)} cada`);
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
    adicionarItem({ produtoId: produto.id, ...escolha });
    location.hash = "#/pedido";
  });

  atualizarCores();
  atualizarDesenho();
  mudarQuantidade(escolha.quantidade);
  return { titulo: produto.nome };
}
