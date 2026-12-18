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

-- Pedidos de ejemplo en distintos estados
with c as (select * from public.config where id = 1),
nuevos as (
  insert into public.pedidos(poblador_id,cilindros,litros,limpieza,cilindros_limpieza,precio_cilindro,precio_limpieza,
    monto_agua,monto_limpieza,total,metodo_pago,codigo_operacion,estado,direccion,referencia,lat,lng,creado_en,validado_en,entregado_en,estado_cilindro)
  select u.id, v.cil, v.cil*c.litros_por_cilindro, v.limp, case when v.limp then v.cil else 0 end, c.precio_cilindro, c.precio_limpieza,
    v.cil*c.precio_cilindro, case when v.limp then v.cil*c.precio_limpieza else 0 end,
    v.cil*c.precio_cilindro + case when v.limp then v.cil*c.precio_limpieza else 0 end,
    v.met, v.op, v.est, u.direccion, u.referencia, u.lat, u.lng, now() - v.hace,
    case when v.est <> 'por_validar' then now() - v.hace + interval '1 hour' end,
    case when v.est = 'entregado' then now() - v.hace + interval '1 day' end,
    v.hig
  from c, (values
    ('911111111',4,true ,'yape','00012345','confirmado', interval '5 hours', null),
    ('922222222',2,false,'plin','00098765','confirmado', interval '4 hours', null),
    ('933333333',6,false,'yape','00055501','por_validar',interval '1 hour', null),
    ('944444444',3,true ,'yape','00044410','confirmado', interval '3 hours', null),
    ('955555555',5,false,'transferencia','TRX-7781','entregado', interval '3 days', 'aceptable'),
    ('911111111',4,false,'yape','00011122','entregado', interval '6 days', 'sucio')
  ) as v(tel,cil,limp,met,op,est,hace,hig)
  join public.usuarios u on u.telefono = v.tel
  returning id, estado, creado_en
)
insert into public.pedido_eventos(pedido_id,estado,detalle,creado_en)
select id, 'por_validar', 'Pedido creado y pago enviado', creado_en from nuevos
union all select id, 'confirmado', 'Pago verificado', creado_en + interval '1 hour' from nuevos where estado <> 'por_validar'
union all select id, 'entregado', 'Entregado', creado_en + interval '1 day' from nuevos where estado = 'entregado';
