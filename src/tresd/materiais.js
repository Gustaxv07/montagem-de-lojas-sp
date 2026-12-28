import * as THREE from "../../vendor/three/three.module.min.js";

const plastico = (color, extra) => ({ color, roughness: 0.32, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25, ...extra });

const ACABAMENTOS = {
  branco: plastico("#f3f3f0"),
  preto: plastico("#17181a"),
  vermelho: plastico("#c81e1e"),
  transparente: plastico("#dfeaf0", { transparent: true, opacity: 0.42, roughness: 0.08 }),
  zincado: { color: "#b9bfc4", metalness: 1, roughness: 0.4 },
  cromado: { color: "#ffffff", metalness: 1, roughness: 0.07 },
  painel: { color: "#2b2e31", metalness: 0, roughness: 0.62 },
  aluminio: { color: "#a9adb0", metalness: 1, roughness: 0.35 },
  papel: { color: "#ffffff", metalness: 0, roughness: 0.8 },
};

const prontos = new Map();

// "Branco com pinos pretos" usa o material da primeira palavra.
export function material(nome) {
  const chave = nome.toLowerCase().split(" ")[0];
  if (!prontos.has(chave)) prontos.set(chave, new THREE.MeshPhysicalMaterial(ACABAMENTOS[chave]));
  return prontos.get(chave);
}

const pintados = new Map();

export function papelColorido(cor) {
  if (!pintados.has(cor)) {
    pintados.set(cor, new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.55, clearcoat: 0.3 }));
  }
  return pintados.get(cor);
}
