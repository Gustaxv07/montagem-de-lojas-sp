# Andrexpo

Site para celular onde lojistas escolhem ganchos, veem o preço e pedem pelo WhatsApp.
HTML, CSS e JavaScript puros, sem etapa de build.

- `index.html`: site do cliente
- `painel.html`: painel do dono (pedidos e preços)

## Onde fica cada coisa

| Quero mudar | Arquivo |
|---|---|
| WhatsApp, cidade, dados do vendedor, ligação com o banco | `src/config.js` |
| Privacidade, termos e trocas | `src/loja/telas/privacidade.js` e `compra.js` |
| Proteção do site (cabeçalhos) | `vercel.json` e a linha `Content-Security-Policy` do `index.html` e do `painel.html` |
| 3D e letra, guardados no próprio site | `vendor/three/` e `fontes/` |
| Produtos, medidas e cores | `src/dados/catalogo.js` |
| Descontos e diferença por cor | `src/servicos/precos.js` |
| Texto da mensagem do WhatsApp | `src/servicos/whatsapp.js` |
| Conta de ganchos por parede | `src/servicos/parede.js` |
| Telas do cliente | `src/loja/telas/` |
| Cartão do produto e linha do pedido | `src/loja/partes.js` |
| Aba deslizante e esqueleto | `src/loja/movimento.js` |
| Busca que abre pela lupa | `src/loja/busca.js` |
| Painel do pedido | `src/loja/painel-pedido.js` |
| Estilo das animações | `src/estilos/movimento.css` |
| Telas do painel | `src/painel/` |
| Produtos em 3D (forma, material, luz) | `src/tresd/` |
| Fotos dos produtos | `imagens/`, geradas a partir do 3D |
| Paleta de cores e letras | começo de `src/estilos/base.css` |
| Ajustes para tela de computador | `src/estilos/computador.css` |
| Tabelas e permissões do banco | `supabase/esquema.sql` |

Depois que o banco estiver ligado, os preços são mudados pelo painel, sem mexer em código.

## Rodar no computador

```powershell
python -m http.server 8080
```

Abra `http://localhost:8080`. Para rodar os testes: `npm test`.

## Refazer as fotos

Depois de mudar um produto, uma cor ou a luz do 3D:

```powershell
node ferramentas/fotos.mjs
```

Abra `http://127.0.0.1:8770/ferramentas/fotos.html` e espere aparecer "fotos prontas".
