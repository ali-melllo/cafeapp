-- Run once in the Supabase SQL editor.
-- 1) FK errors: users created before the trigger existed have no profile row
insert into public.profiles (id, phone)
select id, case when exists (select 1 from public.profiles p where p.phone = coalesce(u.raw_user_meta_data->>'phone', u.phone))
  then null else coalesce(u.raw_user_meta_data->>'phone', u.phone) end
from auth.users u on conflict (id) do nothing;
drop trigger if exists trg_new_auth_user on auth.users;
create trigger trg_new_auth_user after insert on auth.users for each row execute function public.handle_new_auth_user();

-- 2) Wallet: balance = sum of the ledger; clients can read only
create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null check (amount <> 0),
  note text,
  order_id uuid unique references public.orders(id),
  created_at timestamptz not null default now()
);
alter table public.wallet_transactions enable row level security;
drop policy if exists "wallet read" on public.wallet_transactions;
create policy "wallet read" on public.wallet_transactions for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "wallet admin credit" on public.wallet_transactions;
create policy "wallet admin credit" on public.wallet_transactions for insert with check (public.is_admin());

create or replace function public.pay_with_wallet(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  perform 1 from profiles where id = auth.uid() for update; -- stops double spending
  select * into o from orders where id = p_order and user_id = auth.uid() and status = 'pending';
  if not found or o.total <= 0 then raise exception 'سفارش قابل پرداخت نیست'; end if;
  if (select coalesce(sum(amount),0) from wallet_transactions where user_id = auth.uid()) < o.total
    then raise exception 'موجودی کافی نیست'; end if;
  insert into wallet_transactions (user_id, amount, note, order_id) values (auth.uid(), -o.total, 'پرداخت سفارش', o.id);
end $$;

-- 3) Notifications for order status and wallet changes
create or replace function public.notify_event() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'orders' then
    insert into notifications (user_id, title, body, url) values (new.user_id, 'وضعیت سفارش تغییر کرد', new.status, '/profile');
  else
    insert into notifications (user_id, title, body, url) values (new.user_id, 'کیف پول', new.note, '/wallet');
  end if;
  return new;
end $$;
drop trigger if exists trg_order_notify on public.orders;
create trigger trg_order_notify after update of status on public.orders for each row
  when (old.status is distinct from new.status) execute function public.notify_event();
drop trigger if exists trg_wallet_notify on public.wallet_transactions;
create trigger trg_wallet_notify after insert on public.wallet_transactions for each row execute function public.notify_event();
