import assert from "node:assert/strict";
import { test } from "node:test";
import { html } from "../src/comum/html.js";
import { LOCAIS, pesquisar, PRODUTOS, produtosDoLocal } from "../src/dados/catalogo.js";
import { ganchosParaParede } from "../src/servicos/parede.js";
import {
  calcularItem,
  calcularTotal,
  conferirTotal,
  proximoDesconto,
  usarPrecosDoBanco,
} from "../src/servicos/precos.js";
import {
  digitosDoTelefone,
  formatarTelefone,
  mensagemDoPedido,
  telefoneValido,
} from "../src/servicos/whatsapp.js";

const item = {
  produtoId: "gancho-painel-canaletado",
  medida: "15 cm",
  cor: "Zincado",
  quantidade: 100,
};

test("todo local tem produtos e todo produto tem um local", () => {
  for (const { id } of LOCAIS) assert.ok(produtosDoLocal(id).length > 0, id);
  for (const { local } of PRODUTOS) assert.ok(LOCAIS.some(({ id }) => id === local));
});

test("preço aplica desconto por quantidade e ajuste de cor", () => {
  assert.deepEqual(calcularItem(item), { unitario: 1.26, total: 126, desconto: 0.3 });
  assert.equal(calcularItem({ ...item, quantidade: 1 }).unitario, 1.8);
  assert.equal(calcularItem({ ...item, cor: "Cromado", quantidade: 1 }).unitario, 2.05);
  assert.equal(calcularTotal([item, item]), 252);
});

test("indica a próxima quantidade com desconto maior", () => {
  assert.equal(proximoDesconto(100), 200);
  assert.equal(proximoDesconto(1), 10);
  assert.equal(proximoDesconto(500), undefined);
});

test("preço do banco tem prioridade sobre o catálogo", () => {
  usarPrecosDoBanco([{ produto_id: item.produtoId, medida: "15 cm", preco: "2.00" }]);
  assert.equal(calcularItem({ ...item, quantidade: 1 }).unitario, 2);
  usarPrecosDoBanco([]);
});

test("painel refaz a conta do pedido que chega do cliente", () => {
  const recebido = { nome: "Gancho para painel", medida: "15 cm", cor: "Zincado", quantidade: 100, total: 0.01 };
  assert.equal(conferirTotal([recebido]), 126);
  assert.equal(conferirTotal([{ ...recebido, nome: "Outro" }]), null);
  assert.equal(conferirTotal([{ ...recebido, quantidade: 1.5 }]), null);
});

test("busca ignora acento e aceita medida junta ou separada", () => {
  assert.equal(pesquisar("regua")[0].id, "gancho-regua");
  assert.ok(pesquisar("painel 15cm").length > 0);
  assert.equal(pesquisar("geladeira").length, 0);
});

test("telefone brasileiro é validado e formatado", () => {
  assert.equal(digitosDoTelefone("+55 (11) 98888-7777"), "11988887777");
  assert.equal(formatarTelefone("11988887777"), "(11) 98888-7777");
  assert.equal(formatarTelefone("1133334444"), "(11) 3333-4444");
  assert.ok(telefoneValido("11 98888-7777"));
  assert.ok(!telefoneValido("98888-7777"));
});

test("mensagem leva itens, total, contato e código", () => {
  const texto = mensagemDoPedido({
    codigo: "ABC234",
    cliente: { nome: "Loja Sol", whatsapp: "(11) 98888-7777", cidade: "" },
    itens: [item],
  });
  assert.match(texto, /100x Gancho para painel, 15 cm, Zincado: R\$\s126,00/);
  assert.match(texto, /Total estimado: R\$\s126,00/);
  assert.match(texto, /Loja Sol/);
  assert.match(texto, /ABC234/);
  assert.doesNotMatch(texto, /Cidade/);
});

test("parede de 120 x 100 cm sugere 50 ganchos", () => {
  assert.equal(ganchosParaParede(120, 100), 50);
  assert.equal(ganchosParaParede(5, 5), 0);
});

test("html escapa o que vem de fora", () => {
  assert.equal(String(html`<b>${'<img src="x">'}</b>`), "<b>&lt;img src=&quot;x&quot;&gt;</b>");
  assert.equal(String(html`${[html`<i></i>`, false, null]}`), "<i></i>");
});
