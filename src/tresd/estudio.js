import * as THREE from "../../vendor/three/three.module.min.js";

const ANGULO = -0.95;
const ELEVACAO = 0.32;
const GIRO_POR_PIXEL = 0.009;
const ENTRADA_MS = 1300;
const TROCA_MS = 320;
const semMovimento = matchMedia("(prefers-reduced-motion: reduce)");

let renderizador;
let ambiente;

// Estúdio de fotografia: sala escura com painéis de luz, que é o que faz o cromado brilhar.
function criarAmbiente() {
  const sala = new THREE.Scene();
  const placa = (intensidade, largura, altura, posicao) => {
    const cor = new THREE.Color().setScalar(intensidade);
    const luz = new THREE.Mesh(
      new THREE.PlaneGeometry(largura, altura),
      new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide }),
    );
    luz.position.set(...posicao);
    luz.lookAt(0, 0, 0);
    sala.add(luz);
  };
  sala.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(30, 32, 16),
      new THREE.MeshBasicMaterial({ color: "#5b5f63", side: THREE.BackSide }),
    ),
  );
  placa(11, 22, 9, [0, 16, 3]);
  placa(2.6, 9, 12, [-11, 3, 13]);
  placa(6, 6, 20, [-17, 4, 6]);
  placa(2.3, 12, 20, [15, 0, 11]);
  placa(9, 26, 2.2, [0, 8, 15]);
  placa(0.02, 1.6, 20, [11.5, 0, 9]);
  placa(0.02, 40, 6, [0, -14, 4]);
  return new THREE.PMREMGenerator(renderizador).fromScene(sala, 0.025).texture;
}

function prepararRenderizador() {
  if (renderizador) return;
  renderizador = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderizador.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderizador.toneMapping = THREE.NeutralToneMapping;
  renderizador.toneMappingExposure = 0.95;
  renderizador.shadowMap.enabled = true;
  renderizador.shadowMap.type = THREE.VSMShadowMap;
  ambiente = criarAmbiente();
}

function criarCena({ sombraNaParede }) {
  const cena = new THREE.Scene();
  cena.environment = ambiente;
  const sol = new THREE.DirectionalLight("#fff", 1.6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  sol.shadow.radius = 9;
  sol.shadow.blurSamples = 16;
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.05;
  cena.add(sol, sol.target);
  if (sombraNaParede) {
    const parede = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.ShadowMaterial({ opacity: 0.3 }),
    );
    parede.receiveShadow = true;
    cena.add(parede);
  }
  return { cena, sol };
}

function descartar(objeto) {
  objeto.traverse((peca) => peca.geometry?.dispose());
}

/** Coloca o palco 3D dentro de `elemento`. O mesmo renderizador serve a todas as telas. */
export function abrirEstudio(elemento, { sombraNaParede = true, margem = 0.84, giro = 0.75, entrada = 0, aoDesenhar } = {}) {
  prepararRenderizador();
  const { cena, sol } = criarCena({ sombraNaParede });
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 2000);
  const caixa = new THREE.Box3();
  let atual = null;
  let base = { angulo: ANGULO, elevacao: ELEVACAO };
  let desvio = { angulo: 0, elevacao: 0 };
  let quadro = 0;

  const tela = renderizador.domElement;
  const foto = elemento.firstElementChild;
  elemento.append(tela);
  if (foto && !semMovimento.matches) {
    // A foto se despede enquanto o 3D aparece, em vez de trocar de uma vez.
    tela.animate([{ opacity: 0 }, { opacity: 1 }], TROCA_MS);
    foto.animate([{ opacity: 1 }, { opacity: 0 }], { duration: TROCA_MS, fill: "forwards" }).onfinish = () => foto.remove();
  } else {
    foto?.remove();
  }

  function posicionarCamera() {
    const angulo = base.angulo + desvio.angulo;
    const elevacao = base.elevacao + desvio.elevacao;
    const centro = caixa.getCenter(new THREE.Vector3());
    const direcao = new THREE.Vector3(
      Math.sin(angulo) * Math.cos(elevacao),
      Math.sin(elevacao),
      Math.cos(angulo) * Math.cos(elevacao),
    );
    camera.position.copy(centro).add(direcao);
    camera.lookAt(centro);
    camera.updateMatrixWorld();
    const paraCamera = camera.matrixWorldInverse;
    const altura = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * margem;
    let distancia = 0;
    for (let i = 0; i < 8; i += 1) {
      const canto = new THREE.Vector3(
        i & 1 ? caixa.max.x : caixa.min.x,
        i & 2 ? caixa.max.y : caixa.min.y,
        i & 4 ? caixa.max.z : caixa.min.z,
      ).applyMatrix4(paraCamera);
      const profundidade = canto.z + 1;
      distancia = Math.max(
        distancia,
        Math.abs(canto.y) / altura + profundidade,
        Math.abs(canto.x) / (altura * camera.aspect) + profundidade,
      );
    }
    camera.position.copy(centro).addScaledVector(direcao, distancia);
    camera.updateMatrixWorld();
  }

  function naTela([x, y, z]) {
    const p = new THREE.Vector3(x, y, z).project(camera);
    return [((p.x + 1) / 2) * elemento.clientWidth, ((1 - p.y) / 2) * elemento.clientHeight];
  }

  function desenhar() {
    quadro = 0;
    if (!atual || tela.parentElement !== elemento) return;
    const { clientWidth: largura, clientHeight: altura } = elemento;
    if (!largura || !altura) return;
    renderizador.setSize(largura, altura);
    camera.aspect = largura / altura;
    camera.updateProjectionMatrix();
    posicionarCamera();
    renderizador.render(cena, camera);
    aoDesenhar?.(naTela);
  }

  // Só desenha quando algo muda, para não gastar a bateria do celular.
  const pedirQuadro = () => (quadro ||= requestAnimationFrame(desenhar));

  function iluminar() {
    const centro = caixa.getCenter(new THREE.Vector3());
    const alcance = caixa.getSize(new THREE.Vector3()).length() * 0.75 + 4;
    sol.target.position.copy(centro);
    sol.position.copy(centro).add(new THREE.Vector3(-0.3, 0.5, 1).multiplyScalar(alcance * 2));
    Object.assign(sol.shadow.camera, {
      left: -alcance, right: alcance, top: alcance, bottom: -alcance, near: 1, far: alcance * 6,
    });
    sol.shadow.camera.updateProjectionMatrix();
  }

  // Ao abrir, a câmera chega girando devagar até o lugar; mostra que a cena é 3D.
  function chegar(inicio) {
    const t = Math.min(1, (performance.now() - inicio) / ENTRADA_MS);
    if (arraste || tela.parentElement !== elemento) return;
    desvio = { ...desvio, angulo: -entrada * (1 - t) ** 3 };
    pedirQuadro();
    if (t < 1) requestAnimationFrame(() => chegar(inicio));
  }

  let arraste = null;
  if (entrada && !semMovimento.matches) chegar(performance.now());
  tela.onpointerdown = (evento) => {
    arraste = { x: evento.clientX, y: evento.clientY, ...desvio };
    tela.setPointerCapture(evento.pointerId);
  };
  tela.onpointermove = (evento) => {
    if (!arraste) return;
    const limitar = (valor, limite) => Math.max(-limite, Math.min(limite, valor));
    desvio = {
      angulo: limitar(arraste.angulo - (evento.clientX - arraste.x) * GIRO_POR_PIXEL, giro),
      elevacao: limitar(arraste.elevacao + (evento.clientY - arraste.y) * GIRO_POR_PIXEL, 0.3),
    };
    pedirQuadro();
  };
  tela.onpointerup = tela.onpointercancel = () => (arraste = null);

  const observador = new ResizeObserver(() => {
    if (!elemento.isConnected) observador.disconnect();
    else pedirQuadro();
  });
  observador.observe(elemento);

  return {
    /** `enquadrar` é a caixa que precisa caber na tela; sem ela, vale o próprio objeto. */
    mostrar({ modelo, cota, angulo = ANGULO, elevacao = ELEVACAO }, enquadrar) {
      if (atual) {
        cena.remove(atual);
        descartar(atual);
      }
      atual = modelo;
      base = { angulo, elevacao };
      cena.add(modelo);
      if (enquadrar) caixa.copy(enquadrar);
      else caixa.setFromObject(modelo);
      if (cota) for (const p of [cota.de, cota.ate]) caixa.expandByPoint(new THREE.Vector3(...p));
      iluminar();
      pedirQuadro();
    },
    desenharAgora: desenhar,
    pedirQuadro,
  };
}
