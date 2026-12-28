import { html } from "../../comum/html.js";
import { linkDoWhatsapp } from "../../servicos/whatsapp.js";
import { dadosDoVendedor } from "../partes.js";

const PEDIDO_DE_DESISTENCIA = "Olá! Quero desistir de uma compra. O código do meu pedido é: ";
const PEDIDO_DE_TROCA = "Olá! Recebi um produto com problema. O código do meu pedido é: ";

export function telaCompra({ tela }) {
  tela.innerHTML = html`
    <article class="texto-corrido">
      <p>Toque em um assunto para ler.</p>
      <details name="compra"><summary><h2>Quem vende</h2></summary>
        ${dadosDoVendedor()}
      </details>
      <details name="compra"><summary><h2>Preço, entrega e pagamento</h2></summary>
        <p>O preço do site é o do produto, sem a entrega. O pedido ainda não é uma compra: antes de você pagar, a loja confirma no WhatsApp o valor final, a entrega, o prazo e a forma de pagamento.</p>
      </details>
      <details name="compra"><summary><h2>Desistir da compra</h2></summary>
        <p>Comprou pelo site ou pelo WhatsApp? Você tem 7 dias, contados do recebimento, para desistir sem explicar o motivo. O valor pago volta para você, inclusive o da entrega (art. 49 do Código de Defesa do Consumidor).</p>
        <a class="botao" href="${linkDoWhatsapp(PEDIDO_DE_DESISTENCIA)}">Desistir de uma compra</a>
      </details>
      <details name="compra"><summary><h2>Produto com problema</h2></summary>
        <p>Você tem 90 dias, a partir da entrega, para reclamar de um defeito fácil de ver. Se o defeito só aparecer depois, o prazo conta do dia em que ele apareceu. A loja tem até 30 dias para resolver. Se não resolver, você escolhe: outro produto igual, o dinheiro de volta ou um desconto no preço (arts. 18 e 26).</p>
        <a class="botao" href="${linkDoWhatsapp(PEDIDO_DE_TROCA)}">Avisar sobre um problema</a>
      </details>
      <details name="compra"><summary><h2>Fotos e peso</h2></summary>
        <p>As imagens dos produtos são feitas em 3D e a cor pode variar um pouco. O peso informado vale para o gancho bem encaixado; a parede ou o painel também precisa aguentar a carga. Na dúvida, pergunte antes de pendurar algo pesado.</p>
      </details>
    </article>`;
  return { titulo: "Termos e trocas" };
}
