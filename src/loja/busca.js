import { html } from "../comum/html.js";
import { ICONES } from "../comum/icones.js";
import { semMovimento } from "./movimento.js";

const TOQUE_DUPLO_MS = 300;
const NO_CELULAR = "(max-width: 859px)";

/** Fechada, a busca é só a lupa. Aberta, ocupa a linha do título (celular) ou o fim da linha dos filtros. */
export const linhaDaBusca = (titulo) => html`
  <div class="procura">
    <h2>${titulo}</h2>
    <div class="busca">
      <i class="busca-anel"></i><i class="busca-borda"></i><i class="busca-fundo"></i>
      <input class="busca-campo" type="search" placeholder="Buscar produto ou medida" aria-label="Buscar produto ou medida"
        autocomplete="off" spellcheck="false" enterkeyhint="search" />
      <div class="busca-trilho">
        <button class="busca-lupa" type="button" aria-label="Buscar produto ou medida" title="Buscar produto ou medida">${ICONES.lupa}</button>
      </div>
      <button class="busca-fechar" type="button" aria-label="Limpar e fechar a busca">${ICONES.fechar}</button>
    </div>
  </div>`;

export function ligarBusca(raiz, aoMudar) {
  const procura = raiz.querySelector(".procura");
  const campo = procura.querySelector(".busca-campo");
  const lupa = procura.querySelector(".busca-lupa");
  const botaoFechar = procura.querySelector(".busca-fechar");
  let aberta = false;
  let mudouEm = 0;

  function mostrar(abrir) {
    if (abrir !== aberta) mudouEm = Date.now();
    aberta = abrir;
    procura.classList.toggle("aberta", abrir);
    lupa.setAttribute("aria-expanded", String(abrir));
    lupa.tabIndex = abrir ? -1 : 0;
    for (const elemento of [campo, botaoFechar]) {
      elemento.tabIndex = abrir ? 0 : -1;
      elemento.setAttribute("aria-hidden", String(!abrir));
    }
  }

  function fechar() {
    const tinhaTexto = campo.value !== "";
    campo.value = "";
    mostrar(false);
    if (document.activeElement === campo) campo.blur();
    if (tinhaTexto) aoMudar();
  }

  // O segundo toque de um toque duplo cai no botão que acabou de chegar ali. Teclado (detail 0) passa.
  const toqueRepetido = ({ detail }) => detail !== 0 && Date.now() - mudouEm < TOQUE_DUPLO_MS;

  // No celular o teclado cobre metade da tela: a busca sobe para os resultados ficarem à vista.
  function subirAteABusca() {
    if (!aberta || !raiz.isConnected || !matchMedia(NO_CELULAR).matches) return;
    raiz.scrollIntoView({ block: "start", behavior: semMovimento() ? "auto" : "smooth" });
  }

  lupa.addEventListener("click", (evento) => {
    if (toqueRepetido(evento)) return;
    mostrar(true);
    campo.focus({ preventScroll: true }); // no próprio toque, senão o teclado do celular não sobe
    setTimeout(subirAteABusca, TOQUE_DUPLO_MS + 20);
  });
  botaoFechar.addEventListener("click", (evento) => {
    if (toqueRepetido(evento)) return;
    fechar();
    if (evento.detail === 0) lupa.focus({ preventScroll: true });
  });
  // Tocar na lupa ou no X não tira o foco do campo antes do clique.
  for (const botao of [lupa, botaoFechar]) {
    botao.addEventListener("mousedown", (evento) => evento.preventDefault());
  }
  campo.addEventListener("input", aoMudar);
  campo.addEventListener("focus", () => mostrar(true));
  procura.addEventListener("focusout", ({ target, relatedTarget }) => {
    const soTrocouDeJanela = document.activeElement === target;
    if (procura.contains(relatedTarget) || soTrocouDeJanela) return;
    if (aberta && !campo.value.trim()) fechar();
  });
  procura.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && aberta) {
      evento.preventDefault();
      fechar();
      lupa.focus({ preventScroll: true });
    } else if (evento.key === "Enter" && evento.target === campo && matchMedia("(pointer: coarse)").matches) {
      campo.blur(); // recolhe o teclado e deixa ver os produtos
    }
  });

  mostrar(false);
  return { texto: () => campo.value.trim(), fechar };
}
