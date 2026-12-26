const ESPACO_ENTRE_GANCHOS_CM = 12;
const ESPACO_ENTRE_LINHAS_CM = 20;

export const distribuirNaParede = (larguraCm, alturaCm) => ({
  colunas: Math.max(0, Math.floor(larguraCm / ESPACO_ENTRE_GANCHOS_CM)),
  linhas: Math.max(0, Math.floor(alturaCm / ESPACO_ENTRE_LINHAS_CM)),
});

export function ganchosParaParede(larguraCm, alturaCm) {
  const { colunas, linhas } = distribuirNaParede(larguraCm, alturaCm);
  return colunas * linhas;
}
