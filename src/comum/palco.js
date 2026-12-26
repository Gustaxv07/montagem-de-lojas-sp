import { desenhar, extrairCentimetros } from "./desenho.js";

const DURACAO_MS = 280;
const semMovimento = matchMedia("(prefers-reduced-motion: reduce)");

// Mostra o produto grande e, quando só o comprimento muda, faz a haste crescer até a nova medida.
export function criarPalco(elemento, tipo) {
  let atual = null;
  let quadro = 0;

  const pintar = (medida, cor) => {
    elemento.innerHTML = desenhar(tipo, { medida, cor, cota: true });
  };

  return function mostrar(medida, cor) {
    cancelAnimationFrame(quadro);
    const anima = atual && /^\d+ cm$/.test(medida) && !semMovimento.matches;
    const de = anima ? atual : extrairCentimetros(medida);
    const ate = extrairCentimetros(medida);
    atual = ate;
    if (de === ate) {
      pintar(medida, cor);
      return;
    }
    const inicio = performance.now();
    const passo = (agora) => {
      const t = Math.min(1, Math.max(0, (agora - inicio) / DURACAO_MS));
      pintar(`${Math.round(de + (ate - de) * (1 - (1 - t) ** 3))} cm`, cor);
      if (t < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
  };
}
