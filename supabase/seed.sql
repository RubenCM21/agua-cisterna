-- Datos de demostración (zona: Pamplona Alta, San Juan de Miraflores)
update public.config set base_nombre = 'Base - Av. Pachacútec', base_lat = -12.1555, base_lng = -76.9590, yape_numero = '999000000' where id = 1;

insert into public.usuarios(rol,nombre,telefono,pin_hash,direccion,referencia,lat,lng) values
 ('distribuidor','Distribuidora AguaYa','999000000',extensions.crypt('1234',extensions.gen_salt('bf')),'Av. Pachacútec','Base',-12.1555,-76.9590),
 ('poblador','Rosa Quispe','911111111',extensions.crypt('1234',extensions.gen_salt('bf')),'Mz. B Lt. 4, AA.HH. Nueva Rinconada','Frente a la losa deportiva',-12.1490,-76.9520),
 ('poblador','Juan Huamán','922222222',extensions.crypt('1234',extensions.gen_salt('bf')),'Mz. F Lt. 12, AA.HH. Las Lomas','Casa azul, escalera 3',-12.1445,-76.9480),
 ('poblador','María Condori','933333333',extensions.crypt('1234',extensions.gen_salt('bf')),'Mz. K Lt. 7, Pamplona Alta','Al costado del comedor popular',-12.1520,-76.9445),
 ('poblador','Pedro Mamani','944444444',extensions.crypt('1234',extensions.gen_salt('bf')),'Mz. A Lt. 1, AA.HH. Virgen de Lourdes','Puerta verde',-12.1410,-76.9560),
 ('poblador','Lucía Flores','955555555',extensions.crypt('1234',extensions.gen_salt('bf')),'Mz. D Lt. 9, AA.HH. Ollantay','Subiendo por el muro',-12.1470,-76.9405)
on conflict (telefono) do nothing;

-- Pedidos de ejemplo en distintos estados (requiere 0003: litros, precio por litro, limpieza fija, fecha y hora)
with c as (select * from public.config where id = 1),
nuevos as (
  insert into public.pedidos(poblador_id,litros,limpieza,precio_litro,precio_limpieza,monto_agua,monto_limpieza,total,
    metodo_pago,codigo_operacion,estado,direccion,referencia,lat,lng,creado_en,validado_en,entregado_en,
    fecha_programada,hora_programada,estado_cilindro)
  select u.id, v.lit, v.limp, c.precio_litro, c.monto_limpieza,
    round(v.lit*c.precio_litro,2), case when v.limp then c.monto_limpieza else 0 end,
    round(v.lit*c.precio_litro,2) + case when v.limp then c.monto_limpieza else 0 end,
    v.met, v.op, v.est, u.direccion, u.referencia, u.lat, u.lng, now() - v.hace,
    case when v.est <> 'por_validar' then now() - v.hace + interval '1 hour' end,
    case when v.est = 'entregado' then now() - v.hace + interval '1 day' end,
    case when v.est = 'confirmado' then (now() at time zone 'America/Lima')::date
         when v.est = 'entregado' then ((now() - v.hace + interval '1 day') at time zone 'America/Lima')::date end,
    v.hora, v.hig
  from c, (values
    ('911111111', 800,true ,'yape','00012345','confirmado', interval '5 hours', time '09:00', null),
    ('922222222', 400,false,'plin','00098765','confirmado', interval '4 hours', time '09:00', null),
    ('933333333',1000,true ,'yape','00055502','por_validar',interval '1 hour',  null,         null),
    ('944444444', 600,true ,'yape','00044410','confirmado', interval '3 hours', time '11:00', null),
    ('955555555',1000,false,'transferencia','TRX-7781','entregado', interval '3 days', time '10:00', 'aceptable'),
    ('911111111', 800,false,'yape','00011122','entregado', interval '6 days', time '10:00', 'sucio')
  ) as v(tel,lit,limp,met,op,est,hace,hora,hig)
  join public.usuarios u on u.telefono = v.tel
  returning id, estado, creado_en, fecha_programada, hora_programada
)
insert into public.pedido_eventos(pedido_id,estado,detalle,creado_en)
select id, 'por_validar', 'Pedido registrado y pago enviado', creado_en from nuevos
union all select id, 'confirmado', 'Pago verificado. Atención: ' || to_char(fecha_programada,'DD/MM/YYYY') || ' a las ' || to_char(hora_programada,'HH24:MI'), creado_en + interval '1 hour' from nuevos where estado <> 'por_validar'
union all select id, 'entregado', 'Entregado', creado_en + interval '1 day' from nuevos where estado = 'entregado';
