# Como publicar

## 1. Ligar o banco (uma vez só)

Sem o banco o site funciona e o pedido vai pelo WhatsApp, mas o painel fica desligado.

1. Crie uma conta e um projeto em https://supabase.com (região São Paulo).
2. Em **SQL Editor**, cole todo o arquivo `supabase/esquema.sql` e clique em **Run**.
   Depois faça o mesmo com `supabase/2026-12-27-seguranca.sql`.
3. Em **Authentication > Users**, crie o usuário do dono com e-mail e senha.
4. No **SQL Editor**, rode a última linha do arquivo, sem os `--`, com o e-mail dele.
5. Em **Authentication**, desligue o cadastro de novos usuários.
6. Copie a URL do projeto e a chave **publishable** para `src/config.js`.
   Nunca use a chave **secret** (ou `service_role`) no site: ela dá acesso total ao banco.

## 2. Dados do vendedor

Preencha `vendedor` em `src/config.js`: nome, CNPJ ou CPF, endereço e e-mail. A lei pede esses dados à vista em
site que vende ([Decreto 7.962/2013](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm), art. 2º).
Eles aparecem no fim da página inicial, em Privacidade e em Termos e trocas.

## 3. Colocar no ar

A Vercel publica sozinha o que entra na branch `main` do GitHub.

## 4. No celular do dono

Abra `/painel.html` no endereço do site, entre e use **Adicionar à tela inicial**.
