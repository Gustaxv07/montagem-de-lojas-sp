import * as THREE from "../../vendor/three/three.module.min.js";
import { material, papelColorido } from "./materiais.js";
import { criarModelo } from "./modelos.js";
import { caixa, malha } from "./pecas.js";

const CANALETA_CM = 10;
const ALTURA_DO_ENCAIXE = 2.25;

/** Painel canaletado com a frente em z = 0 e uma canaleta a cada 10 cm, a partir de y = 0. */
export function criarPainel({ largura, acima, abaixo }) {
  const painel = new THREE.Group();
  const primeira = -Math.floor(abaixo / CANALETA_CM);
  const ultima = Math.floor(acima / CANALETA_CM);
  for (let i = primeira; i <= ultima; i += 1) {
    painel.add(
      caixa(material("painel"), [largura, CANALETA_CM - 1.2, 1.6], [0, (i + 0.5) * CANALETA_CM, -0.81], 0.18),
      caixa(material("aluminio"), [largura, 1.6, 0.2], [0, i * CANALETA_CM, -1.5], 0.05),
    );
  }
  return painel;
}

/** Desenha o mesmo modelo em várias posições gastando o mesmo que um só. */
function repetir(modelo, posicoes) {
  const copias = new THREE.Group();
  modelo.updateMatrixWorld(true);
  modelo.traverse((peca) => {
    if (!peca.isMesh) return;
    const instancias = new THREE.InstancedMesh(peca.geometry, peca.material, posicoes.length);
    posicoes.forEach((posicao, i) => {
      const lugar = new THREE.Matrix4().setPosition(...posicao).multiply(peca.matrixWorld);
      instancias.setMatrixAt(i, lugar);
    });
    instancias.castShadow = true;
    instancias.receiveShadow = peca.receiveShadow;
    copias.add(instancias);
  });
  return copias;
}

/** Parede da calculadora: painel do tamanho pedido com os ganchos no lugar. */
export function criarParede({ tipo, medida, cor, colunas, linhas }) {
  const largura = colunas * 12;
  const altura = linhas * 20;
  const grupo = new THREE.Group();
  const posicoes = Array.from({ length: colunas * linhas }, (_, i) => [
    ((i % colunas) + 0.5) * 12 - largura / 2,
    altura / 2 - (Math.floor(i / colunas) + 0.5) * 20 - ALTURA_DO_ENCAIXE,
    0,
  ]);
  const painel = criarPainel({ largura, acima: altura - 1, abaixo: 0 });
  painel.position.y = -altura / 2;
  grupo.add(painel, repetir(criarModelo(tipo, { medida, cor, leve: true }).modelo, posicoes));
  return { modelo: grupo, angulo: -0.5, elevacao: 0.16 };
}

const PRODUTOS_DA_LOJA = {
  cabo: { cor: "#1d4f57", letra: "#ffffff", nome: "Cabo USB", detalhe: "2 metros" },
  capinha: { cor: "#e9e6df", letra: "#1b1e20", nome: "Capinha", detalhe: "Antiqueda" },
  fone: { cor: "#d8a03a", letra: "#1b1e20", nome: "Fone", detalhe: "Com fio" },
};

function rotulo({ cor, letra, nome, detalhe }) {
  const tela = document.createElement("canvas");
  tela.width = 336;
  tela.height = 420;
  const pincel = tela.getContext("2d");
  pincel.fillStyle = cor;
  pincel.fillRect(0, 0, 336, 420);
  pincel.fillStyle = letra;
  pincel.font = "700 62px sans-serif";
  pincel.fillText(nome, 28, 96, 280);
  pincel.font = "400 32px sans-serif";
  pincel.fillText(detalhe, 28, 144);
  pincel.globalAlpha = 0.16;
  pincel.beginPath();
  pincel.arc(210, 330, 120, 0, Math.PI * 2);
  pincel.fill();
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 8;
  return new THREE.MeshPhysicalMaterial({ map: textura, roughness: 0.5, clearcoat: 0.3 });
}

// Embalagens penduradas, da mais próxima do cliente para trás. Só a primeira mostra o rótulo.
function embalagens(produto, comprimento, quantas) {
  return Array.from({ length: quantas }, (_, i) => {
    const pacote = new THREE.Group();
    pacote.add(
      caixa(papelColorido(produto.cor), [8.4, 10.5, 1], [0, -6.6, 0], 0.35),
      caixa(material("papel"), [8.4, 2.4, 0.16], [0, -0.7, 0], 0.08),
    );
    if (i === 0) pacote.add(malha(new THREE.PlaneGeometry(7.8, 9.8), rotulo(produto), [0, -6.6, 0.51]));
    pacote.position.z = comprimento - 3.4 - i * 1.7;
    return pacote;
  });
}

// Cada linha se repete para os lados; `null` é um gancho vazio, que deixa o metal aparecer.
const LINHAS_DA_VITRINE = [
  { linha: 1, ganchos: [["Cromado", 20, null], ["Branco", 20, "cabo"], ["Branco", 15, "capinha"]] },
  { linha: -1, ganchos: [["Branco", 20, "fone"], ["Branco", 30, null], ["Cromado", 25, null], ["Branco", 20, "capinha"]] },
  { linha: 3, ganchos: [["Branco", 15, null], ["Cromado", 15, null]] },
];
const COLUNAS_PARA_CADA_LADO = 6;

/** Cena de abertura: um pedaço de loja montada. */
export function criarVitrine() {
  const grupo = new THREE.Group();
  grupo.add(criarPainel({ largura: 420, acima: 120, abaixo: 120 }));
  for (const { linha, ganchos } of LINHAS_DA_VITRINE) {
    for (let coluna = -COLUNAS_PARA_CADA_LADO; coluna <= COLUNAS_PARA_CADA_LADO; coluna += 1) {
      const [cor, cm, produto] = ganchos[(coluna + ganchos.length * 9) % ganchos.length];
      const { modelo } = criarModelo("gancho-painel", { medida: `${cm} cm`, cor });
      if (produto) modelo.add(...embalagens(PRODUTOS_DA_LOJA[produto], cm, 4));
      modelo.position.set(coluna * 14, linha * CANALETA_CM - ALTURA_DO_ENCAIXE, 0);
      grupo.add(modelo);
    }
  }
  const enquadrar = new THREE.Box3(new THREE.Vector3(-17, -23, 0), new THREE.Vector3(17, 25, 14));
  return { modelo: grupo, enquadrar, angulo: -0.62, elevacao: 0.14 };
}
