import { buscarMedida, buscarProduto } from "../dados/catalogo.js";

const CHAVES = { itens: "andrexpo:itens", ultimo: "andrexpo:ultimo", cliente: "andrexpo:cliente" };
export const QUANTIDADE_MAXIMA = 10000;

function ler(chave, padrao) {
  try {
    return JSON.parse(localStorage.getItem(chave)) ?? padrao;
  } catch {
    return padrao;
  }
}

function salvar(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // Navegação privada pode bloquear o armazenamento; o pedido segue valendo na memória.
  }
}

// Um pedido salvo pode citar um produto que já saiu do catálogo.
const itemExiste = (item) => {
  const produto = buscarProduto(item?.produtoId);
  return Boolean(produto && buscarMedida(produto, item.medida) && item.quantidade > 0);
};

const mesmoItem = (a, b) =>
  a.produtoId === b.produtoId && a.medida === b.medida && a.cor === b.cor;

let itens = ler(CHAVES.itens, []).filter(itemExiste);
let avisar = () => {};

/** `acao` roda sempre que o pedido ganha ou perde itens. */
export const aoMudarPedido = (acao) => (avisar = acao);

function atualizar(novos) {
  itens = novos;
  salvar(CHAVES.itens, itens);
  avisar();
}

const limitar = (quantidade) => Math.min(QUANTIDADE_MAXIMA, quantidade);

export const listarItens = () => itens;

/** Devolve a posição do item no pedido. */
export function adicionarItem(novo) {
  const existente = itens.find((item) => mesmoItem(item, novo));
  atualizar(
    existente
      ? itens.map((item) =>
          item === existente
            ? { ...item, quantidade: limitar(item.quantidade + novo.quantidade) }
            : item,
        )
      : [...itens, { ...novo, quantidade: limitar(novo.quantidade) }],
  );
  return itens.findIndex((item) => mesmoItem(item, novo));
}

export const removerItem = (indice) => atualizar(itens.filter((_, i) => i !== indice));

export const ultimoPedido = () => ler(CHAVES.ultimo, []).filter(itemExiste);

export const repetirUltimoPedido = () => atualizar(ultimoPedido());

export function concluirPedido() {
  salvar(CHAVES.ultimo, itens);
  atualizar([]);
}

export const lerCliente = () => ler(CHAVES.cliente, { nome: "", whatsapp: "", cidade: "" });
export const salvarCliente = (cliente) => salvar(CHAVES.cliente, cliente);

/** Apaga deste aparelho o contato, os itens e o último pedido. */
export function esquecerCliente() {
  atualizar([]);
  for (const chave of Object.values(CHAVES)) localStorage.removeItem(chave);
}
