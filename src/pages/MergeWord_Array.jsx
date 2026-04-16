import { useRef, useState } from "react";
import { fetchSheetAsObjects } from "../utils/sheets";
import { generateDocxFromTemplate } from "../utils/docx";
import { pickFolderOnce, saveBlobToFolder } from "../utils/saveFolder";
import ActionPanel from "../components/Export";
import ReactLoading from "react-loading";

export default function MergeWord() {
  const [folderName, setFolderName] = useState("");
  const [loading, setLoading] = useState(false);
  const folderRef = useRef(null);
  // const data = {
  //   // rows: []
  // };
  const loop = {
    items: []
  };

  // Hàm gửi dữ liệu chọn sheet và thời gian của sheet Unpivot
  // Gợi ý: Dùng timout để cập nhật dữ liệu trước khi lấy dữ liệu từ sheet Unpivot.

  const exportAllRowsToFolder = async () => {
    setLoading(true);
    try {
      if (!folderRef.current) {
        alert("Bạn cần chọn thư mục lưu trước!");
        return;
      }

      const spreadsheetId = "1nQGHJCOyHoVWnPjirJNMZgV8cahJKyZJKPysjGyynCA";
      const sheetName = "Unpivot";



      //Lấy dữ liệu từ Google Sheet
      const rows = await fetchSheetAsObjects({ spreadsheetId, sheetName });
      if (!rows.length) {
        alert("Sheet không có dữ liệu");
        return;
      }

      var stt = 1;

      //Duyệt từng dòng để xuất file
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const r2 = rows[i + 1];
        const soBBHienTai = r["Số BB"];
        const soBBKeTiep = r2 ? r2["Số BB"] : "Trống";
        var THT = "";
        var toTruong = "";
        var donVi = "";
        var sep = "";
        var chucvu = "";

        // console.log(soBBHienTai, soBBKeTiep, soBBHienTai != soBBKeTiep, data.length, loop.items.length);
        // console.log(r, r2);
        // console.log("Thông tin:", JSON.parse(JSON.stringify(data.rows)), JSON.parse(JSON.stringify(loop.items)));

        // Xử lý thông tin vật tư và đơn vị tính
        const donviTinh = r["Loại vật tư"] || "";
        const match = donviTinh.match(/^(.*)\s+\(([^()]*)\)$/);

        // Nếu có khớp, match[1] sẽ là phần vật tư, match[2] sẽ là phần đơn vị tính
        const vatTu = match ? match[1].trim() : donviTinh.trim();
        donVi = match ? match[2].trim() : "";

        // Xử lý thông tin ngày tháng
        const ngayThang = r["Ngày"];
        const ngay = ngayThang ? ngayThang.split("/")[0] : "";
        const thang = ngayThang ? ngayThang.split("/")[1] : "";
        const nam = ngayThang ? ngayThang.split("/")[2] : "";

        //
        if (r["TTHT"] == "THT3") {
          THT = "3";
          toTruong = "Nguyễn Minh Anh";
          sep = "Kim Hồng Vi Phúc";
          chucvu = "Q.Giám đốc";
        } else if (r["TTHT"] == "THT4") {
          THT = "4";
          toTruong = "Nguyễn Việt Sử";
          sep = "Kim Hồng Vi Phúc";
          chucvu = "Q.Giám đốc";
        } else if (r["TTHT"] == "THT5") {
          THT = "5";
          toTruong = "Lê Minh Nguyên Triều";
          sep = "soctrang";
          chucvu = "P.Giám đốc";
        } else if (r["TTHT"] == "THT6") {
          THT = "6";
          toTruong = "Trần Quốc Thắng";
          sep = "soctrang";
          chucvu = "P.Giám đốc";
        } else if (r["TTHT"] == "THT1") {
          THT = "1";
          toTruong = "Nguyễn Trình Thế Tính";
          sep = "CANTHO";
          chucvu = "P.Giám đốc";
        } else if (r["TTHT"] == "THT2") {
          THT = "2";
          toTruong = "Lê Thế Minh";
          sep = "CANTHO";
          chucvu = "P.Giám đốc";
        }

        console.log("THT", r["TTHT"]);
        // console.log("Ngày", ngay, "- thang ", thang, "- nam", nam);
        // console.log("Vật tư:", JSON.parse(JSON.stringify(vatTu)));

        // Thêm thông tin vào mảng items của loop
        loop.items.push({
          STT: stt,
          DATE: r["Ngày"],
          DIEMDAU: r["Điểm đầu"],
          DIEMCUOI: r["Điểm cuối"],
          VATTU: vatTu,
          DONVI: donVi,
          SOLUONG: r["Số lượng"],
        });

        console.log("Thông tin items:", JSON.parse(JSON.stringify(loop.items)));


        if (soBBKeTiep == soBBHienTai) {
          stt++;
          continue; // Nếu số BB của dòng tiếp theo giống với dòng hiện tại, thì bỏ qua phần tạo file và lưu, chuyển sang dòng tiếp theo
        }
        else {
          var data = {
            SBB: r["Số BB"],
            NDSC: r["Nội dung"],
            DIADIEM: r["Địa điểm"],
            NGAY: ngay,
            THANG: thang,
            NAM: nam,
            HATANG: THT,
            TOTRUONG: toTruong,
            SEP: sep,
            CHUCVU: chucvu,
            KYTEN: chucvu.toUpperCase(),
            items: loop.items,
          }

          const blob = await generateDocxFromTemplate({
            templateUrl: "/templates/BBXLTT_Template.docx",
            data,
          });

          //Tạo tên file an toàn
          const fileName = `BBNT_${r["Stt"]}.docx`;
          await saveBlobToFolder(folderRef.current, fileName, blob);

          data = []; // Xóa dữ liệu cũ trong mảng
          loop.items.length = 0; // Xóa dữ liệu cũ trong mảng

          stt = 1; // Reset lại số thứ tự cho dòng tiếp theo
          continue; // Bỏ qua phần tạo file và lưu, chuyển sang dòng tiếp theo
        }
      }
      alert(`Đã lưu xong ${rows.length} file vào thư mục bạn chọn!`);
    } catch (e) {
      console.error(e);
      alert(e.message || "Xuất lỗi, xem console");
    } finally {
      setLoading(false);
    }
  };

  const chooseFolder = async () => {
    try {
      const handle = await window.showDirectoryPicker();
      folderRef.current = handle;

      setFolderName(handle.name); // lưu tên thư mục
    } catch (err) {
      console.error(err);
    }
  };

  const showData = () => {
    console.log(folderRef.current);
  };

  return (
    <div>
      <h1>Vật tư</h1>

      <ActionPanel
        folderName={folderName}
        loading={loading}
        chooseFolder={chooseFolder}
        exportAllRowsToFolder={exportAllRowsToFolder}
        showData={showData}
      />
    </div>
  );

  // return (
  //   <>
  //     <div style={{ padding: 24, display: "grid", gap: 12, maxWidth: 520 }}>

  //       <button
  //         onClick={chooseFolder}
  //         // disabled={!!folderName}
  //         // style={{
  //         //   opacity: folderName ? 0.5 : 1,
  //         //   cursor: folderName ? "not-allowed" : "pointer"
  //         // }}
  //       >
  //         {folderName ? `📁 Đã chọn: ${folderName}` : "Chọn thư mục lưu (1 lần)"}
  //       </button>

  //       <button
  //         onClick={exportAllRowsToFolder}
  //         disabled={loading}
  //       >
  //         {loading ? "⏳ Đang xuất file..." : "Xuất tất cả dòng và lưu vào thư mục"}
  //       </button>

  //       <button onClick={showData}>Nhập thông tin quyết toán vật tư</button>

  //       <button onClick={showData}>Click to show</button>

  //       <div style={{ color: "#666", fontSize: 14 }}>
  //         * Chỉ hoạt động tốt trên Chrome/Edge, https hoặc localhost.
  //       </div>
  //     </div>

  //     {loading && (
  //       <div
  //         style={{
  //           position: "fixed",
  //           top: 0,
  //           left: 0,
  //           width: "100%",
  //           height: "100%",
  //           background: "rgba(0,0,0,0.4)",
  //           display: "flex",
  //           alignItems: "center",
  //           justifyContent: "center",
  //           color: "#fff",
  //           fontSize: 20,
  //           zIndex: 999
  //         }}
  //       >
  //         ⏳ Đang tạo file Word...
  //       </div>
  //     )}
  //   </>
  // );
}
