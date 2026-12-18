import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cliente: SupabaseClient | null = null;

/** El cliente se crea al primer uso (en el navegador), no al compilar. */
function supabase() {
  if (!cliente) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) throw new Error("Falta configurar NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
    cliente = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return cliente;
}

/** Llama a una función RPC y lanza un Error con un mensaje legible para el usuario. */
export async function rpc<T = unknown>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase().rpc(fn, args);
  if (error) {
    if (error.code === "28000" && typeof window !== "undefined") {
      localStorage.removeItem("aguaya_sesion");
      window.location.replace("/ingresar"); // fuera de React: sesión inválida -> volver a ingresar
    }
    const msg = error.message?.includes("Failed to fetch")
      ? "Sin conexión. Revisa tu internet e inténtalo de nuevo."
      : error.message;
    throw new Error(msg);
  }
  return data as T;
}
