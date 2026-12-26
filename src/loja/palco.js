/**
 * Troca a foto de `elemento` pela cena 3D quando ela carrega.
 * Sem internet boa ou sem suporte a 3D, a foto continua lá e o site funciona igual.
 */
export async function ligarPalco(elemento, opcoes, usar) {
  try {
    const [{ abrirEstudio }, modelos, parede] = await Promise.all([
      import("../tresd/estudio.js"),
      import("../tresd/modelos.js"),
      import("../tresd/parede.js"),
    ]);
    if (!elemento.isConnected) return;
    usar(abrirEstudio(elemento, opcoes), { ...modelos, ...parede });
    elemento.classList.add("vivo");
  } catch (erro) {
    console.warn("Sem 3D neste aparelho, mostrando a foto:", erro);
  }
}
