# Andrexpo — Site Catálogo e Ferramentas de Compra

Site oficial da **Andrexpo**, loja especializada em ganchos para painel canaletado (L), ganchos para régua (U), barras expositoras (40 cm com 12 pinos pretos) e acessórios para montagem de lojas.

O projeto foi construído em HTML, CSS e JavaScript modernos (**ES Modules**, sem precisar de compilação ou ferramentas pesadas de build), com visual estilo aplicativo pensado primeiro para quem compra pelo celular (*mobile-first*) e adaptado também para telas de computador.

---

## Visão geral das funcionalidades

- **Catálogo expressivo e compacto**: busca instantânea, filtro por categoria (`Painel (L)`, `Régua (U)`, `Expositores`, `Acessórios`), simulador global de lote (`1`, `50`, `100`, `200`, `500` peças), seleção rápida de tamanho (`5cm` a `30cm`) e acabamento (`Branco`, `Zincado`, `Cromado`).
- **Ilustrações técnicas em SVG**: desenhos vetoriais sob medida que mudam de proporção e cor conforme o modelo, o tamanho em centímetros e o acabamento selecionado.
- **Ferramentas práticas de bolso**:
  1. **Régua Visual 5–30cm**: compara o comprimento real da haste e estima quantos blisters cabem.
  2. **Calculadora de Parede / Expositor**: calcula quantos ganchos comprar a partir da largura e altura do painel ou régua e já monta o kit com travas e ponteiras na bitola correta.
  3. **Comparador de Acabamentos & Kits Prontos**: compara Branco, Zincado e Cromado, tabelas de carga por encaixe e adiciona combos prontos por segmento.
- **Orçamento integrado**: lista de pedido salva automaticamente no navegador (`localStorage`), envio automático do resumo para a planilha do Google Sheets (`google-apps-script.gs`) e geração de mensagem pronta para o WhatsApp da loja.

---

## Estrutura de pastas e arquivos

O código está organizado em pastas pequenas e com nomes claros para facilitar a manutenção:

```text
montagem-de-lojas/
├── index.html                  # Estrutura HTML principal das 3 telas (Catálogo, Ferramentas e Orçamento)
├── config.js                   # Configurações rápidas: nome da loja, WhatsApp, URL do Sheets e cores
├── google-apps-script.gs       # Script para colar no Google Apps Script da planilha (não vai ao ar na Vercel)
├── .vercelignore               # Lista arquivos/pastas ignorados na publicação da Vercel
├── README.md                   # Este guia de referência do projeto
├── COMO-PUBLICAR.md            # Passo a passo para testar, configurar a planilha e publicar na Vercel
├── src/
│   ├── main.js                 # Ponto de entrada: inicia configuração, navegação, catálogo, ferramentas e orçamento
│   ├── dados/
│   │   └── catalogo.js         # Lista de produtos, medidas, preços base, kits prontos (combos) e encaixes
│   ├── servicos/
│   │   ├── configuracao.js     # Lê `config.js`, aplica textos na página e valida as cores do tema
│   │   ├── precos.js           # Regras de preço por acabamento e descontos progressivos por quantidade
│   │   ├── estadoLista.js      # Controla os itens da lista de orçamento e salva no `localStorage`
│   │   └── integracoes.js      # Valida telefone, formata texto do WhatsApp e envia o JSON ao Google Sheets
│   ├── componentes/
│   │   ├── ilustracaoProduto.js # Gera os desenhos SVG dos ganchos, barra 40cm e acessórios
│   │   ├── navegacao.js        # Alterna entre Catálogo, Ferramentas e Orçamento (desktop e menu inferior mobile)
│   │   ├── vitrineCatalogo.js  # Renderiza os destaques, busca, filtros de categoria e prateleira de produtos
│   │   ├── fichaProduto.js     # Janela/painel deslizante com detalhes do produto selecionado
│   │   ├── listaGaveta.js      # Gaveta rápida do pedido e barra flutuante no celular
│   │   └── formularioOrcamento.js # Formulário de dados do cliente, validação e modal final do WhatsApp
│   ├── ferramentas/
│   │   ├── painelFerramentas.js    # Controle de abas entre as 3 ferramentas
│   │   ├── reguaTamanhos.js        # Ferramenta 1: Régua visual interativa de 5cm a 30cm
│   │   ├── calculadoraParede.js    # Ferramenta 2: Calculadora de parede/chapa com sugestão de lote
│   │   └── comparadorAcabamentos.js # Ferramenta 3: Comparador de acabamentos, cargas e kits prontos
│   └── estilos/
│       ├── tokens.css          # Variáveis CSS da paleta (Oficina Clara — Petróleo & Terracota) e fontes
│       ├── base.css            # Estilos gerais, cabeçalho, botões, menu inferior mobile e acessibilidade
│       ├── catalogo.css        # Visual dos destaques, busca, lista de produtos e ficha deslizante
│       ├── ferramentas.css     # Visual da régua, calculadora e comparador
│       └── orcamento.css       # Visual da lista do pedido, gaveta, formulário e janela de sucesso
└── tests/                      # Testes automatizados (contratos, catálogo e navegador)
```

---

## Onde alterar cada coisa

| O que você quer mudar | Arquivo para editar | O que procurar no arquivo |
|---|---|---|
| **WhatsApp, nome da empresa, cidade, regiões ou horário** | `config.js` | Campos `nomeEmpresa`, `whatsappNumero`, `cidadeBase`, `regioesAtendidas`, `horarioAtendimento` |
| **Link da planilha Google Sheets** | `config.js` | Campo `googleSheetsWebAppUrl` |
| **Paleta de cores principal** | `config.js` e `src/estilos/tokens.css` | Objeto `tema` em `config.js` (e variáveis `--bg`, `--accent`, etc. em `tokens.css`) |
| **Produtos, preços, tamanhos ou acabamentos** | `src/dados/catalogo.js` | Array `CATALOGO_ANDREXPO.produtos` (`sizes` com `min`/`max`, `finishes`, `packOptions`) |
| **Kits prontos e textos técnicos de encaixe** | `src/dados/catalogo.js` | `CATALOGO_ANDREXPO.combos`, `encaixes` e `acabamentosInfo` |
| **Descontos por lote e diferença de cor** | `src/servicos/precos.js` | `FATOR_ACABAMENTO` e `FATOR_VOLUME` |
| **Desenhos SVG dos ganchos e barra 40cm** | `src/componentes/ilustracaoProduto.js` | Funções de desenho por `mountType` (`slatwall`, `regua`, `barra-pinos`, etc.) |
| **Ferramentas de compra (Régua, Calculadora, Comparador)** | `src/ferramentas/` | `reguaTamanhos.js`, `calculadoraParede.js`, `comparadorAcabamentos.js` |
| **Textos de apresentação ou campos do formulário** | `index.html` | Seções `catalogo`, `ferramentas`, `orcamento` e `#formulario-orcamento` |
| **Mensagem enviada no WhatsApp ou envio da planilha** | `src/servicos/integracoes.js` | Funções de montagem da mensagem e do objeto JSON de orçamento |

> **Dica:** Os valores em `config.js` são aplicados automaticamente ao abrir a página. Você não precisa caçar o número de WhatsApp ou o nome da loja em vários arquivos diferentes.

---

## Como testar localmente no seu computador

### Por que não basta dar dois cliques no `index.html`?

O arquivo `index.html` carrega o código moderno usando `<script type="module" src="src/main.js">`. Por regra de segurança dos navegadores (política de *CORS*), módulos JavaScript (`type="module"`) **só funcionam quando o site é aberto por um endereço `http://` ou `https://`**, e são bloqueados se abertos diretamente como arquivo local (`file:///...`).

Se você abrir pelo endereço `file://`, o próprio site exibirá um aviso discreto no topo lembrando de usar um servidor local.

### Como abrir com um servidor HTTP local (escolha uma opção)

Abra o terminal (PowerShell ou Prompt de Comando) dentro da pasta do projeto e escolha **uma** das opções abaixo:

**Opção 1 — Usando Node.js (recomendado):**
```powershell
npx serve .
```
Depois, abra no navegador o endereço mostrado no terminal (normalmente `http://localhost:3000`).

**Opção 2 — Usando Python:**
```powershell
python -m http.server 8080
```
Depois, acesse `http://localhost:8080` no navegador.

**Opção 3 — Usando o VS Code (sem comando no terminal):**
1. Instale a extensão **Live Server** no VS Code.
2. Clique com o botão direito no arquivo `index.html` e selecione **Open with Live Server**.

---

## Como rodar os testes automatizados

O projeto possui testes em `tests/` para conferir se o catálogo, os cálculos de desconto, a integração de orçamento e a interface no navegador continuam funcionando sem erros após qualquer edição.

Com o **Node.js** instalado, execute na pasta raiz do projeto:

```powershell
node --test tests/*.test.mjs
```

Os testes verificam os arquivos locais de forma isolada (sem enviar dados reais para a planilha do Google Sheets).

---

## Publicação online

Para conferir o passo a passo completo de publicação gratuita na Vercel e ativação da planilha Google Sheets, consulte o arquivo [`COMO-PUBLICAR.md`](./COMO-PUBLICAR.md).
