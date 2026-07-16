import { format, parseISO } from "date-fns";

export type ReportExportRow = {
  id: string;
  reportDate: string;
  totalLeads: number;
  contactedLeads: number;
  joinedCustomers: number;
};

export type LiveMetricsExport = {
  totalLeads: number;
  contactedLeads: number;
  joinedCustomers: number;
  contactedRate: number;
  conversionRate: number;
};

export type DailyLeadExport = { date: string; count: number };

// ─────────────────────────────────────────────
// Excel Export
// ─────────────────────────────────────────────
export async function exportToExcel(
  reports: ReportExportRow[],
  liveMetrics: LiveMetricsExport,
  newLeadsByDay: DailyLeadExport[],
) {
  const XLSX = await import("xlsx");

  const wb = XLSX.utils.book_new();

  // ── Sheet 1: Live KPI Summary ──
  const kpiRows = [
    ["Metric", "Value"],
    ["Total Leads", liveMetrics.totalLeads],
    ["Contacted Leads", liveMetrics.contactedLeads],
    ["Joined Customers", liveMetrics.joinedCustomers],
    [
      "Contact Rate",
      `${(liveMetrics.contactedRate * 100).toFixed(1)}%`,
    ],
    [
      "Conversion Rate",
      `${(liveMetrics.conversionRate * 100).toFixed(1)}%`,
    ],
  ];
  const wsKpi = XLSX.utils.aoa_to_sheet(kpiRows);
  wsKpi["!cols"] = [{ wch: 22 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsKpi, "Live KPI Summary");

  // ── Sheet 2: Daily Snapshot Log ──
  const snapshotRows = [
    ["Date (UTC)", "Total Leads", "Contacted", "Joined"],
    ...reports.map((r) => [
      format(parseISO(r.reportDate), "yyyy-MM-dd"),
      r.totalLeads,
      r.contactedLeads,
      r.joinedCustomers,
    ]),
  ];
  const wsSnapshot = XLSX.utils.aoa_to_sheet(snapshotRows);
  wsSnapshot["!cols"] = [
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSnapshot, "Daily Snapshot Log");

  // ── Sheet 3: New Enquiries by Day ──
  const enquiryRows = [
    ["Date", "New Leads"],
    ...newLeadsByDay.map((d) => [
      format(parseISO(`${d.date}T12:00:00.000Z`), "yyyy-MM-dd"),
      d.count,
    ]),
  ];
  const wsEnquiry = XLSX.utils.aoa_to_sheet(enquiryRows);
  wsEnquiry["!cols"] = [{ wch: 14 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, wsEnquiry, "New Enquiries by Day");

  const fileName = `flowcore-report-${format(new Date(), "yyyy-MM-dd")}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

// ─────────────────────────────────────────────
// PDF Export
// ─────────────────────────────────────────────
export async function exportToPdf(
  reports: ReportExportRow[],
  liveMetrics: LiveMetricsExport,
  newLeadsByDay: DailyLeadExport[],
) {
  const { default: jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const generatedOn = format(new Date(), "PPP");
  const accent = [99, 102, 241] as [number, number, number]; // indigo-500

  // ── Title Block ──
  doc.setFillColor(...accent);
  doc.rect(0, 0, 210, 24, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("FlowCore — Analytics Report", 14, 10);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Generated: ${generatedOn}`, 14, 17);

  doc.setTextColor(30, 30, 30);

  // ── Section 1: Live KPI Summary ──
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Live KPI Summary", 14, 34);

  autoTable(doc, {
    startY: 38,
    head: [["Metric", "Value"]],
    body: [
      ["Total Leads", liveMetrics.totalLeads.toString()],
      ["Contacted Leads", liveMetrics.contactedLeads.toString()],
      ["Joined Customers", liveMetrics.joinedCustomers.toString()],
      ["Contact Rate", `${(liveMetrics.contactedRate * 100).toFixed(1)}%`],
      ["Conversion Rate", `${(liveMetrics.conversionRate * 100).toFixed(1)}%`],
    ],
    headStyles: { fillColor: accent, textColor: 255, fontStyle: "bold", fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    alternateRowStyles: { fillColor: [245, 245, 250] },
    columnStyles: { 0: { fontStyle: "bold" } },
    margin: { left: 14, right: 14 },
  });

  // ── Section 2: Daily Snapshot Log ──
  const afterKpi = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Daily Snapshot Log", 14, afterKpi);

  autoTable(doc, {
    startY: afterKpi + 4,
    head: [["Date (UTC)", "Total Leads", "Contacted", "Joined"]],
    body: reports.map((r) => [
      format(parseISO(r.reportDate), "yyyy-MM-dd"),
      r.totalLeads,
      r.contactedLeads,
      r.joinedCustomers,
    ]),
    headStyles: { fillColor: accent, textColor: 255, fontStyle: "bold", fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    alternateRowStyles: { fillColor: [245, 245, 250] },
    margin: { left: 14, right: 14 },
  });

  // ── Section 3: New Enquiries by Day ──
  const afterSnapshot = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // If not enough space on current page, add a new page
  if (afterSnapshot > 260) {
    doc.addPage();
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("New Enquiries by Day (Last 90 Days)", 14, 14);
    autoTable(doc, {
      startY: 18,
      head: [["Date", "New Leads"]],
      body: newLeadsByDay.map((d) => [
        format(parseISO(`${d.date}T12:00:00.000Z`), "yyyy-MM-dd"),
        d.count,
      ]),
      headStyles: { fillColor: accent, textColor: 255, fontStyle: "bold", fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [245, 245, 250] },
      margin: { left: 14, right: 14 },
    });
  } else {
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("New Enquiries by Day (Last 90 Days)", 14, afterSnapshot);
    autoTable(doc, {
      startY: afterSnapshot + 4,
      head: [["Date", "New Leads"]],
      body: newLeadsByDay.map((d) => [
        format(parseISO(`${d.date}T12:00:00.000Z`), "yyyy-MM-dd"),
        d.count,
      ]),
      headStyles: { fillColor: accent, textColor: 255, fontStyle: "bold", fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [245, 245, 250] },
      margin: { left: 14, right: 14 },
    });
  }

  // ── Footer on each page ──
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      `FlowCore Analytics  •  Page ${i} of ${pageCount}`,
      14,
      doc.internal.pageSize.height - 8,
    );
  }

  doc.save(`flowcore-report-${format(new Date(), "yyyy-MM-dd")}.pdf`);
}
