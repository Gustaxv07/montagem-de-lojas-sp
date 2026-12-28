-- Mais proteção para os pedidos. Rode uma vez, no SQL Editor. Não apaga nem muda nenhum dado.

create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

-- Fora do "public" a função deixa de ser um endereço da API. As regras de acesso continuam usando a mesma função.
alter function public.eh_dono() set schema privado;

create function privado.conferir_pedido() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- Um item malformado travaria a lista inteira no painel do dono.
  if exists (
    select 1 from jsonb_array_elements(new.itens) as i(item)
    where case
      when jsonb_typeof(item) <> 'object' then true
      when jsonb_typeof(item -> 'nome') is distinct from 'string'
        or jsonb_typeof(item -> 'medida') is distinct from 'string'
        or jsonb_typeof(item -> 'cor') is distinct from 'string'
        or jsonb_typeof(item -> 'quantidade') is distinct from 'number'
        or jsonb_typeof(item -> 'total') is distinct from 'number' then true
      else char_length(item ->> 'nome') not between 1 and 80
        or char_length(item ->> 'medida') > 40
        or char_length(item ->> 'cor') > 40
        or (item ->> 'quantidade')::numeric not between 1 and 10000
        or (item ->> 'quantidade')::numeric % 1 <> 0
        or (item ->> 'total')::numeric < 0
    end
  ) then
    raise exception 'Item de pedido inválido' using errcode = '23514';
  end if;

  if abs(new.total - (select sum((item ->> 'total')::numeric) from jsonb_array_elements(new.itens) as i(item))) > 0.05 then
    raise exception 'O total não bate com os itens' using errcode = '23514';
  end if;

  -- Freio contra robô. O cliente barrado aqui ainda manda o pedido pelo WhatsApp.
  perform pg_advisory_xact_lock(hashtext('pedidos'));
  if (select count(*) from public.pedidos where whatsapp = new.whatsapp and criado_em > now() - interval '1 hour') >= 5
    or (select count(*) from public.pedidos where criado_em > now() - interval '1 hour') >= 60 then
    raise exception 'Muitos pedidos em pouco tempo' using errcode = '54000';
  end if;
  return new;
end $$;

revoke all on function privado.conferir_pedido() from public, anon, authenticated;

create trigger conferir_pedido before insert on public.pedidos
  for each row execute function privado.conferir_pedido();
