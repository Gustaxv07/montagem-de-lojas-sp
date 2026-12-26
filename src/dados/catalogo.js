const CORES_METAL = ["Branco", "Zincado", "Cromado"];
const CORES_ROUPA = ["Cromado", "Branco", "Zincado", "Preto"];
const LOTES_GANCHO = [25, 50, 100, 200, 500];
const LOTES_ROUPA = [1, 5, 10, 25, 50];

export const LOCAIS = [
  { id: "painel", curto: "Painel", nome: "Painel canaletado", dica: "Parede com ranhuras" },
  { id: "regua", curto: "Régua", nome: "Régua ou barra", dica: "Encaixa por cima" },
  { id: "roupas", curto: "Roupas", nome: "Roupas e expositores", dica: "Cabides, bolsas, bijuteria" },
  { id: "acessorios", curto: "Travas", nome: "Travas e ponteiras", dica: "Antifurto e proteção" },
];

// `preco` é o valor de 1 peça zincada, sem desconto. Cor e quantidade entram em servicos/precos.js.
export const PRODUTOS = [
  {
    id: "gancho-painel-canaletado",
    local: "painel",
    desenho: "gancho-painel",
    nome: "Gancho para painel",
    uso: "Capinhas, cabos e papelaria",
    carga: "Aguenta de 3 a 5 kg",
    medidas: [
      { nome: "5 cm", preco: 1.4 },
      { nome: "10 cm", preco: 1.6 },
      { nome: "15 cm", preco: 1.8 },
      { nome: "20 cm", preco: 2.1 },
      { nome: "25 cm", preco: 2.4 },
      { nome: "30 cm", preco: 2.8 },
    ],
    cores: CORES_METAL,
    lotes: LOTES_GANCHO,
    loteInicial: 100,
    calculaParede: true,
  },
  {
    id: "duplo-etiqueta",
    local: "painel",
    desenho: "gancho-duplo",
    nome: "Gancho com porta-preço",
    uso: "Mostra o preço na frente",
    carga: "Aguenta de 4 a 6 kg",
    medidas: [
      { nome: "10 cm", preco: 4.5 },
      { nome: "15 cm", preco: 5.2 },
      { nome: "20 cm", preco: 5.8 },
      { nome: "25 cm", preco: 6.2 },
      { nome: "30 cm", preco: 6.7 },
    ],
    cores: CORES_METAL,
    lotes: LOTES_GANCHO,
    loteInicial: 100,
    calculaParede: true,
  },
  {
    id: "reforcado-6mm",
    local: "painel",
    desenho: "gancho-reforcado",
    nome: "Gancho reforçado",
    uso: "Ferramentas, autopeças e pet",
    carga: "Aguenta de 8 a 12 kg",
    medidas: [
      { nome: "10 cm", preco: 3.4 },
      { nome: "15 cm", preco: 3.9 },
      { nome: "20 cm", preco: 4.45 },
      { nome: "25 cm", preco: 5.1 },
      { nome: "30 cm", preco: 5.8 },
    ],
    cores: CORES_METAL,
    lotes: LOTES_GANCHO,
    loteInicial: 100,
    calculaParede: true,
  },
  {
    id: "gancho-regua",
    local: "regua",
    desenho: "gancho-regua",
    nome: "Gancho para régua",
    uso: "Encaixa por cima da barra",
    carga: "Aguenta de 3 a 5 kg",
    medidas: [
      { nome: "5 cm", preco: 1.5 },
      { nome: "10 cm", preco: 1.7 },
      { nome: "15 cm", preco: 1.9 },
      { nome: "20 cm", preco: 2.2 },
      { nome: "25 cm", preco: 2.55 },
      { nome: "30 cm", preco: 2.95 },
    ],
    cores: CORES_METAL,
    lotes: LOTES_GANCHO,
    loteInicial: 100,
    calculaParede: true,
  },
  {
    id: "rt-cabideiro",
    local: "roupas",
    desenho: "rt",
    nome: "Gancho RT para cabides",
    uso: "Roupas, bolsas e mochilas",
    carga: "Aguenta de 8 a 10 kg",
    medidas: [
      { nome: "Reto 30 cm", preco: 15 },
      { nome: "Reto 40 cm", preco: 17.5 },
      { nome: "Inclinado 35 cm", preco: 18.9 },
      { nome: "Inclinado 40 cm", preco: 21.5 },
    ],
    cores: CORES_ROUPA,
    lotes: LOTES_ROUPA,
    loteInicial: 10,
  },
  {
    id: "cascata-esferas",
    local: "roupas",
    desenho: "cascata",
    nome: "Gancho cascata",
    uso: "Peças em degraus, de frente",
    carga: "Aguenta de 6 a 9 kg",
    medidas: [
      { nome: "6 esferas (30 cm)", preco: 16.5 },
      { nome: "8 esferas (35 cm)", preco: 18.9 },
      { nome: "10 esferas (40 cm)", preco: 21.9 },
    ],
    cores: CORES_ROUPA,
    lotes: LOTES_ROUPA,
    loteInicial: 10,
  },
  {
    id: "barra-40cm-pinos",
    local: "roupas",
    desenho: "barra",
    nome: "Barra com 12 pinos",
    uso: "Bijuteria, chaveiros e cabos",
    carga: "Aguenta até 4 kg no total",
    medidas: [{ nome: "40 cm", preco: 19.9 }],
    cores: ["Branco com pinos pretos"],
    lotes: LOTES_ROUPA,
    loteInicial: 10,
  },
  {
    id: "stop-lock",
    local: "acessorios",
    desenho: "trava",
    nome: "Trava antifurto",
    uso: "Prende o produto no gancho",
    carga: "Abre só com a chave magnética",
    medidas: [
      { nome: "Gancho comum", preco: 3.2 },
      { nome: "Gancho reforçado", preco: 3.7 },
      { nome: "Chave magnética", foto: "chave", preco: 42, cores: ["Preto"], lotes: [1, 2, 5] },
    ],
    cores: ["Vermelho", "Preto", "Branco"],
    lotes: LOTES_GANCHO,
    loteInicial: 100,
  },
  {
    id: "ponteira-pvc",
    local: "acessorios",
    desenho: "ponteira",
    nome: "Ponteira e porta-etiqueta",
    uso: "Protege a ponta do gancho",
    carga: "Reposição para seus ganchos",
    medidas: [
      { nome: "Ponteira comum", preco: 0.36 },
      { nome: "Ponteira reforçada", preco: 0.44 },
      { nome: "Porta-etiqueta", foto: "etiqueta", preco: 1.25, cores: ["Transparente"] },
    ],
    cores: ["Preto", "Branco", "Transparente", "Vermelho"],
    lotes: [50, 100, 200, 500],
    loteInicial: 100,
  },
];

export const buscarProduto = (id) => PRODUTOS.find((produto) => produto.id === id);

export const buscarMedida = (produto, nome) =>
  produto.medidas.find((medida) => medida.nome === nome);

export const produtosDoLocal = (local) => PRODUTOS.filter((produto) => produto.local === local);

export const opcoesDaMedida = (produto, medida) => ({
  cores: medida.cores ?? produto.cores,
  lotes: medida.lotes ?? produto.lotes,
});

const semAcento = (texto) => texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function pesquisar(texto) {
  const palavras = semAcento(texto).split(/\s+/).filter(Boolean);
  if (!palavras.length) return [];
  return PRODUTOS.filter((produto) => {
    const local = LOCAIS.find(({ id }) => id === produto.local);
    const medidas = produto.medidas.map(({ nome }) => `${nome} ${nome.replace(" cm", "cm")}`);
    const alvo = semAcento(
      [produto.nome, produto.uso, local.nome, local.dica, ...produto.cores, ...medidas].join(" "),
    );
    return palavras.every((palavra) => alvo.includes(palavra));
  });
}
