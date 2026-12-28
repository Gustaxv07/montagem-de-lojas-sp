import { chamarBanco } from "../servicos/banco.js";

const CHAVE_SESSAO = "andrexpo:sessao";
let sessao = JSON.parse(localStorage.getItem(CHAVE_SESSAO) ?? "null");
let renovacao = null;

function guardarSessao(nova) {
  sessao = nova && { acesso: nova.access_token, renovar: nova.refresh_token };
  if (sessao) localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
  else localStorage.removeItem(CHAVE_SESSAO);
}

const pedirSessao = (tipo, corpo) =>
  chamarBanco(`/auth/v1/token?grant_type=${tipo}`, { method: "POST", body: JSON.stringify(corpo) });

export const estaLogado = () => Boolean(sessao);

export function sair() {
  // Encerra também no banco, para a sessão não valer mais nem se alguém a tiver copiado.
  if (sessao) {
    chamarBanco("/auth/v1/logout?scope=local", { method: "POST", token: sessao.acesso }).catch(() => {});
  }
  guardarSessao(null);
}

export async function entrar(email, senha) {
  guardarSessao(await pedirSessao("password", { email, password: senha }));
}

// O código de renovação só vale uma vez, então chamadas simultâneas dividem a mesma renovação.
function renovarSessao() {
  renovacao ??= pedirSessao("refresh_token", { refresh_token: sessao.renovar })
    .then(guardarSessao)
    .finally(() => {
      renovacao = null;
    });
  return renovacao;
}

async function chamarComoDono(caminho, opcoes) {
  try {
    return await chamarBanco(caminho, { ...opcoes, token: sessao.acesso });
  } catch (erro) {
    if (erro.status !== 401) throw erro;
  }
  try {
    await renovarSessao();
  } catch (erro) {
    if (erro.status) sair();
    throw erro;
  }
  return chamarBanco(caminho, { ...opcoes, token: sessao.acesso });
}

export const listarPedidos = (fechados) =>
  chamarComoDono(
    `/rest/v1/pedidos?situacao=${fechados ? "eq" : "neq"}.fechado&order=criado_em.desc&limit=100`,
  );

export const mudarSituacao = (id, situacao) =>
  chamarComoDono(`/rest/v1/pedidos?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ situacao }),
  });

export const removerPedido = (id) =>
  chamarComoDono(`/rest/v1/pedidos?id=eq.${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { Prefer: "return=minimal" },
  });

export const salvarPreco = (produtoId, medida, preco) =>
  chamarComoDono("/rest/v1/precos", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ produto_id: produtoId, medida, preco }),
  });
