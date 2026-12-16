# Como Configurar e Publicar o Site (Planilha + WhatsApp + Vercel)

Este projeto já está pronto para publicar de graça no **GitHub + Vercel** e integrado à sua planilha real do **Google Sheets**.

---

## 1. Personalizar Nome da Empresa e WhatsApp (30 segundos)

Abra o arquivo `config.js` e edite:
- `nomeEmpresa`: coloque o nome escolhido com seu pai.
- `whatsappNumero`: coloque o número do WhatsApp do seu pai no formato `55` + DDD + número (ex.: `"5511987654321"`).

---

## 2. Ativar o Salvamento Automático na Planilha Google Sheets (2 minutos)

A planilha já foi criada na sua conta do Google:
- **Planilha:** `Orçamentos - Montagem de Lojas SP`
- **Link:** https://docs.google.com/spreadsheets/d/1OMFX9q8n9IU8XnffA788YA5pgDD4JWsb8AqrlUubrsQ/edit

Para o site gravar novas linhas automaticamente nela:
1. Abra a planilha pelo link acima.
2. Clique no menu superior em **Extensões → Apps Script**.
3. Apague o código padrão e cole **todo o conteúdo** do arquivo `google-apps-script.gs`.
4. Salve (`Ctrl + S`).
5. Clique no botão azul **Implantar (Deploy) → Nova implantação (New deployment)**.
6. Em tipo (ícone de engrenagem), escolha **App da Web (Web app)**:
   - **Executar como:** Eu (`gusttavofs07@gmail.com`)
   - **Quem pode acessar:** **Qualquer pessoa (Anyone)**
7. Clique em **Implantar**, autorize a permissão e **copie a URL gerada** (termina em `/exec`).
8. Abra `config.js` e cole essa URL dentro de `googleSheetsWebAppUrl`.

Pronto! Toda vez que um cliente preencher o orçamento no site:
- Uma nova linha cai na hora na aba **`Orcamentos`** (com status inicial `Novo` e menu suspenso para seu pai atualizar para `Em Análise`, `Orçamento Enviado`, `Fechado` ou `Cancelado`).
- A aba **`Resumo`** atualiza sozinha o total de pedidos e vendas fechadas!
- E o site já abre o resumo formatado pronto no **WhatsApp** do seu pai!

---

## 3. Publicar no GitHub + Vercel (Grátis)

Como sua Vercel já está conectada ao GitHub:
1. Crie um repositório novo no GitHub (ex.: `montagem-de-lojas-sp`).
2. Envie os arquivos desta pasta (`index.html`, `styles.css`, `app.js`, `config.js`) para o repositório.
3. Na Vercel, clique em **Add New → Project**, selecione esse repositório e clique em **Deploy** (não precisa configurar build, pois é HTML/CSS/JS puro).
4. Em segundos seu site estará no ar em `https://seu-projeto.vercel.app`!
