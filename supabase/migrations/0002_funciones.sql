-- ===== Utilidades internas =====
create or replace function public._usuario(p_token uuid)
returns public.usuarios language plpgsql security definer set search_path = '' as $$
declare u public.usuarios;
begin
  select us.* into u from public.sesiones s join public.usuarios us on us.id = s.usuario_id
   where s.token = p_token and s.expira_en > now();
  if u.id is null then raise exception 'Tu sesión expiró. Ingresa de nuevo.' using errcode = '28000'; end if;
  return u;
end $$;

create or replace function public._distribuidor(p_token uuid)
returns public.usuarios language plpgsql security definer set search_path = '' as $$
declare u public.usuarios := public._usuario(p_token);
begin
  if u.rol <> 'distribuidor' then raise exception 'Solo el distribuidor puede hacer esto.' using errcode = '42501'; end if;
  return u;
end $$;

create or replace function public._evento(p_pedido bigint, p_estado text, p_detalle text, p_usuario uuid)
returns void language sql security definer set search_path = '' as $$
  insert into public.pedido_eventos(pedido_id, estado, detalle, usuario_id) values (p_pedido, p_estado, p_detalle, p_usuario);
$$;

create or replace function public._perfil(u public.usuarios)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('id',u.id,'rol',u.rol,'nombre',u.nombre,'telefono',u.telefono,
    'direccion',u.direccion,'referencia',u.referencia,'lat',u.lat,'lng',u.lng);
$$;

-- ===== Acceso =====
create or replace function public.registrar_poblador(p_nombre text, p_telefono text, p_pin text,
  p_direccion text, p_referencia text, p_lat double precision, p_lng double precision)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u public.usuarios; t uuid;
begin
  if p_pin !~ '^[0-9]{4}$' then raise exception 'La clave debe tener 4 números.'; end if;
  if coalesce(trim(p_nombre),'') = '' then raise exception 'Escribe tu nombre.'; end if;
  if p_telefono !~ '^9[0-9]{8}$' then raise exception 'El celular debe tener 9 dígitos y empezar con 9.'; end if;
  if exists (select 1 from public.usuarios where telefono = p_telefono) then
    raise exception 'Ese celular ya está registrado. Usa "Ingresar".'; end if;
  if p_lat is null or p_lng is null then raise exception 'Marca tu vivienda en el mapa.'; end if;
  insert into public.usuarios(rol,nombre,telefono,pin_hash,direccion,referencia,lat,lng)
  values ('poblador', trim(p_nombre), p_telefono, extensions.crypt(p_pin, extensions.gen_salt('bf')),
          trim(p_direccion), trim(p_referencia), p_lat, p_lng)
  returning * into u;
  insert into public.sesiones(usuario_id) values (u.id) returning token into t;
  return jsonb_build_object('token', t, 'usuario', public._perfil(u));
end $$;

create or replace function public.iniciar_sesion(p_telefono text, p_pin text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u public.usuarios; t uuid;
begin
  select * into u from public.usuarios where telefono = p_telefono;
  if u.id is null or u.pin_hash <> extensions.crypt(p_pin, u.pin_hash) then
    raise exception 'Celular o clave incorrectos.'; end if;
  delete from public.sesiones where usuario_id = u.id and expira_en < now();
  insert into public.sesiones(usuario_id) values (u.id) returning token into t;
  return jsonb_build_object('token', t, 'usuario', public._perfil(u));
end $$;

create or replace function public.cerrar_sesion(p_token uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.sesiones where token = p_token;
$$;

create or replace function public.mi_perfil(p_token uuid)
returns jsonb language sql security definer set search_path = '' as $$
  select public._perfil(public._usuario(p_token));
$$;

create or replace function public.actualizar_vivienda(p_token uuid, p_direccion text, p_referencia text,
  p_lat double precision, p_lng double precision)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u public.usuarios := public._usuario(p_token);
begin
  update public.usuarios set direccion = trim(p_direccion), referencia = trim(p_referencia), lat = p_lat, lng = p_lng
   where id = u.id returning * into u;
  return public._perfil(u);
end $$;

-- ===== Tarifas (lectura pública) =====
create or replace function public.obtener_config()
returns jsonb language sql stable security definer set search_path = '' as $$
  select to_jsonb(c) from public.config c where id = 1;
$$;

create or replace function public.actualizar_config(p_token uuid, p_precio_cilindro numeric, p_litros_por_cilindro int,
  p_precio_limpieza numeric, p_base_nombre text, p_base_lat double precision, p_base_lng double precision, p_yape_numero text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public._distribuidor(p_token);
  if p_precio_cilindro <= 0 or p_precio_limpieza < 0 or p_litros_por_cilindro <= 0 then
    raise exception 'Revisa los precios: deben ser mayores a cero.'; end if;
  update public.config set precio_cilindro = p_precio_cilindro, litros_por_cilindro = p_litros_por_cilindro,
    precio_limpieza = p_precio_limpieza, base_nombre = coalesce(nullif(trim(p_base_nombre),''), base_nombre),
    base_lat = coalesce(p_base_lat, base_lat), base_lng = coalesce(p_base_lng, base_lng),
    yape_numero = coalesce(nullif(trim(p_yape_numero),''), yape_numero), actualizado_en = now()
   where id = 1;
  return public.obtener_config();
end $$;

-- ===== Poblador =====
create or replace function public.crear_pedido(p_token uuid, p_cilindros int, p_limpieza boolean,
  p_metodo_pago text, p_codigo_operacion text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u public.usuarios := public._usuario(p_token); c public.config; p public.pedidos;
  m_agua numeric; m_limp numeric;
begin
  if u.rol <> 'poblador' then raise exception 'Solo los pobladores hacen pedidos.'; end if;
  if u.lat is null then raise exception 'Primero marca tu vivienda en el mapa.'; end if;
  if p_cilindros is null or p_cilindros < 1 or p_cilindros > 50 then raise exception 'Elige entre 1 y 50 cilindros.'; end if;
  if coalesce(trim(p_codigo_operacion),'') = '' then raise exception 'Escribe el número de operación de tu pago.'; end if;
  if exists (select 1 from public.pedidos where poblador_id = u.id and estado in ('por_validar','confirmado','programado')) then
    raise exception 'Ya tienes un pedido en curso. Espera a que llegue o cancélalo.'; end if;
  select * into c from public.config where id = 1;
  m_agua := p_cilindros * c.precio_cilindro;
  m_limp := case when p_limpieza then p_cilindros * c.precio_limpieza else 0 end;
  insert into public.pedidos(poblador_id,cilindros,litros,limpieza,cilindros_limpieza,precio_cilindro,precio_limpieza,
     monto_agua,monto_limpieza,total,metodo_pago,codigo_operacion,direccion,referencia,lat,lng)
  values (u.id,p_cilindros,p_cilindros*c.litros_por_cilindro,coalesce(p_limpieza,false),
     case when p_limpieza then p_cilindros else 0 end,c.precio_cilindro,c.precio_limpieza,
     m_agua,m_limp,m_agua+m_limp,p_metodo_pago,trim(p_codigo_operacion),u.direccion,u.referencia,u.lat,u.lng)
  returning * into p;
  perform public._evento(p.id,'por_validar','Pedido creado y pago enviado',u.id);
  return to_jsonb(p);
end $$;

create or replace function public.mis_pedidos(p_token uuid)
returns jsonb language sql security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(p) order by p.creado_en desc), '[]'::jsonb)
    from public.pedidos p where p.poblador_id = (public._usuario(p_token)).id;
$$;

create or replace function public.cancelar_pedido(p_token uuid, p_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare u public.usuarios := public._usuario(p_token);
begin
  update public.pedidos set estado = 'cancelado' where id = p_id and poblador_id = u.id and estado = 'por_validar';
  if not found then raise exception 'Solo puedes cancelar pedidos que aún no fueron validados.'; end if;
  perform public._evento(p_id,'cancelado','Cancelado por el poblador',u.id);
end $$;

create or replace function public.eventos_pedido(p_token uuid, p_id bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u public.usuarios := public._usuario(p_token);
begin
  if u.rol <> 'distribuidor' and not exists (select 1 from public.pedidos where id = p_id and poblador_id = u.id) then
    raise exception 'Pedido no encontrado.'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('estado',e.estado,'detalle',e.detalle,'creado_en',e.creado_en) order by e.creado_en), '[]'::jsonb)
            from public.pedido_eventos e where e.pedido_id = p_id);
end $$;

-- ===== Distribuidor =====
create or replace function public.listar_pedidos(p_token uuid, p_estados text[] default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public._distribuidor(p_token);
  return (select coalesce(jsonb_agg(to_jsonb(p) || jsonb_build_object('poblador', u.nombre, 'telefono', u.telefono)
             order by p.fecha_programada nulls last, p.orden_ruta nulls last, p.creado_en), '[]'::jsonb)
            from public.pedidos p join public.usuarios u on u.id = p.poblador_id
           where p_estados is null or p.estado = any(p_estados));
end $$;

create or replace function public.validar_pedido(p_token uuid, p_id bigint, p_aprobar boolean, p_motivo text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare d public.usuarios := public._distribuidor(p_token);
begin
  if p_aprobar then
    update public.pedidos set estado = 'confirmado', validado_en = now() where id = p_id and estado = 'por_validar';
  else
    if coalesce(trim(p_motivo),'') = '' then raise exception 'Indica el motivo del rechazo.'; end if;
    update public.pedidos set estado = 'rechazado', motivo_rechazo = trim(p_motivo), validado_en = now() where id = p_id and estado = 'por_validar';
  end if;
  if not found then raise exception 'El pedido ya no está pendiente de validación.'; end if;
  perform public._evento(p_id, case when p_aprobar then 'confirmado' else 'rechazado' end,
    case when p_aprobar then 'Pago verificado' else 'Rechazado: ' || trim(p_motivo) end, d.id);
end $$;

-- Guarda la ruta optimizada: p_ids en el orden de visita
create or replace function public.programar_ruta(p_token uuid, p_fecha date, p_ids bigint[])
returns void language plpgsql security definer set search_path = '' as $$
declare d public.usuarios := public._distribuidor(p_token); i int;
begin
  if p_fecha is null then raise exception 'Elige la fecha de entrega.'; end if;
  if coalesce(array_length(p_ids,1),0) = 0 then raise exception 'No hay pedidos para programar.'; end if;
  for i in 1..array_length(p_ids,1) loop
    update public.pedidos set estado = 'programado', fecha_programada = p_fecha, orden_ruta = i
     where id = p_ids[i] and estado in ('confirmado','programado');
    if found then
      perform public._evento(p_ids[i],'programado','Entrega el ' || to_char(p_fecha,'DD/MM/YYYY') || ', parada #' || i, d.id);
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
  perform public._evento(p_id,'entregado','Entregado. Cilindro: ' || p_estado_cilindro, d.id);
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
    'cilindros_despachados', (select coalesce(sum(cilindros),0) from ent),
    'litros_despachados', (select coalesce(sum(litros),0) from ent),
    'limpiezas', (select coalesce(sum(cilindros_limpieza),0) from ent),
    'facturado_agua', (select coalesce(sum(monto_agua),0) from ent),
    'facturado_limpieza', (select coalesce(sum(monto_limpieza),0) from ent),
    'facturado_total', (select coalesce(sum(total),0) from ent),
    'cobrado_por_entregar', (select coalesce(sum(total),0) from base where estado in ('confirmado','programado')),
    'higiene', (select coalesce(jsonb_object_agg(estado_cilindro, n), '{}'::jsonb) from (select estado_cilindro, count(*) n from ent where estado_cilindro is not null group by 1) h),
    'por_dia', (select coalesce(jsonb_agg(jsonb_build_object('dia',dia,'pedidos',n,'litros',l,'total',t) order by dia), '[]'::jsonb)
                  from (select (entregado_en at time zone 'America/Lima')::date dia, count(*) n, sum(litros) l, sum(total) t from ent group by 1) d),
    'detalle', (select coalesce(jsonb_agg(jsonb_build_object('id',id,'fecha',creado_en,'poblador',poblador,'telefono',telefono,
                  'direccion',direccion,'cilindros',cilindros,'litros',litros,'limpieza',limpieza,'total',total,'estado',estado,
                  'estado_cilindro',estado_cilindro,'metodo_pago',metodo_pago,'codigo_operacion',codigo_operacion) order by creado_en), '[]'::jsonb) from base)
  ) into r;
  return r;
end $$;

-- Solo las funciones públicas son invocables desde la app
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.registrar_poblador(text,text,text,text,text,double precision,double precision),
  public.iniciar_sesion(text,text), public.cerrar_sesion(uuid), public.mi_perfil(uuid),
  public.actualizar_vivienda(uuid,text,text,double precision,double precision),
  public.obtener_config(),
  public.actualizar_config(uuid,numeric,int,numeric,text,double precision,double precision,text),
  public.crear_pedido(uuid,int,boolean,text,text), public.mis_pedidos(uuid), public.cancelar_pedido(uuid,bigint),
  public.eventos_pedido(uuid,bigint), public.listar_pedidos(uuid,text[]), public.validar_pedido(uuid,bigint,boolean,text),
  public.programar_ruta(uuid,date,bigint[]), public.marcar_entregado(uuid,bigint,text,text), public.reporte(uuid,date,date)
to anon, authenticated;
