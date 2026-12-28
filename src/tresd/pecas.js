import * as THREE from "../../vendor/three/three.module.min.js";
import { RoundedBoxGeometry } from "../../vendor/three/RoundedBoxGeometry.js";

// Todas as medidas em centímetros. A parede fica em z = 0 e o gancho cresce para +z.

const ponto = (x, y, z) => new THREE.Vector3(x, y, z);

export function malha(geometria, mat, [x, y, z] = [0, 0, 0]) {
  const peca = new THREE.Mesh(geometria, mat);
  peca.position.set(x, y, z);
  // Na sombra VSM, quem recebe também projeta; por isso as duas andam juntas.
  peca.castShadow = !mat.transparent;
  peca.receiveShadow = !mat.transparent;
  return peca;
}

export const caixa = (mat, [largura, altura, fundo], posicao, raio = 0.12) =>
  malha(new RoundedBoxGeometry(largura, altura, fundo, 4, Math.min(raio, largura / 2, altura / 2, fundo / 2)), mat, posicao);

export const esfera = (mat, raio, posicao) => malha(new THREE.SphereGeometry(raio, 24, 16), mat, posicao);

export function cilindro(mat, raio, altura, posicao) {
  return malha(new THREE.CylinderGeometry(raio, raio, altura, 28), mat, posicao);
}

/** Chapa de frente para o cliente, com furo na parte de cima. */
export function chapa(mat, { largura, topo, base, espessura = 0.28, z = 0 }) {
  const r = 0.35;
  const meia = largura / 2;
  const forma = new THREE.Shape()
    .moveTo(-meia, topo)
    .lineTo(meia, topo)
    .lineTo(meia, base + r)
    .quadraticCurveTo(meia, base, meia - r, base)
    .lineTo(-meia + r, base)
    .quadraticCurveTo(-meia, base, -meia, base + r);
  forma.holes.push(new THREE.Path().absarc(0, topo - 1, 0.32, 0, Math.PI * 2, true));
  const geometria = new THREE.ExtrudeGeometry(forma, {
    depth: espessura,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 2,
    curveSegments: 20,
  });
  return malha(geometria, mat, [0, 0, z]);
}

/** Arame reto com a ponta levantada; `z` é onde ele sai da chapa. */
export function arame(mat, { comprimento, raio, y = 0, z = 0.2, ponta = 1.5, leve = false }) {
  const [passos, lados] = leve ? [16, 7] : [90, 20];
  const grupo = new THREE.Group();
  const curva = ponta ? Math.min(1.1, comprimento / 4) : 0;
  const caminho = new THREE.CurvePath();
  const dobra = ponto(0, y, comprimento - ponta * 0.75);
  if (ponta) {
    const antes = ponto(0, y, dobra.z - curva);
    const depois = ponto(0, y + curva * 0.8, dobra.z + curva * 0.6);
    const fim = ponto(0, y + ponta + 0.3, comprimento);
    caminho.add(new THREE.LineCurve3(ponto(0, y, z), antes));
    caminho.add(new THREE.QuadraticBezierCurve3(antes, dobra, depois));
    caminho.add(new THREE.LineCurve3(depois, fim));
    grupo.add(esfera(mat, raio, fim.toArray()));
  } else {
    caminho.add(new THREE.LineCurve3(ponto(0, y, z), ponto(0, y, comprimento)));
    grupo.add(esfera(mat, raio, [0, y, comprimento]));
  }
  grupo.add(malha(new THREE.TubeGeometry(caminho, passos, raio, lados), mat));
  // A sombra suave deixaria manchas num cilindro tão fino.
  for (const peca of grupo.children) peca.receiveShadow = false;
  return grupo;
}

/** Cartela com preço, vista de frente. */
export function cartaoDePreco(posicao) {
  const tela = document.createElement("canvas");
  tela.width = 384;
  tela.height = 256;
  const pincel = tela.getContext("2d");
  pincel.fillStyle = "#fff";
  pincel.fillRect(0, 0, 384, 256);
  pincel.fillStyle = "#15171a";
  pincel.font = "600 40px sans-serif";
  pincel.fillText("R$", 34, 92);
  pincel.font = "700 128px sans-serif";
  pincel.fillText("9,90", 34, 206);
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 8;
  const cartao = malha(
    new THREE.PlaneGeometry(5.4, 3.6),
    new THREE.MeshPhysicalMaterial({ map: textura, roughness: 0.5, side: THREE.DoubleSide }),
    posicao,
  );
  // A sombra dele na parede é um quadrado escuro que rouba a atenção do gancho.
  cartao.castShadow = false;
  cartao.receiveShadow = false;
  return cartao;
}
