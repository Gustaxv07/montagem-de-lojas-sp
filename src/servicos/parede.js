const ESPACO_ENTRE_GANCHOS_CM = 12;
const ESPACO_ENTRE_LINHAS_CM = 20;

export function ganchosParaParede(larguraCm, alturaCm) {
  const colunas = Math.floor(larguraCm / ESPACO_ENTRE_GANCHOS_CM);
  const linhas = Math.floor(alturaCm / ESPACO_ENTRE_LINHAS_CM);
  return Math.max(0, colunas * linhas);
}
