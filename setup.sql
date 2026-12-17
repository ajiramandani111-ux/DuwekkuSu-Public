-- Jalankan satu kali di SQL Editor proyek DuwekkuSu.
begin;
create table public.buku (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 nama text not null check (length(trim(nama)) between 1 and 28),
 dibuat timestamptz not null default now(),
 unique(user_id,nama),
 unique(user_id,id)
);
create table public.transaksi (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid(),
 buku_id uuid not null,
 nama text not null check (length(trim(nama)) between 1 and 70),
 tanggal date not null default (now() at time zone 'Asia/Jakarta')::date,
 jenis text not null check(jenis in ('pemasukan','pengeluaran')),
 nominal bigint not null check (nominal between 1 and 9999999999999),
 kategori text not null,
 sumber text not null default 'web',
 dibuat timestamptz not null default now(),
 foreign key(user_id,buku_id) references public.buku(user_id,id) on delete cascade,
 check(kategori='Lainnya' or
 (jenis='pemasukan' and kategori in ('Gaji','Freelance','Hadiah','Bonus/Lainnya')) or
 (jenis='pengeluaran' and kategori in ('Makanan','Transportasi','Belanja','Hiburan','Tagihan','Makanan & Minuman','Tagihan & Utilitas','Tempat Tinggal','Kesehatan','Pendidikan','Tabungan & Investasi','Pengeluaran Lain-lain')))
);
create index transaksi_pemilik on public.transaksi(user_id,buku_id,tanggal desc);
alter table public.buku enable row level security;
alter table public.transaksi enable row level security;
revoke all on public.buku, public.transaksi from public, anon, authenticated;
grant select,insert on public.buku to authenticated;
grant select,insert,update,delete on public.transaksi to authenticated;
create policy buku_sendiri on public.buku for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy transaksi_sendiri on public.transaksi for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
alter publication supabase_realtime add table public.buku, public.transaksi;
commit;
