-- قاعدة بيانات صيدلية السلاق على سوبابيس
-- بتنحط مرة وحدة: من لوحة سوبابيس افتح SQL Editor والصق هذا الملف كامل واضغط Run.

-- كل سجلات البرنامج (أصناف، دفعات، حركات مخزون، مبيعات، مشتريات، موردين، زبائن، مصاريف، إغلاقات...)
create table if not exists public.records (
  id         text primary key,
  kind       text not null,
  data       jsonb not null,
  up         bigint not null default 0,
  deleted    boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists records_updated_idx on public.records (updated_at);
create index if not exists records_kind_idx on public.records (kind);

-- وقت السيرفر بيتحدث مع كل تعديل، والتعديل الأقدم ما بيكتب فوق الأحدث
create or replace function public.records_touch() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.up < old.up then
    return old;
  end if;
  new.updated_at := clock_timestamp();
  return new;
end $$;
drop trigger if exists records_touch on public.records;
create trigger records_touch before insert or update on public.records
  for each row execute function public.records_touch();

-- بس حسابات الصيدلية بتقدر تقرأ وتكتب. أي حساب ثاني ينعمل (حتى لو حدا سجّل من برّا) ما بيشوف إشي.
-- حسابات الصيدلية: كل الحسابات الموجودة وقت ما تشغّل هالملف (اعمل حساب الصيدلية قبل).
create table if not exists public.staff (email text primary key);
alter table public.staff enable row level security;
insert into public.staff(email) select lower(email) from auth.users where email is not null on conflict do nothing;
create or replace function public.is_staff() returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where email = lower(auth.jwt()->>'email'))
$$;
revoke all on function public.is_staff() from public;
grant execute on function public.is_staff() to authenticated;

alter table public.records enable row level security;
drop policy if exists "pharmacy staff" on public.records;
create policy "pharmacy staff" on public.records
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- للموقع: أسماء الأصناف وأسعارها وإذا متوفرة، بدون أسعار الشراء ولا أي بيانات ثانية
-- السعر هو سعر أول وحدة بنبيعها، والجملة القصيرة من «تفاصيل إضافية» بنموذج الصنف
drop view if exists public.website_products;
create view public.website_products as
select
  p.id,
  p.data->>'name'                    as name,
  p.data->>'type'                    as type,
  (p.data->>'cat')::int              as category,
  coalesce(p.data->>'webNote','')    as note,
  coalesce((p.data->>'rx')::boolean, false) as rx,
  su.price,
  su.unit,
  coalesce((select sum((m.data->>'qty')::numeric)
            from public.records m
            where m.kind = 'mv' and not m.deleted and m.data->>'pid' = p.id), 0) > 0 as in_stock
from public.records p
left join lateral (
  select (u->>'price')::numeric as price, u->>'n' as unit
  from jsonb_array_elements(p.data->'units') with ordinality as x(u, i)
  where coalesce((u->>'sell')::boolean, true)
  order by i limit 1
) su on true
where p.kind = 'product' and not p.deleted
  and coalesce((p.data->>'active')::boolean, true)
  and coalesce((p.data->>'web')::boolean, true);
grant select on public.website_products to anon;
