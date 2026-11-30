-- =====================================================================
-- PayNex Wallet — tabel transaksi (Cash-In / Cash-Out)
-- Jalankan SEKALI di Supabase: Dashboard > SQL Editor > New query > Run
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Perbaiki keamanan tabel dompet
--    Sebelumnya data dompet bisa dibaca TANPA login (RLS belum benar).
--    Hapus semua policy lama, lalu buat policy: user hanya bisa
--    melihat & mengubah dompet miliknya sendiri.
-- ---------------------------------------------------------------------
alter table public.dompet enable row level security;

do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'dompet'
  loop
    execute format('drop policy %I on public.dompet', p.policyname);
  end loop;
end $$;

-- Catatan: kolom dompet."userId" bertipe TEXT, sedangkan auth.uid()
-- bertipe UUID, jadi auth.uid() perlu diubah ke text (::text).
create policy "dompet: lihat milik sendiri" on public.dompet
  for select to authenticated using (auth.uid()::text = "userId");

create policy "dompet: tambah milik sendiri" on public.dompet
  for insert to authenticated with check (auth.uid()::text = "userId");

create policy "dompet: ubah milik sendiri" on public.dompet
  for update to authenticated
  using (auth.uid()::text = "userId") with check (auth.uid()::text = "userId");

create policy "dompet: hapus milik sendiri" on public.dompet
  for delete to authenticated using (auth.uid()::text = "userId");


-- ---------------------------------------------------------------------
-- 2. Tabel transaksi
--    type   : 'in'  = Cash-In (uang masuk)
--             'out' = Cash-Out (uang keluar)
--    amount : nominal transaksi
--    fee    : biaya transaksi (Cash-Out = 2500, Cash-In = 0)
-- ---------------------------------------------------------------------
create table if not exists public.transaksi (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  "userId"    uuid   not null default auth.uid()
              references auth.users (id) on delete cascade,
  "dompetId"  bigint not null
              references public.dompet (id) on delete cascade,
  type        text   not null check (type in ('in', 'out')),
  amount      bigint not null check (amount > 0),
  fee         bigint not null default 0 check (fee >= 0),
  category    text   not null,
  note        text
);

create index if not exists transaksi_user_created_idx
  on public.transaksi ("userId", created_at desc);

alter table public.transaksi enable row level security;

drop policy if exists "transaksi: lihat milik sendiri" on public.transaksi;
drop policy if exists "transaksi: tambah milik sendiri" on public.transaksi;

create policy "transaksi: lihat milik sendiri" on public.transaksi
  for select to authenticated using (auth.uid() = "userId");

create policy "transaksi: tambah milik sendiri" on public.transaksi
  for insert to authenticated with check (auth.uid() = "userId");

-- Sengaja TIDAK ada policy update/delete:
-- riwayat transaksi tidak boleh diubah agar saldo tetap konsisten.


-- ---------------------------------------------------------------------
-- 3. Trigger: saldo dompet otomatis berubah setiap ada transaksi baru
--    Cash-In  -> balance + amount
--    Cash-Out -> balance - (amount + fee), ditolak jika saldo kurang
--    Jika ditolak, insert transaksi ikut dibatalkan (rollback).
-- ---------------------------------------------------------------------
create or replace function public.terapkan_transaksi()
returns trigger
language plpgsql
as $$
declare
  saldo_baru numeric;
begin
  if new.type = 'in' then
    update public.dompet
       set balance = balance + new.amount, updated_at = now()
     where id = new."dompetId" and "userId" = new."userId"::text
    returning balance into saldo_baru;
  else
    update public.dompet
       set balance = balance - (new.amount + new.fee), updated_at = now()
     where id = new."dompetId" and "userId" = new."userId"::text
    returning balance into saldo_baru;
  end if;

  if saldo_baru is null then
    raise exception 'Dompet tidak ditemukan';
  end if;

  if saldo_baru < 0 then
    raise exception 'Saldo dompet tidak mencukupi';
  end if;

  return new;
end;
$$;

drop trigger if exists transaksi_terapkan on public.transaksi;
create trigger transaksi_terapkan
  after insert on public.transaksi
  for each row execute function public.terapkan_transaksi();
