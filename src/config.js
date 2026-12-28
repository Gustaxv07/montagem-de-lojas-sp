export const CONFIG = {
  nomeLoja: "Andrexpo",
  whatsapp: "5511982051563",
  cidade: "Itaquera, São Paulo",
  horario: "Segunda a sábado, das 8h às 18h",

  // A lei pede estes dados à vista em site que vende (Decreto 7.962/2013, art. 2º).
  // O que ficar vazio não aparece no site.
  vendedor: {
    nome: "", // nome completo ou razão social
    documento: "", // CNPJ ou, se não tiver, CPF. Exemplo: "CNPJ 00.000.000/0001-00"
    endereco: "",
    email: "",
  },

  // Supabase > Project Settings > API Keys. A chave "publishable" é pública por natureza:
  // quem protege os dados são as regras em supabase/esquema.sql.
  supabaseUrl: "https://gttsqhpfigzilvulcdsw.supabase.co",
  supabaseChavePublica: "sb_publishable_r7n--WhEgNRbyvxqs2jUeA_C_JDEWjW",
};
