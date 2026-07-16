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

function pct(rate: number) {
  return `${(rate * 100).toFixed(1)}%`;
}

/** Download multi-sheet Excel workbook of live KPIs, snapshots, and daily enquiries. */
export async function exportToExcel(
  reports: ReportExportRow[],
  liveMetrics: LiveMetricsExport,
  newLeadsByDay: DailyLeadExport[],
) {
  const XLSX = await import("xlsx");

  const wb = XLSX.utils.book_new();

  const kpiRows = [
    ["Metric", "Value"],
    ["Total Leads", liveMetrics.totalLeads],
    ["Contacted Leads", liveMetrics.contactedLeads],
    ["Joined Customers", liveMetrics.joinedCustomers],
    ["Contact Rate", pct(liveMetrics.contactedRate)],
    ["Conversion Rate", pct(liveMetrics.conversionRate)],
  ];
  const wsKpi = XLSX.utils.aoa_to_sheet(kpiRows);
  wsKpi["!cols"] = [{ wch: 22 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsKpi, "Live KPI Summary");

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
  wsSnapshot["!cols"] = [{ wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, wsSnapshot, "Daily Snapshot Log");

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

  XLSX.writeFile(wb, `flowcore-report-${format(new Date(), "yyyy-MM-dd")}.xlsx`);
}

/** Download A4 PDF with KPI summary and report tables. */
export async function exportToPdf(
  reports: ReportExportRow[],
  liveMetrics: LiveMetricsExport,
  newLeadsByDay: DailyLeadExport[],
) {
  const { default: jsPDF } = await import("jspdf");
  const autoTableModule = await import("jspdf-autotable");
  const autoTable = autoTableModule.default;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const generatedOn = format(new Date(), "PPP");
  const accent: [number, number, number] = [99, 102, 241];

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
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Live KPI Summary", 14, 34);

  autoTable(doc, {
    startY: 38,
    head: [["Metric", "Value"]],
    body: [
      ["Total Leads", String(liveMetrics.totalLeads)],
      ["Contacted Leads", String(liveMetrics.contactedLeads)],
      ["Joined Customers", String(liveMetrics.joinedCustomers)],
      ["Contact Rate", pct(liveMetrics.contactedRate)],
      ["Conversion Rate", pct(liveMetrics.conversionRate)],
    ],
    headStyles: {
      fillColor: accent,
      textColor: 255,
      fontStyle: "bold",
      fontSize: 9,
    },
    bodyStyles: { fontSize: 9 },
    alternateRowStyles: { fillColor: [245, 245, 250] },
    columnStyles: { 0: { fontStyle: "bold" } },
    margin: { left: 14, right: 14 },
  });

  const afterKpi =
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
      .finalY + 10;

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
    headStyles: {
      fillColor: accent,
      textColor: 255,
      fontStyle: "bold",
      fontSize: 9,
    },
    bodyStyles: { fontSize: 9 },
    alternateRowStyles: { fillColor: [245, 245, 250] },
    margin: { left: 14, right: 14 },
  });

  const afterSnapshot =
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
      .finalY + 10;

  const enquiryTitle = "New Enquiries by Day (Last 90 Days)";
  const enquiryBody = newLeadsByDay.map((d) => [
    format(parseISO(`${d.date}T12:00:00.000Z`), "yyyy-MM-dd"),
    d.count,
  ]);

  if (afterSnapshot > 260) {
    doc.addPage();
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(enquiryTitle, 14, 14);
    autoTable(doc, {
      startY: 18,
      head: [["Date", "New Leads"]],
      body: enquiryBody,
      headStyles: {
        fillColor: accent,
        textColor: 255,
        fontStyle: "bold",
        fontSize: 9,
      },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [245, 245, 250] },
      margin: { left: 14, right: 14 },
    });
  } else {
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(enquiryTitle, 14, afterSnapshot);
    autoTable(doc, {
      startY: afterSnapshot + 4,
      head: [["Date", "New Leads"]],
      body: enquiryBody,
      headStyles: {
        fillColor: accent,
        textColor: 255,
        fontStyle: "bold",
        fontSize: 9,
      },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [245, 245, 250] },
      margin: { left: 14, right: 14 },
    });
  }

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
