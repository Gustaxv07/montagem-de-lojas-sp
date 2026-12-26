import { CONFIG } from "../config.js";

const TEMPO_LIMITE_MS = 5000;

export const bancoConfigurado = () => Boolean(CONFIG.supabaseUrl && CONFIG.supabaseChavePublica);

export async function chamarBanco(caminho, { token, headers, ...opcoes } = {}) {
  const resposta = await fetch(`${CONFIG.supabaseUrl}${caminho}`, {
    ...opcoes,
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    headers: {
      apikey: CONFIG.supabaseChavePublica,
      Authorization: `Bearer ${token ?? CONFIG.supabaseChavePublica}`,
      "Content-Type": "application/json",
      ...headers,
    },
  });
  if (!resposta.ok) {
    throw Object.assign(new Error(`Banco respondeu ${resposta.status}`), {
      status: resposta.status,
    });
  }
  const texto = await resposta.text();
  return texto ? JSON.parse(texto) : null;
}

export const buscarPrecos = () => chamarBanco("/rest/v1/precos?select=produto_id,medida,preco");

export const registrarPedido = (pedido) =>
  chamarBanco("/rest/v1/pedidos", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(pedido),
  });
