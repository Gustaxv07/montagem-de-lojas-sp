# Andrexpo

Site para celular onde lojistas escolhem ganchos, veem o preço e pedem pelo WhatsApp.
HTML, CSS e JavaScript puros, sem etapa de build.

- `index.html`: site do cliente
- `painel.html`: painel do dono (pedidos e preços)

## Onde fica cada coisa

| Quero mudar | Arquivo |
|---|---|
| WhatsApp, cidade, ligação com o banco | `src/config.js` |
| Produtos, medidas e cores | `src/dados/catalogo.js` |
| Descontos e diferença por cor | `src/servicos/precos.js` |
| Texto da mensagem do WhatsApp | `src/servicos/whatsapp.js` |
| Conta de ganchos por parede | `src/servicos/parede.js` |
| Telas do cliente | `src/loja/telas/` |
| Etiqueta de preço e cartão do produto | `src/loja/partes.js` |
| Telas do painel | `src/painel/` |
| Desenhos dos produtos | `src/comum/desenho.js` |
| Paleta de cores e letras | começo de `src/estilos/base.css` |
| Ajustes para tela de computador | `src/estilos/computador.css` |
| Tabelas e permissões do banco | `supabase/esquema.sql` |

Depois que o banco estiver ligado, os preços são mudados pelo painel, sem mexer em código.

## Rodar no computador

```powershell
python -m http.server 8080
```

Abra `http://localhost:8080`. Para rodar os testes: `npm test`.
