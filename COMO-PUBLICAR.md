# Como Configurar, Testar e Publicar o Site Andrexpo

Este projeto é um site estático puro (HTML, CSS e JavaScript em módulos ES), sem etapa de build, pronto para ser publicado gratuitamente na **Vercel** e integrado ao **WhatsApp** e ao **Google Sheets**.

---

## 1. Personalizar empresa, WhatsApp, atendimento e cores (`config.js`)

Abra o arquivo `config.js` e ajuste os campos do objeto `window.SITE_CONFIG` conforme necessário:

- `nomeEmpresa`: `"Andrexpo"` (exibido no cabeçalho, rodapé, formulário e mensagem do WhatsApp).
- `subtituloMarca`: subtítulo exibido ao lado da marca no cabeçalho.
- `whatsappNumero`: número de WhatsApp comercial apenas com dígitos (`55` + DDD + número, ex.: `"5511982051563"`).
- `googleSheetsWebAppUrl`: URL `/exec` gerada pelo Google Apps Script (deixe `""` se quiser usar somente o envio pelo WhatsApp).
- `cidadeBase`, `regioesAtendidas` e `horarioAtendimento`: informações exibidas automaticamente na área de orçamento e no rodapé.
- `tema`: paleta de cores do site (**Oficina Clara — Petróleo & Terracota**). Aceita códigos hexadecimais válidos (`#RGB`, `#RRGGBB` ou `#RRGGBBAA`) para fundos, textos, destaque principal (`accent`), selos (`amber`) e botão do WhatsApp (`whatsapp`).

> Para alterar produtos, medidas (`5cm` a `30cm`), acabamentos (`Branco`, `Zincado`, `Cromado`) ou preços base, edite `src/dados/catalogo.js`.

---

## 2. Pré-visualizar localmente via servidor HTTP

Antes de publicar alterações, teste o site no seu computador usando um servidor HTTP local. Como o `index.html` usa `<script type="module" src="src/main.js">`, abrir o arquivo diretamente por dois cliques (`file://`) faz o navegador bloquear os módulos JavaScript por segurança.

Na pasta raiz do projeto, execute **uma** das opções abaixo:

- **Com Node.js:**
  ```powershell
  npx serve .
  ```
- **Com Python:**
  ```powershell
  python -m http.server 8080
  ```
  (e acesse `http://localhost:8080` no navegador)
- **No VS Code:** use a extensão **Live Server** clicando com o botão direito em `index.html` → **Open with Live Server**.

---

## 3. Manter a integração com o Google Sheets (`google-apps-script.gs`)

A integração com a planilha continua usando o arquivo `google-apps-script.gs` e exatamente o mesmo formato de envio JSON esperado pelo Apps Script (`nome`, `whatsapp`, `cidade`, `segmento`, `tipoServico`, `itensResumo`, `observacoes` e `totalItens`).

- **Planilha integrada:** [Abrir planilha de Orçamentos no Google Sheets](https://docs.google.com/spreadsheets/d/1OMFX9q8n9IU8XnffA788YA5pgDD4JWsb8AqrlUubrsQ/edit)
- **Nome da aba na planilha:** `Orcamentos`

Se precisar reimplantar ou atualizar o script na planilha:

1. Abra a planilha pelo link acima e clique em **Extensões → Apps Script**.
2. Cole **todo o conteúdo** de `google-apps-script.gs` no editor e salve (`Ctrl + S`).
3. Clique em **Implantar → Nova implantação → App da Web**:
   - **Executar como:** `Eu` (sua conta Google)
   - **Quem pode acessar:** `Qualquer pessoa`
4. Autorize o acesso, copie a URL final terminada em `/exec` e cole em `googleSheetsWebAppUrl` no arquivo `config.js`.

> **Importante:** Não é necessário alterar `google-apps-script.gs` ao atualizar o visual ou os produtos do site; mantenha o contrato intacto para que os pedidos continuem sendo gravados na aba `Orcamentos`.

---

## 4. Publicar na Vercel (estático puro, sem etapa de build)

O arquivo `.vercelignore` já está configurado para deixar fora do deploy os arquivos internos (`tests/`, `README.md`, `COMO-PUBLICAR.md` e `google-apps-script.gs`), enviando para produção apenas os arquivos do site:

- `index.html`
- `config.js`
- Pasta `src/` completa (`main.js`, `dados/`, `servicos/`, `componentes/`, `ferramentas/`, `estilos/`)

### Passo a passo no painel da Vercel (via GitHub)

1. Envie as alterações do repositório para o **GitHub** (`git add .`, `git commit`, `git push`).
2. Acesse a **Vercel**, selecione o projeto já conectado (ou clique em **Add New → Project** e escolha o repositório).
3. Confira as configurações de build:
   - **Framework Preset:** `Other`
   - **Build Command:** deixe vazio (não há etapa de build)
   - **Output Directory:** `.` (raiz do projeto)
4. Clique em **Deploy**.

### Alternativa pelo terminal (Vercel CLI)

Se preferir publicar direto pela linha de comando na pasta do projeto:

```powershell
npx vercel --prod
```

Em poucos segundos a nova versão do site **Andrexpo** estará no ar via HTTPS, com todos os módulos ES funcionando normalmente no celular e no computador.
