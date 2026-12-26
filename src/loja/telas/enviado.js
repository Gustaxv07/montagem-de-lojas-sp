import { html } from "../../comum/html.js";

export function telaEnviado({ tela, acao }) {
  const link = history.state?.link;
  if (!link) return null;
  tela.innerHTML = html`
    <div class="enviado">
      <h2>Falta só um toque</h2>
      <p>Seu pedido já está escrito no WhatsApp. Toque em enviar por lá para a loja receber.</p>
      <a class="botao" href="#/">Voltar ao início</a>
    </div>`;
  acao.innerHTML = html`<a class="botao principal whatsapp" href="${link}">Abrir o WhatsApp de novo</a>`;
  return { titulo: "Pedido pronto", voltar: "#/" };
}
