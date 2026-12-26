-- Cole tudo no Supabase em: SQL Editor > New query > Run.

create table public.donos (
  usuario_id uuid primary key references auth.users (id) on delete cascade
);

create table public.precos (
  produto_id text not null,
  medida text not null,
  preco numeric(10, 2) not null check (preco > 0),
  primary key (produto_id, medida)
);

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  codigo text not null check (char_length(codigo) between 4 and 12),
  criado_em timestamptz not null default now(),
  nome text not null check (char_length(nome) between 2 and 80),
  whatsapp text not null check (whatsapp ~ '^[0-9]{10,11}$'),
  cidade text not null default '' check (char_length(cidade) <= 80),
  itens jsonb not null check (
    jsonb_typeof(itens) = 'array'
    and jsonb_array_length(itens) between 1 and 50
    and pg_column_size(itens) < 20000
  ),
  total numeric(12, 2) not null check (total >= 0),
  situacao text not null default 'novo' check (situacao in ('novo', 'respondido', 'fechado'))
);

create index pedidos_por_data on public.pedidos (criado_em desc);

create function public.eh_dono() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.donos where usuario_id = (select auth.uid())) $$;

-- As regras abaixo chamam esta função em nome de quem entrou no painel.
revoke all on function public.eh_dono() from public, anon;
grant execute on function public.eh_dono() to authenticated;

alter table public.donos enable row level security;
alter table public.precos enable row level security;
alter table public.pedidos enable row level security;

revoke all on public.donos, public.precos, public.pedidos from anon, authenticated;

grant select on public.precos to anon, authenticated;
grant insert, update on public.precos to authenticated;
-- Só estas colunas: o visitante não escolhe a data nem a situação do pedido.
grant insert (codigo, nome, whatsapp, cidade, itens, total) on public.pedidos to anon, authenticated;
grant select, delete, update (situacao) on public.pedidos to authenticated;

create policy "todos leem precos" on public.precos for select using (true);
create policy "dono cria precos" on public.precos for insert to authenticated with check (public.eh_dono());
create policy "dono muda precos" on public.precos for update to authenticated
  using (public.eh_dono()) with check (public.eh_dono());

create policy "todos criam pedido" on public.pedidos for insert to anon, authenticated with check (true);
create policy "dono le pedidos" on public.pedidos for select to authenticated using (public.eh_dono());
create policy "dono muda pedidos" on public.pedidos for update to authenticated
  using (public.eh_dono()) with check (public.eh_dono());
create policy "dono remove pedidos" on public.pedidos for delete to authenticated using (public.eh_dono());

-- Depois de criar o usuário do dono em Authentication > Users, rode com o e-mail dele:
-- insert into public.donos select id from auth.users where email = 'EMAIL_DO_DONO';
