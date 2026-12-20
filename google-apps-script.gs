/**
 * GOOGLE APPS SCRIPT — INTEGRAÇÃO SITE -> PLANILHA "Orçamentos - Montagem de Lojas SP"
 *
 * COMO ATIVAR (2 minutos):
 * 1. Abra sua planilha:
 *    https://docs.google.com/spreadsheets/d/1OMFX9q8n9IU8XnffA788YA5pgDD4JWsb8AqrlUubrsQ/edit
 * 2. No menu superior, clique em: Extensões -> Apps Script
 * 3. Apague o código padrão, cole TODO este arquivo e clique em Salvar (Ctrl + S).
 * 4. Clique em "Implantar" (Deploy) -> "Nova implantação" (New deployment).
 * 5. Tipo: "App da Web" (Web app)
 *    - Executar como: Eu (seu e-mail)
 *    - Quem pode acessar: Qualquer pessoa (Anyone)
 * 6. Clique em "Implantar", autorize o acesso e COPIE a URL gerada.
 * 7. Cole essa URL em config.js no campo `googleSheetsWebAppUrl`.
 */

const SPREADSHEET_ID = "1OMFX9q8n9IU8XnffA788YA5pgDD4JWsb8AqrlUubrsQ";
const SHEET_NAME = "Orcamentos";

function doPost(e) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      throw new Error("Aba '" + SHEET_NAME + "' não encontrada.");
    }

    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    const data = JSON.parse(raw);

    const dataHora = Utilities.formatDate(
      new Date(),
      "America/Sao_Paulo",
      "dd/MM/yyyy HH:mm"
    );

    const row = [
      dataHora,
      data.nome || "",
      data.whatsapp || "",
      data.cidade || "",
      data.segmento || "",
      data.tipoServico || "",
      data.itensResumo || "",
      data.observacoes || "",
      Number(data.totalItens || 0),
      "Novo",
      ""
    ];

    sheet.appendRow(row);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, message: "Orçamento registrado com sucesso!" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, status: "API de Orçamentos ativa" }))
    .setMimeType(ContentService.MimeType.JSON);
}
