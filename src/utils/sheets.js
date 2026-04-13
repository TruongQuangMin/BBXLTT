function gvizResponseToJson(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  return JSON.parse(text.slice(start, end + 1));
}

export async function fetchSheetAsObjects({ spreadsheetId, sheetName }) {
  const url =
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?` +
    `tqx=out:json&sheet=${encodeURIComponent(sheetName)}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("Không đọc được Google Sheet (kiểm tra publish/share)");
  }

  const text = await res.text();
  const json = gvizResponseToJson(text);

  const headers = json.table.cols.map((c, i) =>
    (c.label || `COL_${i}`).trim()
  );

  const rows = json.table.rows;

  return rows.map((r) => {
    const obj = {};
    r.c.forEach((cell, i) => {
      obj[headers[i]] = cell && cell.v != null ? String(cell.v) : "";
    });
    return obj;
  });
}
