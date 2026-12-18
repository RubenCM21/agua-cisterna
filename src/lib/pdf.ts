import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import type { Pedido, Reporte } from "./tipos";
import { CILINDRO, ESTADOS, METODO, fecha, hora, litros, soles } from "./formato";

const AZUL: [number, number, number] = [16, 91, 214];
const MARINO: [number, number, number] = [15, 39, 82];
const CIAN: [number, number, number] = [8, 145, 178];

/** Gota de la marca dibujada con primitivas de jsPDF. */
function gota(doc: jsPDF, x: number, y: number, t: number) {
  doc.setFillColor(255, 255, 255);
  doc.triangle(x, y - t, x - t * 0.62, y + t * 0.1, x + t * 0.62, y + t * 0.1, "F");
  doc.circle(x, y + t * 0.32, t * 0.66, "F");
  doc.setFillColor(...CIAN);
  doc.circle(x, y + t * 0.5, t * 0.34, "F");
}

function encabezado(doc: jsPDF, titulo: string, subtitulo: string) {
  doc.setFillColor(...MARINO);
  doc.rect(0, 0, 210, 28, "F");
  doc.setFillColor(...CIAN);
  doc.rect(0, 28, 210, 1.6, "F");
  gota(doc, 19, 12.5, 6);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("AguaYa", 29, 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Abastecimiento de agua por camión cisterna", 29, 20);
  doc.setTextColor(15, 39, 82);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(titulo, 14, 41);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(subtitulo, 14, 47);
  doc.text("Generado: " + new Date().toLocaleString("es-PE", { timeZone: "America/Lima" }), 14, 52);
  doc.setTextColor(20, 20, 20);
}

const ESTILO = {
  headStyles: { fillColor: AZUL, fontStyle: "bold" as const },
  alternateRowStyles: { fillColor: [244, 247, 251] as [number, number, number] },
  styles: { lineColor: [226, 232, 240] as [number, number, number], lineWidth: 0.1 },
};

const finalY = (doc: jsPDF) => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

export function pdfReporte(r: Reporte, detalle: Reporte["detalle"] = r.detalle, filtro = "Todos") {
  const doc = new jsPDF();
  encabezado(doc, "Reporte consolidado", `Periodo: ${fecha(r.desde)} al ${fecha(r.hasta)} · Estado: ${filtro}`);

  autoTable(doc, {
    startY: 58,
    head: [["Indicador", "Valor"]],
    body: [
      ["Pedidos registrados", String(r.pedidos_total)],
      ["Pedidos entregados", String(r.entregados)],
      ["Pedidos rechazados", `${r.por_estado.rechazado ?? 0} (${r.tasa_rechazo}%)`],
      ["Litros entregados", litros(r.litros_entregados)],
      ["Litros aceptados por entregar", litros(r.litros_pendientes)],
      ["Servicios de limpieza de cilindro", String(r.limpiezas)],
      ["Facturado por agua", soles(r.facturado_agua)],
      ["Facturado por limpieza", soles(r.facturado_limpieza)],
      ["Monto facturado total (entregados)", soles(r.facturado_total)],
      ["Ticket promedio", soles(r.ticket_promedio)],
      ["Cobrado por adelantado pendiente de entrega", soles(r.cobrado_por_entregar)],
    ],
    ...ESTILO,
    columnStyles: { 1: { halign: "right", fontStyle: "bold" } },
  });

  autoTable(doc, {
    startY: finalY(doc) + 6,
    head: [["Higiene de cilindros (al entregar)", "Entregas"]],
    body: (["limpio", "aceptable", "sucio"] as const).map((k) => [CILINDRO[k].texto, String(r.higiene[k] ?? 0)]),
    ...ESTILO,
    columnStyles: { 1: { halign: "right" } },
  });

  if (r.por_dia.length) {
    autoTable(doc, {
      startY: finalY(doc) + 6,
      head: [["Día de entrega", "Pedidos", "Litros", "Total"]],
      body: r.por_dia.map((d) => [fecha(d.dia), String(d.pedidos), litros(d.litros), soles(d.total)]),
      ...ESTILO,
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
    });
  }

  autoTable(doc, {
    startY: finalY(doc) + 6,
    head: [["#", "Registro", "Poblador", "Litros", "Limp.", "Total", "Pago", "Atención", "Estado", "Higiene"]],
    body: detalle.map((d) => [
      String(d.id), fecha(d.fecha), d.poblador, litros(d.litros), d.limpieza ? "Sí" : "No",
      soles(d.total), `${METODO[d.metodo_pago]} ${d.codigo_operacion}`,
      d.fecha_programada ? `${fecha(d.fecha_programada)} ${hora(d.hora_programada)}` : "—", ESTADOS[d.estado].texto,
      d.estado_cilindro ? CILINDRO[d.estado_cilindro].texto : "—",
    ]),
    ...ESTILO,
    styles: { fontSize: 7.5 },
  });

  doc.save(`reporte-aguaya-${r.desde}-a-${r.hasta}.pdf`);
}

export function pdfHojaRuta(fechaRuta: string, base: string, paradas: Pedido[], km: number) {
  const doc = new jsPDF();
  const totalL = paradas.reduce((s, p) => s + p.litros, 0);
  encabezado(doc, "Hoja de ruta", `Entrega: ${fecha(fechaRuta)} · Salida: ${base}`);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text(`${paradas.length} paradas · ${litros(totalL)} · ${km.toFixed(1)} km aprox.`, 14, 60);
  doc.setFont("helvetica", "normal");
  autoTable(doc, {
    startY: 65,
    head: [["Parada", "Hora", "Poblador / Celular", "Dirección y referencia", "Litros", "Limpieza", "Entregado"]],
    body: paradas.map((p, i) => [
      String(i + 1), hora(p.hora_programada), `${p.poblador}\n${p.telefono}`, `${p.direccion ?? ""}\n${p.referencia ?? ""}`,
      litros(p.litros), p.limpieza ? "Sí" : "No", "[  ]",
    ]),
    ...ESTILO,
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: { 0: { halign: "center", fontStyle: "bold" }, 1: { fontStyle: "bold" }, 4: { halign: "right" }, 6: { halign: "center" } },
  });
  doc.save(`hoja-ruta-${fechaRuta}.pdf`);
}
