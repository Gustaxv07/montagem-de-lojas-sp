import { CONFIG } from "../config.js";
import { buscarProduto } from "../dados/catalogo.js";
import { calcularItem, calcularTotal, emReais } from "./precos.js";

export function digitosDoTelefone(texto) {
  const digitos = texto.replace(/\D/g, "");
  return digitos.length > 11 && digitos.startsWith("55") ? digitos.slice(2) : digitos;
}

export const telefoneValido = (texto) => /^[1-9]{2}9?\d{8}$/.test(digitosDoTelefone(texto));

export function formatarTelefone(texto) {
  const digitos = digitosDoTelefone(texto).slice(0, 11);
  if (digitos.length < 3) return digitos;
  const corte = digitos.length > 10 ? 7 : 6;
  const fim = digitos.slice(corte);
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, corte)}${fim && `-${fim}`}`;
}

export function mensagemDoPedido({ codigo, cliente, itens }) {
  const linhas = itens.map((item) => {
    const { total } = calcularItem(item);
    const { nome } = buscarProduto(item.produtoId);
    return `• ${item.quantidade}x ${nome}, ${item.medida}, ${item.cor}: ${emReais(total)}`;
  });
  return [
    `Olá, ${CONFIG.nomeLoja}! Quero fazer este pedido:`,
    "",
    ...linhas,
    "",
    `*Total estimado: ${emReais(calcularTotal(itens))}*`,
    "",
    `Nome: ${cliente.nome}`,
    `WhatsApp: ${cliente.whatsapp}`,
    ...(cliente.cidade ? [`Cidade: ${cliente.cidade}`] : []),
    `Pedido: ${codigo}`,
  ].join("\n");
}

export const linkDoWhatsapp = (mensagem, numero = CONFIG.whatsapp) =>
  `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
