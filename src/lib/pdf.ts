import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import type { Pedido, Reporte } from "./tipos";
import { CILINDRO, ESTADOS, METODO, fecha, litros, soles } from "./formato";

const AZUL: [number, number, number] = [3, 105, 161];

function encabezado(doc: jsPDF, titulo: string, subtitulo: string) {
  doc.setFillColor(...AZUL);
  doc.rect(0, 0, 210, 26, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text("AguaYa", 14, 12);
  doc.setFontSize(10);
  doc.text("Abastecimiento de agua por camión cisterna", 14, 19);
  doc.setTextColor(20, 20, 20);
  doc.setFontSize(14);
  doc.text(titulo, 14, 36);
  doc.setFontSize(10);
  doc.setTextColor(90, 90, 90);
  doc.text(subtitulo, 14, 42);
  doc.text("Generado: " + new Date().toLocaleString("es-PE", { timeZone: "America/Lima" }), 14, 47);
  doc.setTextColor(20, 20, 20);
}

const finalY = (doc: jsPDF) => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

export function pdfReporte(r: Reporte) {
  const doc = new jsPDF();
  encabezado(doc, "Reporte consolidado", `Periodo: ${fecha(r.desde)} al ${fecha(r.hasta)}`);

  autoTable(doc, {
    startY: 53,
    head: [["Indicador", "Valor"]],
    body: [
      ["Pedidos registrados", String(r.pedidos_total)],
      ["Pedidos entregados", String(r.entregados)],
      ["Cilindros despachados", String(r.cilindros_despachados)],
      ["Volumen despachado", litros(r.litros_despachados)],
      ["Limpiezas de cilindro realizadas", String(r.limpiezas)],
      ["Facturado por agua", soles(r.facturado_agua)],
      ["Facturado por limpieza", soles(r.facturado_limpieza)],
      ["Facturación acumulada (entregados)", soles(r.facturado_total)],
      ["Cobrado pendiente de entrega", soles(r.cobrado_por_entregar)],
    ],
    headStyles: { fillColor: AZUL },
    columnStyles: { 1: { halign: "right", fontStyle: "bold" } },
  });

  autoTable(doc, {
    startY: finalY(doc) + 6,
    head: [["Higiene de cilindros (al entregar)", "Entregas"]],
    body: (["limpio", "aceptable", "sucio"] as const).map((k) => [CILINDRO[k].texto, String(r.higiene[k] ?? 0)]),
    headStyles: { fillColor: AZUL },
    columnStyles: { 1: { halign: "right" } },
  });

  if (r.por_dia.length) {
    autoTable(doc, {
      startY: finalY(doc) + 6,
      head: [["Día de entrega", "Pedidos", "Litros", "Total"]],
      body: r.por_dia.map((d) => [fecha(d.dia), String(d.pedidos), litros(d.litros), soles(d.total)]),
      headStyles: { fillColor: AZUL },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
    });
  }

  autoTable(doc, {
    startY: finalY(doc) + 6,
    head: [["#", "Fecha", "Poblador", "Cil.", "Litros", "Limp.", "Total", "Pago", "Estado", "Higiene"]],
    body: r.detalle.map((d) => [
      String(d.id), fecha(d.fecha), d.poblador, String(d.cilindros), litros(d.litros), d.limpieza ? "Sí" : "No",
      soles(d.total), `${METODO[d.metodo_pago]} ${d.codigo_operacion}`, ESTADOS[d.estado].texto,
      d.estado_cilindro ? CILINDRO[d.estado_cilindro].texto : "—",
    ]),
    headStyles: { fillColor: AZUL },
    styles: { fontSize: 7.5 },
  });

  doc.save(`reporte-aguaya-${r.desde}-a-${r.hasta}.pdf`);
}

export function pdfHojaRuta(fechaRuta: string, base: string, paradas: Pedido[], km: number) {
  const doc = new jsPDF();
  const totalCil = paradas.reduce((s, p) => s + p.cilindros, 0);
  const totalL = paradas.reduce((s, p) => s + p.litros, 0);
  encabezado(doc, "Hoja de ruta", `Entrega: ${fecha(fechaRuta)} · Salida: ${base}`);
  doc.setFontSize(11);
  doc.text(`${paradas.length} paradas · ${totalCil} cilindros · ${litros(totalL)} · ${km.toFixed(1)} km aprox.`, 14, 55);
  autoTable(doc, {
    startY: 60,
    head: [["Parada", "Poblador / Celular", "Dirección y referencia", "Cil.", "Limpieza", "Entregado"]],
    body: paradas.map((p, i) => [
      String(i + 1), `${p.poblador}\n${p.telefono}`, `${p.direccion ?? ""}\n${p.referencia ?? ""}`,
      String(p.cilindros), p.limpieza ? "Sí" : "No", "[  ]",
    ]),
    headStyles: { fillColor: AZUL },
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: { 0: { halign: "center", fontStyle: "bold" }, 3: { halign: "center" }, 5: { halign: "center" } },
  });
  doc.save(`hoja-ruta-${fechaRuta}.pdf`);
}
