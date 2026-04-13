import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import { saveAs } from "file-saver";

export async function generateDocxFromTemplate({
  templateUrl,
  data,
  loop,
}) {
  // 1) Tải template docx
  const res = await fetch(templateUrl);
  if (!res.ok) {
    throw new Error(`Không tải được template: ${templateUrl}`);
  }
  const arrayBuffer = await res.arrayBuffer();

  // 2) Nạp docx (zip)
  const zip = new PizZip(arrayBuffer);

  // 3) Render bằng docxtemplater
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
  });

  // doc.setData(data);
  // doc.setData({
  //   DS: data
  // });

  try {
    doc.render(data);
  } catch (err) {
    // Lỗi thường do placeholder bị tách (do format trong Word)
    console.error("Docxtemplater render error:", err);
    throw new Error(
      "Render lỗi. Kiểm tra placeholder {{...}} trong Word có bị tách do bôi đậm/đổi font không."
    );
  }

  // 4) Xuất file docx
  // const outBlob = doc.getZip().generate({
  //   type: "blob",
  //   mimeType:
  //     "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  // });

  // saveAs(outBlob, outputFileName);

  //Cách lưu 2 (nếu không dùng file-saver)
  const blob = doc.getZip().generate({
    type: "blob",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });

  return blob;
}
