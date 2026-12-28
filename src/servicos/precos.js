import { buscarMedida, buscarProduto, PRODUTOS } from "../dados/catalogo.js";

const AJUSTE_POR_COR = { Branco: 1.05, Cromado: 1.14, Preto: 1.06 };
const CORES_COM_AJUSTE = new Set(["painel", "regua", "roupas"]);

// Do maior para o menor: vale o primeiro degrau que a quantidade alcança.
export const DESCONTOS = [
  { minimo: 500, desconto: 0.42 },
  { minimo: 200, desconto: 0.36 },
  { minimo: 100, desconto: 0.3 },
  { minimo: 50, desconto: 0.2 },
  { minimo: 25, desconto: 0.12 },
  { minimo: 10, desconto: 0.08 },
  { minimo: 1, desconto: 0 },
];

let precosDoBanco = new Map();

const chave = (produtoId, medida) => `${produtoId}|${medida}`;
const centavos = (valor) => Math.round((valor + Number.EPSILON) * 100) / 100;

export function usarPrecosDoBanco(linhas) {
  precosDoBanco = new Map(
    linhas.map((linha) => [chave(linha.produto_id, linha.medida), Number(linha.preco)]),
  );
}

export function precoBase(produtoId, medida) {
  return (
    precosDoBanco.get(chave(produtoId, medida)) ??
    buscarMedida(buscarProduto(produtoId), medida).preco
  );
}

export const descontoPorQuantidade = (quantidade) =>
  DESCONTOS.find(({ minimo }) => quantidade >= minimo)?.desconto ?? 0;

export const proximoDesconto = (quantidade) =>
  DESCONTOS.findLast(({ minimo }) => minimo > quantidade)?.minimo;

export function calcularItem({ produtoId, medida, cor, quantidade }) {
  const { local } = buscarProduto(produtoId);
  const ajusteCor = CORES_COM_AJUSTE.has(local) ? (AJUSTE_POR_COR[cor] ?? 1) : 1;
  const desconto = descontoPorQuantidade(quantidade);
  const unitario = centavos(precoBase(produtoId, medida) * ajusteCor * (1 - desconto));
  return { unitario, total: centavos(unitario * quantidade), desconto };
}

export const calcularTotal = (itens) =>
  centavos(itens.reduce((soma, item) => soma + calcularItem(item).total, 0));

/**
 * Refaz a conta de um pedido recebido com a tabela atual, porque o valor chega do aparelho do cliente.
 * Devolve null se algum item não existir no catálogo.
 */
export function conferirTotal(itens) {
  const doCatalogo = itens.map(({ nome, medida, cor, quantidade }) => {
    const produto = PRODUTOS.find((p) => p.nome === nome);
    const existe = produto && buscarMedida(produto, medida) && Number.isInteger(quantidade) && quantidade > 0;
    return existe && { produtoId: produto.id, medida, cor, quantidade };
  });
  return doCatalogo.every(Boolean) ? calcularTotal(doCatalogo) : null;
}

export const emReais = (valor) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
