// Uso: node ferramentas/fotos.mjs, depois abrir http://127.0.0.1:8770/ferramentas/fotos.html
import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp" };
const NOME_DE_FOTO = /^imagens\/(produtos\/)?[a-z0-9-]+\.webp$/;

createServer(async (pedido, resposta) => {
  const { pathname, searchParams } = new URL(pedido.url, "http://localhost");
  try {
    if (pedido.method === "POST" && pathname === "/salvar") {
      const caminho = searchParams.get("caminho");
      if (!NOME_DE_FOTO.test(caminho)) throw new Error("caminho recusado");
      await writeFile(join(RAIZ, caminho), Buffer.concat(await pedido.toArray()));
      resposta.end();
      return;
    }
    const arquivo = join(RAIZ, normalize(pathname === "/" ? "/index.html" : pathname));
    const conteudo = await readFile(arquivo);
    resposta.writeHead(200, { "Content-Type": TIPOS[extname(arquivo)] ?? "text/plain", "Cache-Control": "no-store" });
    resposta.end(conteudo);
  } catch {
    resposta.writeHead(404).end();
  }
}).listen(8770, "127.0.0.1");
