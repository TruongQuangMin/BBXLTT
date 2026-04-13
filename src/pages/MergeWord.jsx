import { useRef, useState } from "react";
import { fetchSheetAsObjects } from "../utils/sheets";
import { generateDocxFromTemplate } from "../utils/docx";
import { pickFolderOnce, saveBlobToFolder } from "../utils/saveFolder";

export default function MergeWord() {
  const [loading, setLoading] = useState(false);
  const folderRef = useRef(null);

  const chooseFolder = async () => {
    try {
      folderRef.current = await pickFolderOnce();
      alert("Đã chọn thư mục lưu!");
    } catch (e) {
      console.error(e);
      alert(e.message || "Không chọn được thư mục");
    }
  };

  const exportAllRowsToFolder = async () => {
    setLoading(true);
    try {
      if (!folderRef.current) {
        alert("Bạn cần chọn thư mục lưu trước!");
        return;
      }

      const spreadsheetId = "1S6EDfHlp-ClfruwjaNdBsfozSW2-dpmfmwFax3Hx5dI";
      const sheetName = "VTH";

      const rows = await fetchSheetAsObjects({ spreadsheetId, sheetName });
      if (!rows.length) {
        alert("Sheet không có dữ liệu");
        return;
      }

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];

        // Chuẩn bị dữ liệu cho từng dòng
        const data = {
          F_STT: r["Stt"] || "",
          F_TTHT: r["TTHT"] || "",
          F_NDSC: r["Nội dung sự cố"] || "",
          F_ADDRESS: r["Địa điểm thi công"] || "",
          F_START: r["Điểm đầu"] || "",
          F_END: r["Điểm cuối"] || "",
          F_C6FO: r["CQ 6Fo (mét)"] || "",
        };

        console.log("Dữ liệu chuẩn bị xuất:", data);

        // Sử dụng Object.keys() để lấy mảng các thuộc tính
        // const objectLength = Object.keys(myObject).length;

        // Lọc ra các key mà giá trị của nó "truthy" (không rỗng)
        // const realDataCount = Object.values(user).filter(value => value !== "" && value !== null && value !== undefined).length;

        const blob = await generateDocxFromTemplate({
          templateUrl: "/templates/Test.docx",
          data,
        });

        const safeName = (data.F_STT || `khach_${i + 1}`)
          .replace(/[\\/:*?"<>|]/g, "_")
          .trim();

        const fileName = `ĐNTT_${i + 1}_${safeName}.docx`;

        await saveBlobToFolder(folderRef.current, fileName, blob);
      }

      alert(`Đã lưu xong ${rows.length} file vào thư mục bạn chọn!`);
    } catch (e) {
      console.error(e);
      alert(e.message || "Xuất lỗi, xem console");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: 24, display: "grid", gap: 12, maxWidth: 520 }}>
      <button onClick={chooseFolder}>Chọn thư mục lưu (1 lần)</button>

      <button onClick={exportAllRowsToFolder} disabled={loading}>
        {loading ? "Đang xuất & lưu..." : "Xuất tất cả dòng và lưu vào thư mục"}
      </button>

      <div style={{ color: "#666", fontSize: 14 }}>
        * Chỉ hoạt động tốt trên Chrome/Edge, https hoặc localhost.
      </div>
    </div>
  );
}
