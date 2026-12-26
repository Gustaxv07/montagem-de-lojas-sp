# Site Andrexpo para celular: design

## Por quê
Lojistas de 38 a 60 anos precisam achar o gancho certo e pedir pelo WhatsApp sem rolar a tela
nem decifrar opções. O dono precisa ver os pedidos e mudar preços sem mexer em código.

## Objetivos
- Do início ao WhatsApp em 3 telas: produtos, medida/cor/quantidade, pedido.
- Cor, medida, quantidade e botão de pedir cabem juntos em 360x740; a ficha fica logo abaixo.
- Letra de 16px e botões de 42 a 50px: tamanho normal de loja, sem cara de site para idoso nem para adolescente.
- Ícones com texto, menos o botão flutuante do WhatsApp, que todos reconhecem.
- Produtos em 3D: o cliente gira com o dedo e vê cor e medida mudarem. Os cartões usam fotos tiradas do
  mesmo 3D, e a foto fica no lugar quando o aparelho não abre a cena.
- Um preço só por item, nunca uma faixa.
- Automático: desconto por quantidade, sugestão de quantidade, mensagem pronta, repetir pedido.

## Fora do escopo
Pagamento online e cálculo de frete. O foco é o celular; no computador, o mesmo fluxo usa a largura
da tela (`src/estilos/computador.css`).

## Caminhos considerados
1. **HTML, CSS e módulos JS sem build + Supabase (escolhido).** Publica na Vercel como hoje e é
   o mais fácil de entender. O roteador e as telas são escritos à mão.
2. React/Next.js + Supabase. Mais recursos prontos, porém pesado e complexo para poucas telas.
3. Manter o Google Sheets. Sem login, sem painel, e o site não confirma se gravou.

## Partes
- `src/loja/`: telas do cliente. `src/painel/`: telas do dono. `src/servicos/`: regras sem tela.
- `src/tresd/`: produtos, parede e luz em 3D (three.js). `ferramentas/`: gera as fotos de `imagens/`.
- `src/dados/catalogo.js`: produtos e preços iniciais. Preços salvos no banco têm prioridade.
- `supabase/esquema.sql`: tabelas e permissões. Visitante só cria pedido e lê preços; só quem
  está na tabela `donos` vê pedidos e altera preços.
- Sem banco configurado ou sem resposta, o pedido segue pelo WhatsApp com todos os itens.

## Decisões minhas, a confirmar com o dono
- O preço único é o **maior valor da faixa antiga**: o cliente nunca encontra um preço acima do
  que viu. O site avisa que o valor é confirmado no WhatsApp.
- As regras de desconto e de acabamento continuam as atuais.
