-- AguaYa: abastecimiento de agua por camión cisterna
-- Modelo: pedido con pago adelantado -> validación -> programación por ruta -> entrega
create extension if not exists pgcrypto with schema extensions;

create table public.usuarios (
  id uuid primary key default gen_random_uuid(),
  rol text not null check (rol in ('poblador','distribuidor')),
  nombre text not null,
  telefono text not null unique check (telefono ~ '^9[0-9]{8}$'),
  pin_hash text not null,
  direccion text,
  referencia text,
  lat double precision,
  lng double precision,
  creado_en timestamptz not null default now()
);

create table public.sesiones (
  token uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.usuarios(id) on delete cascade,
  expira_en timestamptz not null default now() + interval '30 days'
);
create index on public.sesiones(usuario_id);

-- Tarifas y configuración del distribuidor (fila única)
create table public.config (
  id int primary key default 1 check (id = 1),
  precio_cilindro numeric(10,2) not null default 8.00,
  litros_por_cilindro int not null default 200,
  precio_limpieza numeric(10,2) not null default 5.00,
  pedido_minimo_cilindros int not null default 1,
  base_nombre text not null default 'Base del camión',
  base_lat double precision not null default -12.2080,
  base_lng double precision not null default -76.9360,
  yape_numero text not null default '999000000',
  actualizado_en timestamptz not null default now()
);
insert into public.config default values;

create table public.pedidos (
  id bigint generated always as identity primary key,
  poblador_id uuid not null references public.usuarios(id),
  cilindros int not null check (cilindros between 1 and 50),
  litros int not null,
  limpieza boolean not null default false,
  cilindros_limpieza int not null default 0,
  precio_cilindro numeric(10,2) not null,
  precio_limpieza numeric(10,2) not null,
  monto_agua numeric(10,2) not null,
  monto_limpieza numeric(10,2) not null,
  total numeric(10,2) not null,
  metodo_pago text not null check (metodo_pago in ('yape','plin','transferencia')),
  codigo_operacion text not null,
  estado text not null default 'por_validar'
    check (estado in ('por_validar','confirmado','programado','entregado','rechazado','cancelado')),
  motivo_rechazo text,
  direccion text, referencia text,
  lat double precision, lng double precision,
  fecha_programada date,
  orden_ruta int,
  estado_cilindro text check (estado_cilindro in ('limpio','aceptable','sucio')),
  observacion_entrega text,
  creado_en timestamptz not null default now(),
  validado_en timestamptz,
  entregado_en timestamptz
);
create index on public.pedidos(estado);
create index on public.pedidos(poblador_id);
create index on public.pedidos(fecha_programada);

-- Historial para trazabilidad
create table public.pedido_eventos (
  id bigint generated always as identity primary key,
  pedido_id bigint not null references public.pedidos(id) on delete cascade,
  estado text not null,
  detalle text,
  usuario_id uuid references public.usuarios(id),
  creado_en timestamptz not null default now()
);
create index on public.pedido_eventos(pedido_id);
create index on public.pedido_eventos(usuario_id);

-- Seguridad: nadie accede directo a las tablas; todo pasa por funciones RPC
alter table public.usuarios enable row level security;
alter table public.sesiones enable row level security;
alter table public.config enable row level security;
alter table public.pedidos enable row level security;
alter table public.pedido_eventos enable row level security;
revoke all on public.usuarios, public.sesiones, public.config, public.pedidos, public.pedido_eventos from anon, authenticated;
