import { useRef, useState } from "react";
import { fetchSheetAsObjects } from "../utils/sheets";
import { generateDocxFromTemplate } from "../utils/docx";
import { pickFolderOnce, saveBlobToFolder } from "../utils/saveFolder";

export default function MergeWord() {
  const [loading, setLoading] = useState(false);
  const folderRef = useRef(null);
  // const data = {
  //   // rows: []
  // };
  const loop = {
    items: []
  };

  const chooseFolder = async () => {
    try {
      folderRef.current = await pickFolderOnce();
      alert("Đã chọn thư mục lưu!");
    } catch (e) {
      console.error(e);
      alert(e.message || "Không chọn được thư mục");
    }
  };

  //Hàm hiển thị dữ liệu lấy từ Google Sheet
  const showData = async () => {
    const spreadsheetId = "1S6EDfHlp-ClfruwjaNdBsfozSW2-dpmfmwFax3Hx5dI";
    const sheetName = "Unpivot";

    //Lấy dữ liệu từ Google Sheet
    const rows = await fetchSheetAsObjects({ spreadsheetId, sheetName });
    if (!rows.length) {
      alert("Sheet không có dữ liệu");
      return;
    }

    console.log("Dữ liệu lấy từ Sheet:", rows);
  };

  const exportAllRowsToFolder = async () => {
    setLoading(true);
    try {
      if (!folderRef.current) {
        alert("Bạn cần chọn thư mục lưu trước!");
        return;
      }

      const spreadsheetId = "1S6EDfHlp-ClfruwjaNdBsfozSW2-dpmfmwFax3Hx5dI";
      const sheetName = "Unpivot";

      //Lấy dữ liệu từ Google Sheet
      const rows = await fetchSheetAsObjects({ spreadsheetId, sheetName });
      if (!rows.length) {
        alert("Sheet không có dữ liệu");
        return;
      }

      //Duyệt từng dòng để xuất file
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const r2 = rows[i + 1];
        const soBBHienTai = r["Số BB"];
        const soBBKeTiep = r2 ? r2["Số BB"] : "Trống";

        // console.log(soBBHienTai, soBBKeTiep, soBBHienTai != soBBKeTiep, data.length, loop.items.length);
        // console.log(r, r2);
        // console.log("Thông tin:", JSON.parse(JSON.stringify(data.rows)), JSON.parse(JSON.stringify(loop.items)));

        loop.items.push({
          DIEMDAU: r["Điểm đầu"],
          DIEMCUOI: r["Điểm cuối"],
          VATTU: r["Loại vật tư"],
          SOLUONG: r["Số lượng"],
        });
        // data.rows.push({
        //   SBB: r["Số BB"],
        //   NDSC: r["Nội dung"],
        //   DIADIEM: r["Địa điểm"],

        // });



        if (soBBKeTiep == soBBHienTai) {

          continue; // Nếu số BB của dòng tiếp theo giống với dòng hiện tại, thì bỏ qua phần tạo file và lưu, chuyển sang dòng tiếp theo
        }
        else {
          var data = {
            SBB: r["Số BB"],
            NDSC: r["Nội dung"],
            DIADIEM: r["Địa điểm"],
            items: loop.items,
          }

          const blob = await generateDocxFromTemplate({
            templateUrl: "/templates/BBXLTT_Template.docx",
            data,
          });

          //Tạo tên file an toàn
          const fileName = `BBXLTT_${r["Stt"]}.docx`;
          await saveBlobToFolder(folderRef.current, fileName, blob);

          data = []; // Xóa dữ liệu cũ trong mảng
          loop.items.length = 0; // Xóa dữ liệu cũ trong mảng

          continue; // Bỏ qua phần tạo file và lưu, chuyển sang dòng tiếp theo
        }


        // ----------------CŨ----------------
        // if (soBBKeTiep != soBBHienTai) {

        //   data.rows.length = 0; // Xóa dữ liệu cũ trong mảng
        //   loop.items.length = 0; // Xóa dữ liệu cũ trong mảng

        //   //Gán vào mảng data.
        //   data.rows.push({
        //     SBB: r["Số BB"],
        //     NDSC: r["Nội dung"],
        //     DIADIEM: r["Địa điểm"],
        //   });

        //   loop.items.push({
        //     DIADIEM: r["Địa điểm"],
        //     DIEMDAU: r["Điểm đầu"],
        //     DIEMCUOI: r["Điểm cuối"],
        //     VATTU: r["Loại vật tư"],
        //     SOLUONG: r["Số lượng"],
        //   });
        //   // console.log("Thông tin:", JSON.parse(JSON.stringify(data.rows)), JSON.parse(JSON.stringify(loop.items)));

        // } else {
        //   //Gán vào mảng data.
        //   data.rows.push({
        //     SBB: r["Số BB"],
        //     NDSC: r["Nội dung"],
        //     DIADIEM: r["Địa điểm"],
        //   });

        //   loop.items.push({
        //     DIEMDAU: r["Điểm đầu"],
        //     DIEMCUOI: r["Điểm cuối"],
        //     VATTU: r["Loại vật tư"],
        //     SOLUONG: r["Số lượng"],
        //   });
        //   // console.log("Thông tin:", JSON.parse(JSON.stringify(data.rows)), JSON.parse(JSON.stringify(loop.items)));
        //   continue;
        // }


        //Nếu số BB của dòng tiếp theo giống với dòng hiện tại, thì thêm vào mảng data.
        // if (soBBKeTiep === soBBHienTai) {
        //   data.rows.push({
        //     SBB: r2["Số BB"],
        //     NDSC: r2["Nội dung"],
        //     DIADIEM: r2["Địa điểm"],
        //     DIEMDAU: r2["Điểm đầu"],
        //     DIEMCUOI: r2["Điểm cuối"],
        //     VATTU: r2["Loại vật tư"],
        //     SOLUONG: r2["Số lượng"],
        //   });
        // }

        //console.log(data);

        //Tạo file docx từ template và dữ liệu
        // const blob = await generateDocxFromTemplate({
        //   templateUrl: "/templates/BBXLTT_Template.docx",
        //   data,
        //   loop,
        // });

        // //Tạo tên file an toàn
        // const fileName = `ĐNTT_${i + 1}.docx`;
        // await saveBlobToFolder(folderRef.current, fileName, blob);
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

      <button onClick={showData}>Click to show</button>

      <div style={{ color: "#666", fontSize: 14 }}>
        * Chỉ hoạt động tốt trên Chrome/Edge, https hoặc localhost.
      </div>
    </div>
  );
}
