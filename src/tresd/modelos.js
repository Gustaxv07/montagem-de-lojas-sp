import * as THREE from "../../vendor/three/three.module.min.js";
import { material } from "./materiais.js";
import { arame, caixa, cartaoDePreco, chapa, cilindro, esfera } from "./pecas.js";

const ARAME_COMUM = 0.24;
const ARAME_GROSSO = 0.36;
const TOPO_DA_CHAPA = 2;

const grupo = (...pecas) => new THREE.Group().add(...pecas);

const numero = (texto, padrao) => Number(/(\d+)\s*cm/.exec(texto)?.[1] ?? padrao);

const cotaDeFundo = (comprimento, y = -4.6) => ({ de: [0, y, 0], ate: [0, y, comprimento] });

// Aba que entra na canaleta do painel.
const encaixeDePainel = (mat, largura) => [
  caixa(mat, [largura, 0.28, 1], [0, TOPO_DA_CHAPA + 0.05, -0.25], 0.1),
  caixa(mat, [largura, 0.9, 0.26], [0, TOPO_DA_CHAPA + 0.35, -0.7], 0.1),
];

function ganchoPainel(mat, medida, leve) {
  const cm = numero(medida, 15);
  const modelo = grupo(
    chapa(mat, { largura: 2.6, topo: TOPO_DA_CHAPA + 0.18, base: -3 }),
    ...encaixeDePainel(mat, 2.6),
    arame(mat, { comprimento: cm, raio: ARAME_COMUM, leve }),
  );
  return { modelo, cota: cotaDeFundo(cm) };
}

function ganchoReforcado(mat, medida, leve) {
  const cm = numero(medida, 15);
  const reforco = new THREE.Shape().moveTo(0, 0).lineTo(2.2, 0).lineTo(0, -2.4);
  const geometria = new THREE.ExtrudeGeometry(reforco, { depth: 0.3, bevelEnabled: false });
  const mao = new THREE.Mesh(geometria, mat);
  mao.rotation.y = -Math.PI / 2;
  mao.position.set(0.15, -0.2, 0.25);
  mao.castShadow = true;
  const modelo = grupo(
    chapa(mat, { largura: 3.2, topo: TOPO_DA_CHAPA + 0.18, base: -4, espessura: 0.36 }),
    ...encaixeDePainel(mat, 3.2),
    arame(mat, { comprimento: cm, raio: ARAME_GROSSO, ponta: 1.8, leve }),
    mao,
  );
  return { modelo, cota: cotaDeFundo(cm, -5.4) };
}

function ganchoDuplo(mat, medida, leve) {
  const cm = numero(medida, 15);
  const alto = 1.9;
  const modelo = grupo(
    chapa(mat, { largura: 2.6, topo: 4.4, base: -3 }),
    caixa(mat, [2.6, 0.28, 1], [0, 4.27, -0.25], 0.1),
    caixa(mat, [2.6, 0.9, 0.26], [0, 4.57, -0.7], 0.1),
    arame(mat, { comprimento: cm, raio: ARAME_COMUM, leve }),
    arame(mat, { comprimento: cm + 0.6, raio: 0.19, y: alto, ponta: 0, leve }),
    caixa(material("transparente"), [5.8, 4, 0.22], [0, alto + 0.2, cm + 0.8], 0.1),
    cartaoDePreco([0, alto + 0.2, cm + 0.94]),
  );
  return { modelo, cota: cotaDeFundo(cm) };
}

function ganchoRegua(mat, medida, leve) {
  const cm = numero(medida, 15);
  const modelo = grupo(
    caixa(material("zincado"), [15, 2, 0.9], [0, 1.2, -0.75], 0.12),
    chapa(mat, { largura: 2.6, topo: 2.7, base: -3 }),
    caixa(mat, [2.6, 0.28, 1.75], [0, 2.56, -0.6], 0.1),
    caixa(mat, [2.6, 2.2, 0.26], [0, 1.6, -1.4], 0.1),
    arame(mat, { comprimento: cm, raio: ARAME_COMUM, leve }),
  );
  return { modelo, cota: cotaDeFundo(cm) };
}

// Braço de tubo que pode descer inclinado; `enfeitar` coloca pinos ou esferas em cima dele.
function braco(mat, { cm, queda, secao, enfeitar }) {
  const peca = grupo(caixa(mat, [secao, secao * 1.35, cm], [0, 0, cm / 2], 0.18), ...enfeitar(secao * 0.68));
  peca.rotation.x = queda;
  return grupo(
    chapa(mat, { largura: 3, topo: TOPO_DA_CHAPA + 0.6, base: -4.4, espessura: 0.4 }),
    ...encaixeDePainel(mat, 3).map((aba) => aba.translateY(0.42)),
    peca,
  );
}

const emFila = (quantos, cm, criar) =>
  Array.from({ length: quantos }, (_, i) => criar(((i + 0.8) / (quantos + 0.3)) * cm));

function ganchoRt(mat, medida) {
  const cm = numero(medida, 30);
  const inclinado = medida.startsWith("Inclinado");
  const modelo = braco(mat, {
    cm,
    queda: inclinado ? 0.42 : 0,
    secao: 1.5,
    enfeitar: (y) =>
      inclinado
        ? emFila(cm >= 40 ? 8 : 6, cm, (z) => cilindro(mat, 0.26, 1.7, [0, y + 0.7, z]))
        : [cilindro(mat, 0.3, 1.9, [0, y + 0.75, cm - 0.7]), esfera(mat, 0.42, [0, y + 1.7, cm - 0.7])],
  });
  const queda = inclinado ? Math.sin(0.42) * cm : 0;
  return { modelo, cota: cotaDeFundo(Math.cos(inclinado ? 0.42 : 0) * cm, -5.6 - queda), texto: `${cm} cm` };
}

function ganchoCascata(mat, medida) {
  const cm = numero(medida, 35);
  const esferas = Number(/^(\d+) esferas/.exec(medida)?.[1] ?? 8);
  const queda = 0.5;
  const modelo = braco(mat, {
    cm,
    queda,
    secao: 1.3,
    enfeitar: (y) => emFila(esferas, cm, (z) => esfera(mat, 0.72, [0, y + 0.45, z])),
  });
  return { modelo, cota: cotaDeFundo(Math.cos(queda) * cm, -5.6 - Math.sin(queda) * cm), texto: `${cm} cm` };
}

function barraComPinos(mat) {
  const preto = material("preto");
  const pinos = Array.from({ length: 12 }, (_, i) => {
    const x = -17.6 + i * 3.2;
    return grupo(cilindro(preto, 0.34, 4, [x, 2.6, 0]), esfera(preto, 0.34, [x, 4.6, 0]));
  });
  const modelo = grupo(
    caixa(mat, [39, 2, 2], [0, 0, 0], 0.3),
    caixa(preto, [38, 0.4, 1.1], [0, 1.1, 0], 0.15),
    caixa(preto, [1.4, 2.3, 2.3], [20, 0, 0], 0.5),
    caixa(preto, [0.8, 2.2, 2.2], [-19.7, 0, 0], 0.3),
    ...pinos,
  );
  return { modelo, cota: { de: [-20, -2.6, 1], ate: [20, -2.6, 1] }, angulo: -0.45 };
}

function trava(mat, medida) {
  if (medida.startsWith("Chave")) {
    const preto = material("preto");
    const metal = material("cromado");
    const base = cilindro(preto, 2.6, 2.2, [0, 0, 0]);
    return {
      modelo: grupo(base, cilindro(metal, 2.62, 0.3, [0, 0.5, 0]), cilindro(metal, 1.5, 0.4, [0, 1.2, 0])),
      elevacao: 0.6,
    };
  }
  const raio = medida.includes("reforçado") ? ARAME_GROSSO : ARAME_COMUM;
  const corpo = grupo(
    caixa(mat, [2.4, 3.4, 2.3], [0, 0, 0], 0.55),
    caixa(material("cromado"), [1.1, 1.1, 0.2], [0, 0.6, 1.12], 0.1),
  );
  corpo.position.z = 8.5;
  return { modelo: grupo(arame(material("zincado"), { comprimento: 13, raio, z: 0 }), corpo) };
}

function ponteira(mat, medida) {
  if (medida === "Porta-etiqueta") {
    return {
      modelo: grupo(caixa(material("transparente"), [6.4, 4.4, 0.35], [0, 0, 0], 0.15), cartaoDePreco([0, 0, 0.2])),
      angulo: -0.5,
    };
  }
  const raio = medida.includes("reforçada") ? ARAME_GROSSO : ARAME_COMUM;
  const comprimento = 9;
  const capa = grupo(cilindro(mat, raio + 0.22, 2.1, [0, 0, 0]), esfera(mat, raio + 0.22, [0, 1.05, 0]));
  capa.position.set(0, 1.35, comprimento - 0.32);
  capa.rotation.x = 0.55;
  return { modelo: grupo(arame(material("zincado"), { comprimento, raio, z: 0 }), capa) };
}

const MODELOS = {
  "gancho-painel": ganchoPainel,
  "gancho-duplo": ganchoDuplo,
  "gancho-reforcado": ganchoReforcado,
  "gancho-regua": ganchoRegua,
  rt: ganchoRt,
  cascata: ganchoCascata,
  barra: barraComPinos,
  trava,
  ponteira,
};

/** `leve` simplifica o arame, para cenas com centenas de ganchos.
 * Devolve { modelo, cota?, texto?, angulo?, elevacao? } na medida e no acabamento pedidos. */
export function criarModelo(tipo, { medida, cor, leve = false }) {
  return { texto: medida, ...MODELOS[tipo](material(cor), medida, leve) };
}
