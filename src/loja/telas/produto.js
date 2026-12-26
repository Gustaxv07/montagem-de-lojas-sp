import { comprimentoDaHaste, desenhar } from "../../comum/desenho.js";
import { html } from "../../comum/html.js";
import {
  buscarMedida,
  buscarProduto,
  opcoesDaMedida,
  produtosDoLocal,
} from "../../dados/catalogo.js";
import { ganchosParaParede } from "../../servicos/parede.js";
import { adicionarItem, QUANTIDADE_MAXIMA } from "../../servicos/pedido.js";
import { calcularItem, emReais, proximoDesconto } from "../../servicos/precos.js";

const opcao = (grupo, valor, escolhido) => html`
  <label class="opcao">
    <input type="radio" name="${grupo}" value="${valor}" ${valor === escolhido && "checked"} />
    <span data-cor="${grupo === "cor" && valor.split(" ")[0]}">${valor}</span>
  </label>`;

const calculadora = html`
  <dialog class="calculadora" aria-labelledby="titulo-parede">
    <form method="dialog">
      <h2 id="titulo-parede">Quantos eu preciso?</h2>
      <div class="medidas-parede">
        <label>Largura (cm)<input name="largura" type="number" inputmode="numeric" min="12" max="5000" required /></label>
        <label>Altura (cm)<input name="altura" type="number" inputmode="numeric" min="20" max="1000" required /></label>
      </div>
      <p>Conta para produtos de até 10 cm de largura, com uma fileira a cada 20 cm.</p>
      <output></output>
      <button class="botao principal" value="usar">Usar esta quantidade</button>
      <button class="botao" value="fechar" formnovalidate>Fechar</button>
    </form>
  </dialog>`;

function proximoLote(lotes, atual, direcao) {
  return direcao > 0
    ? (lotes.find((lote) => lote > atual) ?? Math.min(QUANTIDADE_MAXIMA, atual + lotes.at(-1)))
    : (lotes.findLast((lote) => lote < atual) ?? 1);
}

export function telaProduto({ tela, acao, parametro }) {
  const produto = buscarProduto(parametro);
  if (!produto) return null;

  const unicaMedida = produto.medidas.length === 1;
  const escolha = {
    medida: unicaMedida ? produto.medidas[0].nome : null,
    cor: produto.cores[0],
    quantidade: produto.loteInicial,
  };
  const opcoes = () =>
    opcoesDaMedida(produto, buscarMedida(produto, escolha.medida) ?? produto.medidas[0]);

  tela.innerHTML = html`
    <div class="palco"></div>
    <p class="resumo-produto"><strong>${produto.uso}.</strong> ${produto.carga}.</p>
    <form class="escolhas">
      <fieldset><legend>Medida</legend>
        <div class="opcoes ${produto.medidas.some(({ nome }) => nome.length > 6) && "largas"}">
          ${produto.medidas.map(({ nome }) => opcao("medida", nome, escolha.medida))}
        </div></fieldset>
      <fieldset><legend>Cor</legend><div class="opcoes" data-cores></div></fieldset>
      <fieldset><legend>Quantidade <span class="dica-desconto"></span></legend>
        <div class="quantidade">
          <button type="button" data-passo="-1" aria-label="Diminuir quantidade">−</button>
          <input name="quantidade" type="number" inputmode="numeric" min="1" max="${QUANTIDADE_MAXIMA}" aria-label="Quantidade" />
          <button type="button" data-passo="1" aria-label="Aumentar quantidade">+</button>
        </div></fieldset>
    </form>
    ${produto.calculaParede &&
    html`<button class="ajuda" type="button" data-calcular>Calcular quantos eu preciso</button>${calculadora}`}`;
  acao.innerHTML = html`<button class="botao principal" type="button"></button>`;

  const palco = tela.querySelector(".palco");
  const formulario = tela.querySelector(".escolhas");
  const campoQuantidade = formulario.elements.quantidade;
  const botao = acao.querySelector("button");
  const dica = tela.querySelector(".dica-desconto");
  let hasteAnterior = 40;

  function atualizarDesenho() {
    const haste = comprimentoDaHaste(escolha.medida);
    palco.innerHTML = desenhar(produto.desenho, { ...escolha, haste: hasteAnterior });
    const desenho = palco.firstElementChild;
    desenho.getBoundingClientRect();
    desenho.style.setProperty("--haste", haste);
    hasteAnterior = haste;
  }

  function atualizarCores() {
    const { cores } = opcoes();
    if (!cores.includes(escolha.cor)) escolha.cor = cores[0];
    tela.querySelector("[data-cores]").innerHTML = html`${cores.map((cor) =>
      opcao("cor", cor, escolha.cor),
    )}`;
  }

  function atualizarDica() {
    const proximo = proximoDesconto(escolha.quantidade);
    const vale = escolha.medida && escolha.quantidade && proximo <= opcoes().lotes.at(-1);
    dica.textContent = vale
      ? `Levando ${proximo}: ${emReais(calcularItem({ produtoId: produto.id, ...escolha, quantidade: proximo }).unitario)} cada`
      : "";
  }

  function atualizarPreco() {
    atualizarDica();
    botao.disabled = !escolha.medida || !escolha.quantidade;
    if (!escolha.medida) {
      botao.textContent = "Escolha a medida";
      return;
    }
    if (!escolha.quantidade) {
      botao.textContent = "Escolha a quantidade";
      return;
    }
    const { unitario, total, desconto } = calcularItem({ produtoId: produto.id, ...escolha });
    botao.innerHTML = html`
      <span>Colocar no pedido<small>${emReais(unitario)} cada${desconto > 0 &&
      `, já com ${Math.round(desconto * 100)}% de desconto`}</small></span>
      <span>${emReais(total)}</span>`;
  }

  function mudarQuantidade(quantidade) {
    escolha.quantidade = quantidade;
    campoQuantidade.value = quantidade;
    atualizarPreco();
  }

  formulario.addEventListener("submit", (evento) => evento.preventDefault());
  formulario.addEventListener("input", ({ target }) => {
    if (target.name === "quantidade") {
      const valor = Math.floor(Number(target.value));
      escolha.quantidade = valor >= 1 && valor <= QUANTIDADE_MAXIMA ? valor : 0;
    } else {
      escolha[target.name] = target.value;
      if (target.name === "medida") {
        const lotesAntes = opcoes().lotes;
        atualizarCores();
        if (lotesAntes !== produto.lotes) mudarQuantidade(lotesAntes[0]);
      }
      atualizarDesenho();
    }
    atualizarPreco();
  });
  formulario.addEventListener("click", ({ target }) => {
    const passo = Number(target.dataset.passo);
    if (passo) mudarQuantidade(proximoLote(opcoes().lotes, escolha.quantidade, passo));
  });
  botao.addEventListener("click", () => {
    adicionarItem({ produtoId: produto.id, ...escolha });
    location.hash = "#/pedido";
  });
  if (produto.calculaParede) ligarCalculadora(tela, mudarQuantidade);

  atualizarCores();
  atualizarDesenho();
  mudarQuantidade(produto.loteInicial);

  const unicoDoLocal = produtosDoLocal(produto.local).length === 1;
  return { titulo: produto.nome, voltar: unicoDoLocal ? "#/" : `#/local/${produto.local}` };
}

function ligarCalculadora(tela, usarQuantidade) {
  const dialogo = tela.querySelector(".calculadora");
  const formulario = dialogo.querySelector("form");
  const resultado = formulario.querySelector("output");
  const calcular = () =>
    ganchosParaParede(
      Number(formulario.elements.largura.value),
      Number(formulario.elements.altura.value),
    );

  tela.querySelector("[data-calcular]").addEventListener("click", () => dialogo.showModal());
  formulario.addEventListener("input", () => {
    const quantidade = calcular();
    resultado.textContent = quantidade ? `Cerca de ${quantidade} ganchos` : "";
  });
  formulario.addEventListener("submit", ({ submitter }) => {
    if (submitter.value === "usar") usarQuantidade(Math.min(QUANTIDADE_MAXIMA, calcular()));
  });
}
