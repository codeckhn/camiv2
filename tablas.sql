create table if not exists entrenamientos (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  fecha date not null, km numeric not null, kcal numeric not null, segundos int not null);
create table if not exists pesos (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  fecha date not null, kg numeric not null check (kg between 20 and 350),
  primary key (user_id, fecha));
create table if not exists rutas (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  puntos jsonb not null, hecho numeric not null default 0);

create table if not exists recordatorios (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  hora time not null, zona text not null, sub jsonb not null, ultimo date);
alter table recordatorios enable row level security;
alter table entrenamientos enable row level security;
alter table pesos enable row level security;
alter table rutas enable row level security;
drop policy if exists propio on entrenamientos;
create policy propio on entrenamientos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists propio on pesos;
create policy propio on pesos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists propio on rutas;
create policy propio on rutas for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists propio on recordatorios;
create policy propio on recordatorios for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
