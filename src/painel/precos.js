import { html } from "../comum/html.js";
import { PRODUTOS } from "../dados/catalogo.js";
import { buscarPrecos } from "../servicos/banco.js";
import { emReais, precoBase, usarPrecosDoBanco } from "../servicos/precos.js";
import { salvarPreco } from "./dados.js";

const lerValor = (texto) => {
  const limpo = texto.replace(/[R$\s]/g, "");
  return Number(limpo.includes(",") ? limpo.replaceAll(".", "").replace(",", ".") : limpo);
};

const mostrarValor = (valor) => valor.toFixed(2).replace(".", ",");

const linha = (produto, { nome }) => html`
  <label class="linha-preco">${nome}
    <input inputmode="decimal" value="${mostrarValor(precoBase(produto.id, nome))}"
      data-produto="${produto.id}" data-medida="${nome}" /></label>`;

export function abaPrecos({ area, avisar, falhou }) {
  let ativa = true;

  async function carregar() {
    try {
      usarPrecosDoBanco(await buscarPrecos());
    } catch (erro) {
      if (ativa) falhou(erro);
      return;
    }
    if (!ativa) return;
    area.innerHTML = html`
      <p class="explica">Preço de 1 peça, sem desconto. Mudou o número, já está salvo.</p>
      ${PRODUTOS.map(
        (produto) => html`<details><summary>${produto.nome}</summary>
          ${produto.medidas.map((medida) => linha(produto, medida))}</details>`,
      )}`;
  }

  const aoMudar = async ({ target }) => {
    const { produto, medida } = target.dataset;
    const valor = Math.round(lerValor(target.value) * 100) / 100;
    if (!(valor > 0)) {
      target.value = mostrarValor(precoBase(produto, medida));
      avisar("Preço inválido. Voltei o valor anterior.");
      return;
    }
    try {
      await salvarPreco(produto, medida, valor);
      target.value = mostrarValor(valor);
      avisar(`Salvo: ${medida} por ${emReais(valor)}.`);
      usarPrecosDoBanco(await buscarPrecos());
    } catch (erro) {
      falhou(erro);
    }
  };

  area.addEventListener("change", aoMudar);
  carregar();
  return () => {
    ativa = false;
  };
}
