// ============================================================================
// CONFIGURAÇÃO RÁPIDA DO SITE ANDREXPO
// ----------------------------------------------------------------------------
// Edite este arquivo para atualizar o nome da loja, número do WhatsApp,
// link da planilha Google Sheets, textos de atendimento e cores do tema.
// Não é necessário alterar nenhum outro arquivo para mudar essas informações.
// ============================================================================

window.SITE_CONFIG = {
  // 1. Identidade da empresa (exibida no cabeçalho, rodapé e mensagem do WhatsApp)
  nomeEmpresa: "Andrexpo",
  subtituloMarca: "Ganchos e Expositores • Itaquera, SP",

  // 2. Número do WhatsApp de atendimento (apenas dígitos: 55 + DDD + número)
  whatsappNumero: "5511982051563",

  // 3. URL do Web App do Google Apps Script (integração automática com o Google Sheets)
  // Deixe vazio ("") caso queira usar apenas o envio pelo WhatsApp.
  googleSheetsWebAppUrl:
    "https://script.google.com/macros/s/AKfycbwyGp2ANBCBOVKBuOWIyfczEObWhw-4XJKT4H8RawnGVqCKaI3yY_07PISkeLneCEvL/exec",

  // 4. Localização, regiões de atendimento e horário comercial
  cidadeBase: "Itaquera — São Paulo, SP",
  regioesAtendidas:
    "Itaquera, Zona Leste, Centro de SP, Grande São Paulo e Litoral (Santos e região)",
  horarioAtendimento: "Segunda a Sábado, das 08h às 18h",

  // 5. Paleta de cores "Oficina Clara — Petróleo & Terracota"
  // Aceita códigos hexadecimais válidos (#RGB, #RRGGBB ou #RRGGBBAA).
  tema: {
    bg: "#F6F4EF",            // Fundo geral da página (areia quente clara)
    surface: "#FFFFFF",       // Fundo de cartões, cabeçalho, barras e folhas
    surfaceMuted: "#ECE8DF",  // Fundo suave para chips inativos e faixas auxiliares
    surfaceStage: "#F9F8F4",  // Palco claro das ilustrações técnicas de produto
    ink: "#18181B",           // Cor principal de títulos e textos (grafite)
    inkSecondary: "#52525B",  // Cor de descrições e textos secundários
    inkTertiary: "#71717A",   // Cor de rótulos discretos e metadados
    line: "#E2DDD3",          // Cor de bordas e linhas divisórias
    accent: "#0F766E",        // Verde Petróleo Profundo (botões e seleção ativa)
    accentHover: "#115E59",   // Verde Petróleo escuro ao passar o mouse
    accentSoft: "#E6F4F1",    // Fundo suave para destaques e seleções ativas
    accentText: "#115E59",    // Cor de texto sobre fundos accentSoft
    amber: "#C2410C",         // Terracota Industrial (selos de atacado e alertas)
    amberSoft: "#FFEDD5",     // Fundo suave para selos de desconto e dicas
    whatsapp: "#15803D",      // Verde oficial de ação final do WhatsApp
    whatsappHover: "#166534", // Verde escuro no hover do botão WhatsApp
  },
};
