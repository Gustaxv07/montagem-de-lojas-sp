import { html } from "../comum/html.js";
import { CONFIG } from "../config.js";
import { bancoConfigurado } from "../servicos/banco.js";
import { entrar, estaLogado, sair } from "./dados.js";
import { abaPedidos } from "./pedidos.js";
import { abaPrecos } from "./precos.js";

const ABAS = { pedidos: abaPedidos, precos: abaPrecos };
const tela = document.querySelector("#tela");
let encerrarAba = () => {};

function mostrarLogin(aviso = "") {
  encerrarAba();
  tela.innerHTML = html`
    <form class="login">
      <h1>Painel ${CONFIG.nomeLoja}</h1>
      <label class="campo">E-mail<input name="email" type="email" autocomplete="username" required /></label>
      <label class="campo">Senha<input name="senha" type="password" autocomplete="current-password" required /></label>
      <p class="erro" role="alert">${aviso}</p>
      <button class="botao principal">Entrar</button>
    </form>`;
  const formulario = tela.querySelector("form");
  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const botao = formulario.querySelector("button");
    botao.disabled = true;
    try {
      await entrar(formulario.elements.email.value.trim(), formulario.elements.senha.value);
      mostrarPainel("pedidos");
    } catch (erro) {
      botao.disabled = false;
      formulario.querySelector(".erro").textContent =
        erro.status === 400 ? "E-mail ou senha não conferem." : "Sem conexão. Tente de novo.";
    }
  });
}

function mostrarPainel(aba) {
  encerrarAba();
  tela.innerHTML = html`
    <nav class="abas">
      <button type="button" data-aba="pedidos" aria-pressed="${aba === "pedidos"}">Pedidos</button>
      <button type="button" data-aba="precos" aria-pressed="${aba === "precos"}">Preços</button>
      <button type="button" data-sair>Sair</button>
    </nav>
    <p class="aviso-painel" role="status"></p>
    <section></section>`;
  const aviso = tela.querySelector(".aviso-painel");

  tela.querySelector(".abas").addEventListener("click", ({ target }) => {
    if (target.dataset.aba) mostrarPainel(target.dataset.aba);
    if ("sair" in target.dataset) {
      sair();
      mostrarLogin();
    }
  });

  encerrarAba = ABAS[aba]({
    area: tela.querySelector("section"),
    avisar: (texto) => {
      aviso.textContent = texto;
    },
    falhou: (erro) => {
      if (!estaLogado()) mostrarLogin("Entre de novo para continuar.");
      else aviso.textContent = "Não consegui falar com o banco. Verifique a internet.";
      console.warn(erro);
    },
  });
}

if (!bancoConfigurado()) {
  tela.innerHTML = html`<p class="vazio">Falta ligar o banco de dados. Siga o arquivo COMO-PUBLICAR.md.</p>`;
} else if (estaLogado()) {
  mostrarPainel("pedidos");
} else {
  mostrarLogin();
}
