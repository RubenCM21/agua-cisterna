export type Rol = "poblador" | "distribuidor";

export interface Usuario {
  id: string;
  rol: Rol;
  nombre: string;
  telefono: string;
  direccion: string | null;
  referencia: string | null;
  lat: number | null;
  lng: number | null;
}

export interface Sesion {
  token: string;
  usuario: Usuario;
}

export type Estado = "por_validar" | "confirmado" | "programado" | "entregado" | "rechazado" | "cancelado";
export type EstadoCilindro = "limpio" | "aceptable" | "sucio";

export interface Pedido {
  id: number;
  poblador_id: string;
  poblador?: string;
  telefono?: string;
  cilindros: number;
  litros: number;
  limpieza: boolean;
  cilindros_limpieza: number;
  precio_cilindro: number;
  precio_limpieza: number;
  monto_agua: number;
  monto_limpieza: number;
  total: number;
  metodo_pago: "yape" | "plin" | "transferencia";
  codigo_operacion: string;
  estado: Estado;
  motivo_rechazo: string | null;
  direccion: string | null;
  referencia: string | null;
  lat: number;
  lng: number;
  fecha_programada: string | null;
  orden_ruta: number | null;
  estado_cilindro: EstadoCilindro | null;
  observacion_entrega: string | null;
  creado_en: string;
  validado_en: string | null;
  entregado_en: string | null;
}

export interface Config {
  precio_cilindro: number;
  litros_por_cilindro: number;
  precio_limpieza: number;
  base_nombre: string;
  base_lat: number;
  base_lng: number;
  yape_numero: string;
  actualizado_en: string;
}

export interface Evento {
  estado: Estado;
  detalle: string | null;
  creado_en: string;
}

export interface Reporte {
  desde: string;
  hasta: string;
  pedidos_total: number;
  por_estado: Partial<Record<Estado, number>>;
  entregados: number;
  cilindros_despachados: number;
  litros_despachados: number;
  limpiezas: number;
  facturado_agua: number;
  facturado_limpieza: number;
  facturado_total: number;
  cobrado_por_entregar: number;
  higiene: Partial<Record<EstadoCilindro, number>>;
  por_dia: { dia: string; pedidos: number; litros: number; total: number }[];
  detalle: {
    id: number; fecha: string; poblador: string; telefono: string; direccion: string;
    cilindros: number; litros: number; limpieza: boolean; total: number; estado: Estado;
    estado_cilindro: EstadoCilindro | null; metodo_pago: string; codigo_operacion: string;
  }[];
}
