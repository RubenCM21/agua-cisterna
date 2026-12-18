-- Ajuste a los requisitos: pedido en LITROS con precio por litro, limpieza como MONTO FIJO,
-- y el distribuidor asigna FECHA y HORA al aceptar el pedido.

-- ===== Tarifas =====
alter table public.config
  add column precio_litro numeric(10,4) not null default 0.04,
  add column monto_limpieza numeric(10,2) not null default 15.00,
  add column litros_minimo int not null default 100,
  add column litros_maximo int not null default 10000;
alter table public.config
  drop column precio_cilindro, drop column litros_por_cilindro,
  drop column precio_limpieza, drop column pedido_minimo_cilindros;

-- ===== Pedidos =====
drop function if exists public.crear_pedido(uuid,int,boolean,text,text);
drop function if exists public.actualizar_config(uuid,numeric,int,numeric,text,double precision,double precision,text);
drop function if exists public.validar_pedido(uuid,bigint,boolean,text);

alter table public.pedidos add column precio_litro numeric(10,4), add column hora_programada time;
update public.pedidos set precio_litro = round(precio_cilindro / 200.0, 4);
alter table public.pedidos alter column precio_litro set not null;
alter table public.pedidos drop column cilindros, drop column cilindros_limpieza, drop column precio_cilindro;
alter table public.pedidos add constraint pedidos_litros_check check (litros > 0);
comment on column public.pedidos.precio_limpieza is 'Monto fijo de limpieza vigente al crear el pedido';
comment on column public.pedidos.fecha_programada is 'Fecha de atención asignada por el distribuidor al aceptar';
comment on column public.pedidos.hora_programada is 'Hora de atención asignada por el distribuidor al aceptar';
comment on column public.pedidos.orden_ruta is 'Orden de visita dentro de la ruta del día';

create or replace function public.actualizar_config(p_token uuid, p_precio_litro numeric, p_monto_limpieza numeric,
  p_base_nombre text, p_base_lat double precision, p_base_lng double precision, p_yape_numero text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public._distribuidor(p_token);
  if p_precio_litro is null or p_precio_litro <= 0 then raise exception 'El precio por litro debe ser mayor a cero.'; end if;
  if p_monto_limpieza is null or p_monto_limpieza < 0 then raise exception 'El monto de limpieza no puede ser negativo.'; end if;
  update public.config set precio_litro = p_precio_litro, monto_limpieza = p_monto_limpieza,
    base_nombre = coalesce(nullif(trim(p_base_nombre),''), base_nombre),
    base_lat = coalesce(p_base_lat, base_lat), base_lng = coalesce(p_base_lng, base_lng),
    yape_numero = coalesce(nullif(trim(p_yape_numero),''), yape_numero), actualizado_en = now()
   where id = 1;
  return public.obtener_config();
end $$;

create or replace function public.crear_pedido(p_token uuid, p_litros int, p_limpieza boolean,
  p_metodo_pago text, p_codigo_operacion text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u public.usuarios := public._usuario(p_token); c public.config; p public.pedidos;
  m_agua numeric; m_limp numeric;
begin
  if u.rol <> 'poblador' then raise exception 'Solo los pobladores hacen pedidos.'; end if;
  if u.lat is null then raise exception 'Primero marca tu vivienda en el mapa.'; end if;
  select * into c from public.config where id = 1;
  if p_litros is null or p_litros < c.litros_minimo or p_litros > c.litros_maximo then
    raise exception 'Pide entre % y % litros.', c.litros_minimo, c.litros_maximo; end if;
  if coalesce(trim(p_codigo_operacion),'') = '' then raise exception 'Escribe el número de operación de tu pago.'; end if;
  if exists (select 1 from public.pedidos where poblador_id = u.id and estado in ('por_validar','confirmado','programado')) then
    raise exception 'Ya tienes un pedido en curso. Espera a que llegue o cancélalo.'; end if;
  m_agua := round(p_litros * c.precio_litro, 2);
  m_limp := case when p_limpieza then c.monto_limpieza else 0 end;
  insert into public.pedidos(poblador_id,litros,limpieza,precio_litro,precio_limpieza,
     monto_agua,monto_limpieza,total,metodo_pago,codigo_operacion,direccion,referencia,lat,lng)
  values (u.id,p_litros,coalesce(p_limpieza,false),c.precio_litro,c.monto_limpieza,
     m_agua,m_limp,m_agua+m_limp,p_metodo_pago,trim(p_codigo_operacion),u.direccion,u.referencia,u.lat,u.lng)
  returning * into p;
  perform public._evento(p.id,'por_validar','Pedido registrado y pago enviado',u.id);
  return to_jsonb(p);
end $$;

-- Aceptar = asignar fecha y hora de atención. Rechazar = indicar motivo.
create or replace function public.validar_pedido(p_token uuid, p_id bigint, p_aprobar boolean,
  p_motivo text default null, p_fecha date default null, p_hora time default null)
returns void language plpgsql security definer set search_path = '' as $$
declare d public.usuarios := public._distribuidor(p_token);
begin
  if p_aprobar then
    if p_fecha is null or p_hora is null then raise exception 'Asigna la fecha y la hora de atención.'; end if;
    if p_fecha < (now() at time zone 'America/Lima')::date then raise exception 'La fecha de atención no puede ser pasada.'; end if;
    update public.pedidos set estado = 'confirmado', validado_en = now(), fecha_programada = p_fecha, hora_programada = p_hora, orden_ruta = null
     where id = p_id and estado = 'por_validar';
  else
    if coalesce(trim(p_motivo),'') = '' then raise exception 'Indica el motivo del rechazo.'; end if;
    update public.pedidos set estado = 'rechazado', motivo_rechazo = trim(p_motivo), validado_en = now() where id = p_id and estado = 'por_validar';
  end if;
  if not found then raise exception 'El pedido ya no está pendiente de validación.'; end if;
  perform public._evento(p_id, case when p_aprobar then 'confirmado' else 'rechazado' end,
    case when p_aprobar then 'Pago verificado. Atención: ' || to_char(p_fecha,'DD/MM/YYYY') || ' a las ' || to_char(p_hora,'HH24:MI')
         else 'Rechazado: ' || trim(p_motivo) end, d.id);
end $$;

-- Guarda el orden de visita de los pedidos aceptados para esa fecha.
create or replace function public.programar_ruta(p_token uuid, p_fecha date, p_ids bigint[])
returns void language plpgsql security definer set search_path = '' as $$
declare d public.usuarios := public._distribuidor(p_token); i int;
begin
  if p_fecha is null then raise exception 'Elige la fecha de la ruta.'; end if;
  if coalesce(array_length(p_ids,1),0) = 0 then raise exception 'No hay pedidos para ordenar.'; end if;
  for i in 1..array_length(p_ids,1) loop
    update public.pedidos set estado = 'programado', orden_ruta = i
     where id = p_ids[i] and estado in ('confirmado','programado') and fecha_programada = p_fecha;
    if found then
      perform public._evento(p_ids[i],'programado','Incluido en la ruta del ' || to_char(p_fecha,'DD/MM/YYYY') || ', parada #' || i, d.id);
    end if;
  end loop;
end $$;

create or replace function public.marcar_entregado(p_token uuid, p_id bigint, p_estado_cilindro text, p_observacion text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare d public.usuarios := public._distribuidor(p_token);
begin
  update public.pedidos set estado = 'entregado', entregado_en = now(), estado_cilindro = p_estado_cilindro,
     observacion_entrega = nullif(trim(p_observacion),'')
   where id = p_id and estado in ('confirmado','programado');
  if not found then raise exception 'Este pedido no se puede marcar como entregado.'; end if;
  perform public._evento(p_id,'entregado','Entregado. Estado del cilindro: ' || p_estado_cilindro, d.id);
end $$;

create or replace function public.reporte(p_token uuid, p_desde date, p_hasta date)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  perform public._distribuidor(p_token);
  with base as (
    select p.*, u.nombre as poblador, u.telefono from public.pedidos p join public.usuarios u on u.id = p.poblador_id
     where (p.creado_en at time zone 'America/Lima')::date between p_desde and p_hasta
  ), ent as (select * from base where estado = 'entregado')
  select jsonb_build_object(
    'desde', p_desde, 'hasta', p_hasta,
    'pedidos_total', (select count(*) from base),
    'por_estado', (select coalesce(jsonb_object_agg(estado, n), '{}'::jsonb) from (select estado, count(*) n from base group by estado) x),
    'entregados', (select count(*) from ent),
    'litros_entregados', (select coalesce(sum(litros),0) from ent),
    'litros_pendientes', (select coalesce(sum(litros),0) from base where estado in ('confirmado','programado')),
    'limpiezas', (select count(*) from ent where limpieza),
    'facturado_agua', (select coalesce(sum(monto_agua),0) from ent),
    'facturado_limpieza', (select coalesce(sum(monto_limpieza),0) from ent),
    'facturado_total', (select coalesce(sum(total),0) from ent),
    'ticket_promedio', (select coalesce(round(avg(total),2),0) from ent),
    'cobrado_por_entregar', (select coalesce(sum(total),0) from base where estado in ('confirmado','programado')),
    'tasa_rechazo', (select case when count(*) filter (where estado <> 'por_validar' and estado <> 'cancelado') = 0 then 0
                       else round(100.0 * count(*) filter (where estado = 'rechazado') / count(*) filter (where estado <> 'por_validar' and estado <> 'cancelado'), 1) end from base),
    'higiene', (select coalesce(jsonb_object_agg(estado_cilindro, n), '{}'::jsonb) from (select estado_cilindro, count(*) n from ent where estado_cilindro is not null group by 1) h),
    'por_dia', (select coalesce(jsonb_agg(jsonb_build_object('dia',dia,'pedidos',n,'litros',l,'total',t) order by dia), '[]'::jsonb)
                  from (select (entregado_en at time zone 'America/Lima')::date dia, count(*) n, sum(litros) l, sum(total) t from ent group by 1) d),
    'detalle', (select coalesce(jsonb_agg(jsonb_build_object('id',id,'fecha',creado_en,'poblador',poblador,'telefono',telefono,
                  'direccion',direccion,'litros',litros,'limpieza',limpieza,'total',total,'estado',estado,
                  'fecha_programada',fecha_programada,'hora_programada',to_char(hora_programada,'HH24:MI'),
                  'estado_cilindro',estado_cilindro,'metodo_pago',metodo_pago,'codigo_operacion',codigo_operacion) order by creado_en), '[]'::jsonb) from base)
  ) into r;
  return r;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.registrar_poblador(text,text,text,text,text,double precision,double precision),
  public.iniciar_sesion(text,text), public.cerrar_sesion(uuid), public.mi_perfil(uuid),
  public.actualizar_vivienda(uuid,text,text,double precision,double precision),
  public.obtener_config(),
  public.actualizar_config(uuid,numeric,numeric,text,double precision,double precision,text),
  public.crear_pedido(uuid,int,boolean,text,text), public.mis_pedidos(uuid), public.cancelar_pedido(uuid,bigint),
  public.eventos_pedido(uuid,bigint), public.listar_pedidos(uuid,text[]),
  public.validar_pedido(uuid,bigint,boolean,text,date,time),
  public.programar_ruta(uuid,date,bigint[]), public.marcar_entregado(uuid,bigint,text,text), public.reporte(uuid,date,date)
to anon, authenticated;
