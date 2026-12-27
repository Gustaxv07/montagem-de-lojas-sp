const ESQUELETO_MS = 240;
const SAIDA_MS = 480;

const preferencia = matchMedia("(prefers-reduced-motion: reduce)");
export const semMovimento = () => preferencia.matches;

const ESCOLHIDA = '[aria-pressed="true"], [aria-current], :checked';

/**
 * Faz a marca da opção escolhida deslizar dentro de `trilho`.
 * A marca é o ::before do trilho, recortado no lugar da opção; por isso sobrevive quando as opções são redesenhadas.
 */
export function ligarPilula(trilho) {
  let recorteAtual = "";

  function medir({ direto = false } = {}) {
    const opcao = trilho.querySelector(ESCOLHIDA)?.closest("a, button, .opcao");
    if (!opcao) {
      trilho.classList.remove("com-escolha");
      recorteAtual = "";
      return;
    }
    if (!opcao.offsetWidth) return; // tela escondida: o ResizeObserver chama de novo quando ela aparecer
    const fora = trilho.getBoundingClientRect();
    const dentro = opcao.getBoundingClientRect();
    const lados = [dentro.top - fora.top, fora.right - dentro.right, fora.bottom - dentro.bottom, dentro.left - fora.left];
    const recorte = `inset(${lados.map((lado) => `${lado.toFixed(2)}px`).join(" ")} round var(--raio-pilula))`;
    if (recorte !== recorteAtual) {
      // A primeira escolha já nasce no lugar, sem atravessar a tela.
      const semDeslizar = direto || !recorteAtual;
      trilho.classList.toggle("sem-deslizar", semDeslizar);
      trilho.style.setProperty("--recorte", recorte);
      if (semDeslizar) {
        void trilho.offsetWidth;
        trilho.classList.remove("sem-deslizar");
      }
      recorteAtual = recorte;
    }
    trilho.classList.add("com-escolha");
  }

  trilho.classList.add("desliza");
  medir();
  trilho.addEventListener("input", () => medir());
  new ResizeObserver(() => medir({ direto: true })).observe(trilho);
  new MutationObserver(() => medir()).observe(trilho, {
    subtree: true,
    childList: true,
    attributeFilter: ["aria-pressed", "aria-current"],
  });
}

const relogios = new WeakMap();

export function tirarEsqueleto(alvo) {
  clearTimeout(relogios.get(alvo));
  delete alvo.dataset.esqueleto;
}

/** Mostra o conteúdo novo primeiro como barras e depois como texto e foto, sem mudar nenhuma medida. */
export function passarPeloEsqueleto(alvo) {
  tirarEsqueleto(alvo);
  if (semMovimento()) return;
  alvo.dataset.esqueleto = "sim";
  const sair = () => {
    alvo.dataset.esqueleto = "saindo";
    relogios.set(alvo, setTimeout(() => tirarEsqueleto(alvo), SAIDA_MS));
  };
  relogios.set(alvo, setTimeout(sair, ESQUELETO_MS));
}

export function surgir(elemento) {
  if (!semMovimento()) elemento.animate([{ opacity: 0 }, { opacity: 1 }], 180);
}

/** Recolhe uma linha da lista e avisa quando ela já saiu da tela. */
export async function recolherLinha(linha) {
  linha.classList.add("saindo");
  if (semMovimento()) return;
  const altura = linha.offsetHeight;
  linha.style.overflow = "hidden";
  await linha.animate(
    [
      { height: `${altura}px`, opacity: 1 },
      { opacity: 0, offset: 0.5 },
      { height: "0px", paddingBlock: "0px", borderWidth: "0px", opacity: 0 },
    ],
    { duration: 320, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" },
  ).finished;
}
