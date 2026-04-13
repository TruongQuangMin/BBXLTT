import { useState } from "react";
import { generateDocxFromTemplate } from "../utils/docx";

export default function MergeWord() {
  const [form, setForm] = useState({
    ten: "Nguyễn Văn A",
    stt: "012345678901",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleExport = async () => {
    // Template trong public
    const templateUrl = "./public/templates/Test.docx";
    // console.log(form.HO_TEN);
    // console.log(form.STT);

    await generateDocxFromTemplate({
      templateUrl,
      data: form,
      outputFileName: `test_${form.ten || "khachhang"}.docx`,
    });
  };

  return (
    <div style={{ maxWidth: 700, margin: "40px auto", fontFamily: "Arial" }}>
      <h2>Merge Word (.docx) trong React</h2>

      <div style={{ display: "grid", gap: 12 }}>
        <label>
          Họ tên {"{{ten}}"}
          <input
            name="ten"
            value={form.ten}
            onChange={handleChange}
            style={{ width: "100%", padding: 10, marginTop: 6 }}
          />
        </label>

        <label>
          CCCD {"{{stt}}"}
          <input
            name="stt"
            value={form.stt}
            onChange={handleChange}
            style={{ width: "100%", padding: 10, marginTop: 6 }}
          />
        </label>

        <button
          onClick={handleExport}
          style={{
            padding: 10,
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          Xuất file Word đã điền
        </button>

        <p style={{ color: "#666" }}>
          Lưu ý: Trong Word template phải có các placeholder đúng y chang:{" "}
          <b>{"{{HO_TEN}}"}</b>, <b>{"{{CCCD}}"}</b>,{" "}
          <b>{"{{DIA_CHI}}"}</b>, <b>{"{{NGAY}}"}</b>.
        </p>
      </div>
    </div>
  );
}
