export function downloadExpensesCsv(expenses, members, groupName = "splitease") {
  const names = Object.fromEntries(members.map((m) => [m.id, m.name]));
  const escapeCsv = (val) => `"${String(val ?? "").replaceAll('"', '""')}"`;

  const headers = [
    "Date",
    "Title",
    "Category",
    "Paid By",
    "Amount",
    "Split Mode",
    "Split With",
    "Type",
  ];

  const rows = expenses.map((e) => [
    new Date(e.createdAt).toLocaleDateString(),
    e.title,
    e.isSettlement ? "Settlement" : e.category,
    names[e.paidBy] || e.paidBy,
    e.amount,
    e.splitMode || "equal",
    (e.splitBetween || []).map((id) => names[id] || id).join("; "),
    e.isSettlement ? "Settlement" : "Expense",
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsv).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${groupName.toLowerCase().replace(/\s+/g, "-")}-expenses.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportSummaryPdf() {
  window.print();
}