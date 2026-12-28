import { html } from "../../comum/html.js";
import { CONFIG } from "../../config.js";
import { esquecerCliente } from "../../servicos/pedido.js";
import { linkDoWhatsapp } from "../../servicos/whatsapp.js";
import { dadosDoVendedor } from "../partes.js";

const PEDIDO_DE_DADOS = "Olá! Quero falar sobre os meus dados pessoais.";

export function telaPrivacidade({ tela }) {
  tela.innerHTML = html`
    <article class="texto-corrido">
      <p>Para fazer um pedido, você informa nome, WhatsApp e, se quiser, a cidade. Toque em um assunto para saber mais.</p>
      <details name="privacidade"><summary><h2>Quem cuida dos seus dados</h2></summary>
        ${dadosDoVendedor()}
      </details>
      <details name="privacidade"><summary><h2>Para que servem</h2></summary>
        <p>Não pedimos CPF, endereço nem dados de pagamento no site. O que você informa serve para responder o seu pedido, combinar o pagamento e a entrega e resolver qualquer problema depois da compra. A lei permite esse uso porque foi você quem pediu o orçamento (art. 7º, V, da LGPD). Não vendemos seus dados nem mandamos propaganda com eles.</p>
      </details>
      <details name="privacidade"><summary><h2>Quem mais recebe</h2></summary>
        <ul>
          <li><strong>Supabase:</strong> guarda os pedidos.</li>
          <li><strong>Vercel:</strong> mantém o site no ar e recebe dados técnicos do acesso, como o endereço de internet do aparelho.</li>
          <li><strong>WhatsApp:</strong> leva a mensagem do pedido, com as regras de privacidade dele.</li>
        </ul>
      </details>
      <details name="privacidade"><summary><h2>Dados fora do Brasil</h2></summary>
        <p>Os pedidos ficam guardados nos Estados Unidos, em servidores da Supabase, pelo tempo informado em “Por quanto tempo” e só para atender o seu pedido. A lei permite esse envio quando ele é necessário para atender o que você pediu (art. 33, IX, da LGPD).</p>
      </details>
      <details name="privacidade"><summary><h2>Por quanto tempo</h2></summary>
        <p>Pedido que não virou compra: até 1 ano. Pedido que virou compra: até 5 anos, o prazo que o Código de Defesa do Consumidor dá para reclamar de danos causados por um produto (art. 27).</p>
      </details>
      <details name="privacidade"><summary><h2>Como protegemos</h2></summary>
        <p>A conexão é protegida e só a loja, com senha, consegue ler os pedidos. O site não usa cookies de propaganda nem de rastreamento.</p>
      </details>
      <details name="privacidade"><summary><h2>Neste aparelho</h2></summary>
        <p>O site guarda aqui os itens escolhidos, o último pedido e o contato que você digitou, para não precisar escrever de novo.</p>
        <button class="botao" type="button" data-esquecer>Apagar o que está neste aparelho</button>
        <p class="aviso" role="status"></p>
      </details>
      <details name="privacidade"><summary><h2>Seus direitos</h2></summary>
        <p>Você pode perguntar quais dados temos, pedir uma cópia, corrigir, apagar, saber com quem foram compartilhados ou se opor ao uso. É de graça: <a href="${linkDoWhatsapp(PEDIDO_DE_DADOS)}">fale com a ${CONFIG.nomeLoja} no WhatsApp</a>. Se não resolver, você pode reclamar na <a href="https://www.gov.br/anpd/pt-br" rel="noopener">ANPD</a>, o órgão do governo que cuida disso.</p>
      </details>
      <p class="aviso">Atualizado em 27 de dezembro de 2026.</p>
    </article>`;
  tela.querySelector("[data-esquecer]").addEventListener("click", ({ target }) => {
    esquecerCliente();
    target.disabled = true;
    target.nextElementSibling.textContent = "Pronto. Os itens e o contato foram apagados deste aparelho.";
  });
  return { titulo: "Privacidade" };
}
