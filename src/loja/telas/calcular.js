import { html } from "../../comum/html.js";
import { buscarProduto, PRODUTOS } from "../../dados/catalogo.js";
import { distribuirNaParede } from "../../servicos/parede.js";
import { QUANTIDADE_MAXIMA } from "../../servicos/pedido.js";
import { calcularItem, emReais } from "../../servicos/precos.js";

const MEDIDA = "15 cm";
const COR = "Zincado";
const PASSO_CM = 10;
const LIMITES = {
  largura: { rotulo: "Largura", inicial: 120, min: 20, max: 1000 },
  altura: { rotulo: "Altura", inicial: 100, min: 20, max: 300 },
};

// Vista de frente: ranhuras do painel e um gancho em cada posição.
export function desenharParede({ colunas, linhas }) {
  const passoX = 12;
  const passoY = 20;
  const largura = colunas * passoX;
  const altura = linhas * passoY;
  const ganchos = Array.from({ length: colunas * linhas }, (_, i) => {
    const x = (i % colunas) * passoX + passoX / 2;
    const y = Math.floor(i / colunas) * passoY + 5;
    return `<rect x="${x - 1.3}" y="${y - 2}" width="2.6" height="8" rx=".6" fill="#fff" stroke="#69737b" stroke-width=".4"/><circle cx="${x}" cy="${y + 2.4}" r="1" fill="#202428"/>`;
  });
  const ranhuras = Array.from(
    { length: linhas * 2 },
    (_, i) => `<path d="M0 ${i * 10 + 4}H${largura}" stroke="#97a2aa" stroke-width="1.4"/>`,
  );
  return html([
    `<svg class="parede" viewBox="-1 -1 ${largura + 2} ${altura + 2}" aria-hidden="true"><rect width="${largura}" height="${altura}" fill="#cfd6db" stroke="#8b959d" stroke-width=".6"/>${ranhuras.join("")}${ganchos.join("")}</svg>`,
  ]);
}

const campoDeMedida = ([nome, { rotulo, inicial, min, max }]) => html`
  <fieldset><legend>${rotulo} em cm</legend>
    <div class="quantidade">
      <button type="button" data-campo="${nome}" data-passo="-1" aria-label="Diminuir ${rotulo.toLowerCase()}">−</button>
      <input name="${nome}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${inicial}" aria-label="${rotulo} em centímetros" />
      <button type="button" data-campo="${nome}" data-passo="1" aria-label="Aumentar ${rotulo.toLowerCase()}">+</button>
    </div></fieldset>`;

const opcaoDeGancho = (produto, escolhido) => html`
  <label class="opcao"><input type="radio" name="produto" value="${produto.id}" ${produto === escolhido && "checked"} />
    <span>${produto.nome}</span></label>`;

export function telaCalcular({ tela, acao, parametro }) {
  const ganchos = PRODUTOS.filter(({ calculaParede }) => calculaParede);
  const inicial = ganchos.find(({ id }) => id === parametro) ?? ganchos[0];

  tela.innerHTML = html`
    <div class="palco palco-parede"></div>
    <form class="escolhas">
      <output class="resultado"></output>
      <div class="par">${Object.entries(LIMITES).map(campoDeMedida)}</div>
      <fieldset><legend>Qual gancho?</legend>
        <div class="opcoes largas">${ganchos.map((produto) => opcaoDeGancho(produto, inicial))}</div></fieldset>
      <p class="aviso">Conta para produtos de até 10 cm de largura, com uma fileira a cada 20 cm.</p>
    </form>`;
  acao.innerHTML = html`<a class="botao principal"></a>`;

  const formulario = tela.querySelector("form");
  const campos = formulario.elements;
  const lerMedida = (nome) => {
    const { min, max } = LIMITES[nome];
    return Math.min(max, Math.max(min, Math.floor(Number(campos[nome].value)) || min));
  };

  function atualizar() {
    const parede = distribuirNaParede(lerMedida("largura"), lerMedida("altura"));
    const quantidade = Math.min(QUANTIDADE_MAXIMA, parede.colunas * parede.linhas);
    const produto = buscarProduto(campos.produto.value);
    const { total } = calcularItem({ produtoId: produto.id, medida: MEDIDA, cor: COR, quantidade });
    tela.querySelector(".palco").innerHTML = desenharParede(parede);
    tela.querySelector(".resultado").innerHTML = html`<b>${quantidade} ganchos</b>
      <span>${parede.linhas} fileiras de ${parede.colunas}. Cerca de ${emReais(total)} no gancho de ${MEDIDA}.</span>`;
    const botao = acao.querySelector("a");
    botao.href = `#/produto/${produto.id}?${new URLSearchParams({ medida: MEDIDA, cor: COR, quantidade })}`;
    botao.textContent = `Continuar com ${quantidade} ganchos`;
  }

  formulario.addEventListener("submit", (evento) => evento.preventDefault());
  formulario.addEventListener("input", atualizar);
  formulario.addEventListener("change", ({ target }) => {
    if (target.name in LIMITES) target.value = lerMedida(target.name);
  });
  formulario.addEventListener("click", ({ target }) => {
    const { campo, passo } = target.dataset;
    if (!campo) return;
    campos[campo].value = lerMedida(campo) + Number(passo) * PASSO_CM;
    campos[campo].value = lerMedida(campo);
    atualizar();
  });

  atualizar();
  return { titulo: "Calcular parede" };
}
