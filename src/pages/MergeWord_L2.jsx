import { useState } from "react";
import { fetchSheetAsObjects } from "../utils/sheets";
import { generateDocxFromTemplate } from "../utils/docx";

export default function MergeWord() {
  const [loading, setLoading] = useState(false);

  const handleExportFromSheet = async () => {
    setLoading(true);
    try {
      const spreadsheetId = "1S6EDfHlp-ClfruwjaNdBsfozSW2-dpmfmwFax3Hx5dI"; // 👈 thay
      const sheetName = "VTH"; // 👈 thay

      const rows = await fetchSheetAsObjects({
        spreadsheetId,
        sheetName,
      });

      if (!rows.length) {
        alert("Sheet không có dữ liệu");
        return;
      }

      // lấy dòng đầu tiên (test)
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];

        const data = [
          { STT: 1, HO_TEN: "Nguyễn Văn A", CCCD: "111" },
          { STT: 2, HO_TEN: "Trần Văn B", CCCD: "222" },
          { STT: 3, HO_TEN: "Lê Văn C", CCCD: "333" },
        ];

        await generateDocxFromTemplate({
          templateUrl: "/templates/Test.docx",
          data: { data },
          outputFileName: `ĐNTT.docx`,
        });
      }
    } catch (err) {
      console.error(err);
      alert("Có lỗi xảy ra, xem console");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div style={{ maxWidth: 700, margin: "40px auto", fontFamily: "Arial" }}>
        <h1>Xuất ĐNTT từ Google Sheet</h1>
      </div>

      <div style={{ padding: 24 }}>
        <button onClick={handleExportFromSheet} disabled={loading}>
          {loading ? "Đang lấy dữ liệu..." : "Xuất Word từ Google Sheet"}
        </button>
      </div>
    </>

  );
}
