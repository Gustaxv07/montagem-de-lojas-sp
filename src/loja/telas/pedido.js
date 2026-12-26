import { html } from "../../comum/html.js";
import { buscarProduto } from "../../dados/catalogo.js";
import { bancoConfigurado, registrarPedido } from "../../servicos/banco.js";
import {
  concluirPedido,
  lerCliente,
  listarItens,
  removerItem,
  salvarCliente,
} from "../../servicos/pedido.js";
import { fotoDoProduto } from "../fotos.js";
import { calcularItem, calcularTotal, emReais } from "../../servicos/precos.js";
import {
  digitosDoTelefone,
  formatarTelefone,
  linkDoWhatsapp,
  mensagemDoPedido,
  telefoneValido,
} from "../../servicos/whatsapp.js";

const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const novoCodigo = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => LETRAS[n % LETRAS.length]).join("");

const linhaDoItem = (item, indice) => html`
  <li>
    <img class="vitrine" src="${fotoDoProduto(buscarProduto(item.produtoId), item)}" alt="" width="112" height="91" />
    <span class="item-texto"><strong>${item.quantidade}x ${buscarProduto(item.produtoId).nome}</strong>
      <span>${item.medida}, ${item.cor}</span></span>
    <span class="item-lado"><b>${emReais(calcularItem(item).total)}</b>
      <button type="button" data-tirar="${indice}">Tirar</button></span>
  </li>`;

const campo = ({ nome, rotulo, valor, extra }) => html`
  <label class="campo">${rotulo}
    <input name="${nome}" value="${valor}" maxlength="80" ${extra} />
    <span class="erro" role="alert"></span>
  </label>`;

function validar({ nome, whatsapp }) {
  return {
    nome: nome.length < 2 && "Escreva seu nome ou o nome da loja.",
    whatsapp: !telefoneValido(whatsapp) && "Escreva o DDD e o número. Exemplo: 11 98888-7777.",
  };
}

async function guardarNoBanco({ codigo, cliente, itens }) {
  if (!bancoConfigurado()) return;
  try {
    await registrarPedido({
      codigo,
      nome: cliente.nome,
      whatsapp: digitosDoTelefone(cliente.whatsapp),
      cidade: cliente.cidade,
      itens: itens.map((item) => ({
        nome: buscarProduto(item.produtoId).nome,
        medida: item.medida,
        cor: item.cor,
        quantidade: item.quantidade,
        total: calcularItem(item).total,
      })),
      total: calcularTotal(itens),
    });
  } catch (erro) {
    // A mensagem do WhatsApp leva o pedido completo, então a venda não para aqui.
    console.warn("Pedido não foi salvo no painel:", erro);
  }
}

function telaVazia({ tela, acao }) {
  tela.innerHTML = html`<p class="vazio">Seu pedido está vazio.</p>`;
  acao.innerHTML = html`<a class="botao principal" href="#/">Escolher produtos</a>`;
}

export function telaPedido({ tela, acao }) {
  const cabecalho = { titulo: "Meu pedido" };
  if (!listarItens().length) {
    telaVazia({ tela, acao });
    return cabecalho;
  }

  const cliente = lerCliente();
  tela.innerHTML = html`
    <ul class="itens"></ul>
    <p class="total"><span>Total estimado</span><b></b></p>
    <a class="ajuda" href="#/">Colocar mais produtos</a>
    <form class="dados" id="dados" novalidate>
      ${campo({ nome: "nome", rotulo: "Seu nome ou loja", valor: cliente.nome, extra: html`autocomplete="name"` })}
      ${campo({ nome: "whatsapp", rotulo: "Seu WhatsApp", valor: cliente.whatsapp, extra: html`type="tel" autocomplete="tel-national"` })}
      ${campo({ nome: "cidade", rotulo: "Cidade ou bairro (se quiser)", valor: cliente.cidade, extra: html`autocomplete="address-level2"` })}
      <p class="aviso">A loja confirma o valor e a entrega no WhatsApp. Seus dados servem só para este pedido.</p>
    </form>`;
  acao.innerHTML = html`<button class="botao principal whatsapp" form="dados">Pedir pelo WhatsApp</button>`;

  const lista = tela.querySelector(".itens");
  const formulario = tela.querySelector("form");
  const { nome, whatsapp, cidade } = formulario.elements;

  function atualizarItens() {
    const itens = listarItens();
    if (!itens.length) {
      telaVazia({ tela, acao });
      return;
    }
    lista.innerHTML = html`${itens.map(linhaDoItem)}`;
    tela.querySelector(".total b").textContent = emReais(calcularTotal(itens));
  }

  lista.addEventListener("click", ({ target }) => {
    if (!target.dataset.tirar) return;
    removerItem(Number(target.dataset.tirar));
    atualizarItens();
  });
  whatsapp.addEventListener("change", () => {
    whatsapp.value = formatarTelefone(whatsapp.value);
  });
  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const dados = {
      nome: nome.value.trim(),
      whatsapp: whatsapp.value.trim(),
      cidade: cidade.value.trim(),
    };
    const erros = validar(dados);
    for (const [chave, erro] of Object.entries(erros)) {
      const entrada = formulario.elements[chave];
      entrada.toggleAttribute("aria-invalid", Boolean(erro));
      entrada.nextElementSibling.textContent = erro || "";
    }
    const comErro = Object.keys(erros).find((chave) => erros[chave]);
    if (comErro) {
      formulario.elements[comErro].focus();
      return;
    }

    const botao = acao.querySelector("button");
    botao.disabled = true;
    botao.textContent = "Abrindo o WhatsApp…";
    dados.whatsapp = formatarTelefone(dados.whatsapp);
    salvarCliente(dados);
    const pedido = { codigo: novoCodigo(), cliente: dados, itens: listarItens() };
    const link = linkDoWhatsapp(mensagemDoPedido(pedido));
    await guardarNoBanco(pedido);
    concluirPedido();
    history.replaceState({ link }, "", "#/enviado");
    dispatchEvent(new HashChangeEvent("hashchange"));
    location.href = link;
  });

  atualizarItens();
  return cabecalho;
}
