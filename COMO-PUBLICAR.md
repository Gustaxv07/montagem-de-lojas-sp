# Como publicar

## 1. Ligar o banco (uma vez só)

Sem o banco o site funciona e o pedido vai pelo WhatsApp, mas o painel fica desligado.

1. Crie uma conta e um projeto em https://supabase.com (região São Paulo).
2. Em **SQL Editor**, cole todo o arquivo `supabase/esquema.sql` e clique em **Run**.
3. Em **Authentication > Users**, crie o usuário do dono com e-mail e senha.
4. No **SQL Editor**, rode a última linha do arquivo, sem os `--`, com o e-mail dele.
5. Em **Authentication**, desligue o cadastro de novos usuários.
6. Copie a URL do projeto e a chave **publishable** para `src/config.js`.
   Nunca use a chave **secret** (ou `service_role`) no site: ela dá acesso total ao banco.

## 2. Colocar no ar

A Vercel publica sozinha o que entra na branch `main` do GitHub.

## 3. No celular do dono

Abra `/painel.html` no endereço do site, entre e use **Adicionar à tela inicial**.
