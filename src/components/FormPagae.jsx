import { useState, useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const APPS_SCRIPT_URL_GET_TILTE = import.meta.env.VITE_APPS_SCRIPT_URL;

const emptyItem = () => ({ id: Date.now() + Math.random(), name: "", quantity: "" });

// Mẫu dữ liệu ban đầu cho form
const initForm = {
  stt: "", ttht: "", ngay: "", soBB: "",
  noiDung: "", diaDiem: "", toaDau: "", toaCuoi: "",
  items: [emptyItem()],
};
var tht = "";
var dt = "";


export default function VatTuForm() {
  // ═══ STATE QUẢN LÝ FORM ═══
  const [form, setForm] = useState(initForm);           // Dữ liệu form chính
  const [validated, setValidated] = useState(false);   // Trạng thái validation
  const [status, setStatus] = useState("idle");         // idle | loading | success | error
  const [errMsg, setErrMsg] = useState("");             // Thông báo lỗi

  // ═══ STATE QUẢN LÝ VẬT TƯ ═══
  const [vatTuList, setVatTuList] = useState([]);       // Danh sách vật tư fetch từ Google Sheets
  const [thtList, setthtList] = useState([]);       // Danh sách TTHT fetch từ Google Sheets
  const [dataList, setDataList] = useState([]);       // Danh sách TTHT fetch từ Google Sheets
  const [unpivotList, setUnpivotList] = useState([]);     // Danh sách Unpivot fetch từ Google Sheets
  const [fetchStateVatTu, setFetchStateVatTu] = useState("idle"); // Trạng thái fetch vật tư
  const [fetchStateTht, setFetchStateTht] = useState("idle"); // Trạng thái fetch TTHT
  const [fetchStateUnpivot, setFetchStateUnpivot] = useState("idle"); // Trạng thái fetch Unpivot
  const [latestSoBB, setLatestSoBB] = useState("idle"); // Số biên bản mới nhất từ dữ liệu Unpivot (để tự động điền vào form)
  const [fetchStt, setFetchStt] = useState("idle"); // Trạng thái fetch số biên bản mới nhất khi chọn THT (để hiển thị spinner ở input Số BB)

  // ═══ STATE QUẢN LÝ BẢN ĐỒ CHỌN TỌA ĐỘ ═══
  const [mapPickerOpen, setMapPickerOpen] = useState(false);           // Mở/đóng dialog bản đồ
  const [mapTarget, setMapTarget] = useState("toaDau");                // Xác định field nào được chỉnh sửa (toaDau hoặc toaCuoi)
  const [mapPosition, setMapPosition] = useState({ lat: 10.0387568, lng: 105.7880306 }); // Vị trí marker trên bản đồ 10.038756886989468, 105.78803068462489

  // ═══ REFS CHO BẢN ĐỒ ═══
  const mapContainerRef = useRef(null);  // Container chứa bản đồ
  const mapInstanceRef = useRef(null);   // Instance của Leaflet map
  const mapMarkerRef = useRef(null);     // Marker (điểm chọn) trên bản đồ

  // Lấy danh sách vật tư khả dụng, loại trừ những cái đã dùng ở hàng khác
  const getAvailableVatTu = (item) =>
    vatTuList.filter(vt => !usedNames.includes(vt.name) || vt.name === item.name);

  // Parse chuỗi tọa độ "lat, lng" thành object { lat, lng }
  const parseCoordinates = (value) => {
    const match = value?.match(/(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
    return match ? { lat: Number(match[1]), lng: Number(match[2]) } : null;
  };

  const toLatLngLiteral = (value) => {
    if (!value) return null;

    const lat = typeof value.lat === "function" ? value.lat() : value.lat;
    const lng = typeof value.lng === "function" ? value.lng() : value.lng;

    return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  };

  // Lấy số biên bản mới nhất từ dữ liệu Unpivot để tự động điền vào form
  const getLastEntry = (data) => {
    if (!data || data.length === 0) return { sbb: 1, stt: 1 };
    const lasted = data.at(-1); // Lấy phần tử cuối cùng của mảng
    const stt = Number(lasted["Stt"] || 0) + 1; // Lấy giá trị số từ cột "Stt", mặc định là 0 nếu không có
    const sbb = Number((lasted["Số BB"]?.match(/^([^/]+)/))?.[1] || 0);   // Regex để lấy phần số trước dấu "/"

    // console.log("Số BB mới nhất từ dữ liệu Unpivot:", lasted["Stt"]);

    const sbbNew = sbb + 1;

    return { sbb: sbbNew, stt };
  };

  // Mở dialog chọn tọa độ, nạp vị trí cũ nếu có
  const openMapPicker = (target) => {
    setMapTarget(target);
    const coords = parseCoordinates(form[target]);
    if (coords) setMapPosition(coords);
    setMapPickerOpen(true);
  };

  const resetMapRefs = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
      mapMarkerRef.current = null;
    }
  };

  // Đóng dialog chọn tọa độ
  const closeMapPicker = () => {
    resetMapRefs();
    setMapPickerOpen(false);
  };

  // Lưu tọa độ đã chọn vào form và đóng dialog
  const confirmMapPosition = () => {
    setForm(f => ({
      ...f,
      [mapTarget]: `${mapPosition.lat.toFixed(6)}, ${mapPosition.lng.toFixed(6)}`,
    }));
    closeMapPicker();
  };

  // Hàm tự động điền số biên bản mới dựa trên tổ hạ tầng đã chọn và số biên bản mới nhất
  const fillSttSoBB = async (selectedTht) => {
    setLatestSoBB("loading"); // Reset số biên bản mới nhất trước khi fetch
    setFetchStt("loading");
    const regex = selectedTht.match(/(\d+)\s*$/)?.[1];
    if (!regex) return "";

    const toht = `THT${regex}`;
    tht = toht; // Cập nhật biến toàn cục để sử dụng trong chooseSheet

    try {
      const dt = await chooseSheet(toht);
      console.log("Dữ liệu lấy từ sheet " + toht + ":", dt);

      const soBB = getLastEntry(dt);
      console.log("Số BB mới nhất từ sheet " + toht + ":", soBB.sbb);

      const newSoBB = `${soBB.sbb}/TTHT-${toht}-BBXLTT`;

      console.log("Số BB mới được tạo:", newSoBB);
      setFetchStt("idle");
      set("stt", soBB.stt);
      setLatestSoBB();
      set("soBB", newSoBB);
      return newSoBB;
    } catch (error) {
      console.error("Lỗi khi lấy dữ liệu sheet:", error);
      return "";
    }
  };

  //============= Hàm xử lý chọn sheet lấy dữ liệu(để lấy số BB gần nhất) ===============
  const chooseSheet = async (sheetName) => {
    const res = await fetch(APPS_SCRIPT_URL_GET_TILTE + "?action=" + sheetName);
    const r = await res.json();

    if (r.success) {
      // console.log("Danh sách vật tư đã tải:", r.data);
      return r.data; // quan trọng
    }

    throw new Error("Không lấy được dữ liệu từ sheet");

  }

  // Style tùy chỉnh cho react-select (nếu sử dụng sau này)
  const customSelectStyles = {
    control: base => ({ ...base, minHeight: 38, borderRadius: 8 }),
    valueContainer: base => ({ ...base, padding: "4px 8px" }),
    indicatorsContainer: base => ({ ...base, height: 38 }),
    input: base => ({ ...base, margin: 0, padding: 0 }),
    placeholder: base => ({ ...base, margin: 0 }),
  };

  // ═══ EFFECT 1: LOAD BOOTSTRAP CSS ═══
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css";
    document.head.appendChild(link);
    return () => document.head.removeChild(link);
  }, []);


  // ── Fetch danh sách vật tư từ Apps Script (doGet) ──
  useEffect(() => {
    setFetchStateVatTu("loading");
    fetch(APPS_SCRIPT_URL_GET_TILTE + "?action=vatTu")
      .then(r => r.json())
      .then(data1 => {
        if (data1.success) {
          setVatTuList(data1.vatTu);
          setFetchStateVatTu("idle");
          // console.log("Danh sách vật tư đã tải:", data1.vatTu);
          // console.log("URL:", APPS_SCRIPT_URL_GET_TILTE + "?sheetName=" + tht);
        } else {
          setFetchStateVatTu("error");
        }
      })
      .catch(() => setFetchStateVatTu("error"));
  }, []);

  //--Fetch tất cả dữ liệu từ Apps Script (doGetAll) để lấy danh sách TTHT--//
  useEffect(() => {
    setFetchStateTht("loading");
    // console.log("Bắt đầu fetch dữ liệu TTHT từ:", APPS_SCRIPT_URL_GET_TILTE);

    fetch(APPS_SCRIPT_URL_GET_TILTE + "?action=Tổ HT")
      .then(res => res.json())
      .then(tht => {
        if (tht.success) {
          setthtList(tht.data);
          setFetchStateTht("idle");
          // console.log("Dữ liệu THT:", tht.data); // Đây là toàn bộ hàng dữ liệu của bạn
        }
      })
      .catch(() => setFetchStateTht("error"));
  }, []);

  //--Fetch tất cả dữ liệu từ Apps Script (doGetUnpivot) để lấy dữ liệu Unpivot--//
  useEffect(() => {
    setFetchStateTht("loading");
    // console.log("Bắt đầu fetch dữ liệu Unpivot từ:", APPS_SCRIPT_URL_GET_TILTE);

    fetch(APPS_SCRIPT_URL_GET_TILTE + "?action=Unpivot")
      .then(res => res.json())
      .then(unpivot => {
        if (unpivot.success) {
          setUnpivotList(unpivot.data);
          setFetchStateUnpivot("idle");
          const lastSoBB = getLastEntry(unpivot.data);

          // console.log("Dữ liệu Unpivot:", lastSoBB); // Đây là toàn bộ hàng dữ liệu của bạn
        }
      })
      .catch(() => setFetchStateUnpivot("error"));
  }, []);


  // ═══ EFFECT 2: KHỞI TẠO BẢN ĐỒ LEAFLET ═══
  useEffect(() => {
    if (!mapPickerOpen || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current, {
        center: mapPosition,
        zoom: 13,
        scrollWheelZoom: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(mapInstanceRef.current);

      mapMarkerRef.current = L.marker(mapPosition, { draggable: true }).addTo(mapInstanceRef.current);
      mapMarkerRef.current.on("dragend", () => {
        const latLng = mapMarkerRef.current.getLatLng();
        setMapPosition({ lat: latLng.lat, lng: latLng.lng });
      });

      mapInstanceRef.current.on("click", (event) => {
        const { lat, lng } = event.latlng;
        mapMarkerRef.current.setLatLng(event.latlng);
        setMapPosition({ lat, lng });
      });

      setTimeout(() => mapInstanceRef.current.invalidateSize(), 0);
    } else {
      mapInstanceRef.current.setView(mapPosition, mapInstanceRef.current.getZoom());
      if (mapMarkerRef.current) {
        mapMarkerRef.current.setLatLng(mapPosition);
      }
    }

    return () => {
      if (!mapPickerOpen) resetMapRefs();
    };
  }, [mapPickerOpen, mapPosition]);

  // ═══ HÀM CHUNG ═══
  // Cập nhật giá trị field trong form
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));



  const setItem = (id, k, v) =>
    setForm(f => ({
      ...f,
      items: f.items.map(i => i.id === id ? { ...i, [k]: v } : i),
    }));

  // Thêm một hàng vật tư mới
  const addItem = () => setForm(f => ({ ...f, items: [...f.items, emptyItem()] }));

  // Xoá hàng vật tư theo ID
  const removeItem = (id) => setForm(f => ({ ...f, items: f.items.filter(i => i.id !== id) }));

  // Lấy danh sách tên vật tư đã dùng (để loại trừ đã chọn ở hàng khác)
  const usedNames = form.items.map(i => i.name).filter(Boolean);

  // ═══ XỬ LÝ SUBMIT FORM ═══
  // Gửi dữ liệu lên Google Sheets thông qua Apps Script
  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidated(true);
    if (!e.currentTarget.checkValidity()) return;

    setStatus("loading");
    setErrMsg("");


    // Chuẩn bị dữ liệu payload
    const payload = {
      stt: form.stt, ttht: form.ttht, ngay: form.ngay, soBB: form.soBB,
      noiDung: form.noiDung, diaDiem: form.diaDiem,
      toaDau: form.toaDau, toaCuoi: form.toaCuoi,
      vatTuItems: form.items.filter(i => i.name), // Chỉ gửi những hàng có vật tư
    };

    // console.log("URL:", APPS_SCRIPT_URL_GET_TILTE + "?sheetName='" + tht + "'");

    try {
      const response = await fetch(APPS_SCRIPT_URL_GET_TILTE + "?sheetName=" + tht, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });

      // if (!response.ok) {
      //   throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      // }


      // const result = await response.json();
      // console.log("Phản hồi từ Apps Script:", result);

      // if (!result.success) {
      //   throw new Error("Lỗi từ đây nè: " + result.message || "Lỗi từ Apps Script");
      // }

      console.log("Dữ liệu đã gửi:", payload);
      // Thành công
      setStatus("success");
      setTimeout(() => {
        setStatus("idle");
        setValidated(false);
        setForm({ ...initForm, items: [emptyItem()] });
      }, 3500);
    } catch (err) {
      setStatus("error");
      setErrMsg(err.message || "Không thể kết nối tới Google Sheets.");
    }
  };

  //====== Sheet Unpivot =======
  const handleExportUnpivot = async () => {
    try {
      const fech = await fetch(APPS_SCRIPT_URL_GET_TILTE + "?action=unpivot");
    } catch (e) { }
  }

  // ═══ RESET FORM ═══
  // Đặt lại tất cả giá trị về mặc định
  const handleReset = () => {
    setForm({ ...initForm, items: [emptyItem()] });
    setValidated(false);
    setStatus("idle");
    setErrMsg("");
  };

  const isLoading = status === "loading";

  // ═══ RENDER JSX ═══
  return (
    <div className="container-fluid py-4" style={{ maxWidth: 820 }}>
      <div className="card shadow-sm border-0">

        {/* ── Header ── */}
        <div className="card-header bg-primary text-white d-flex align-items-center gap-2 py-3">
          <div className="rounded-2 bg-white bg-opacity-25 d-flex align-items-center justify-content-center"
            style={{ width: 36, height: 36, flexShrink: 0 }}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <rect x="2" y="2" width="6" height="6" rx="1" fill="white" />
              <rect x="10" y="2" width="6" height="6" rx="1" fill="white" fillOpacity="0.5" />
              <rect x="2" y="10" width="6" height="6" rx="1" fill="white" fillOpacity="0.5" />
              <rect x="10" y="10" width="6" height="6" rx="1" fill="white" />
            </svg>
          </div>
          <div className="d-flex flex-column" style={{ lineHeight: 1 }}>
            <div className="fw-semibold" style={{ fontSize: 15 }}>Nhập thông tin vật tư</div>
            <div className="opacity-75" style={{ fontSize: 12 }}>Biên bản nghiệm thu</div>
          </div>
        </div>

        <div className="card-body p-3 p-md-4">

          {/* ── Banner lỗi fetch vật tư ── */}
          {fetchStateVatTu === "error" && (
            <div className="alert alert-warning d-flex align-items-center gap-2 py-2 mb-3" role="alert">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 2L14.5 13H1.5L8 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <line x1="8" y1="7" x2="8" y2="10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="8" cy="12" r="0.75" fill="currentColor" />
              </svg>
              <span className="small">Không tải được danh sách vật tư từ Google Sheets. Kiểm tra lại URL Apps Script.</span>
            </div>
          )}

          {/* ── Banner lỗi fetch TTHT ── */}
          {fetchStateTht === "error" && (
            <div className="alert alert-warning d-flex align-items-center gap-2 py-2 mb-3" role="alert">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 2L14.5 13H1.5L8 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <line x1="8" y1="7" x2="8" y2="10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="8" cy="12" r="0.75" fill="currentColor" />
              </svg>
              <span className="small">Không tải được danh sách THT từ Google Sheets. Kiểm tra lại URL Apps Script và cấu trúc dữ liệu.</span>
            </div>
          )}

          <form noValidate className={validated ? "was-validated" : ""} onSubmit={handleSubmit}>

            {/* ── Thông tin chung ── */}
            <div className="mb-4">
              <p className="text-uppercase text-secondary fw-semibold mb-3"
                style={{ fontSize: 14, letterSpacing: "0.08em", borderBottom: "1px solid #e9ecef", paddingBottom: 8 }}>
                Thông tin chung
              </p>
              <div className="row g-3">
                <div className="col-6 col-md-4">
                  <label className="form-label small fw-medium">STT</label>
                  {fetchStt === "loading" && (
                    <span className="ms-2 spinner-border spinner-border-sm text-secondary" style={{ width: 12, height: 12, borderWidth: 2 }} />
                  )}
                  <input className="form-control form-control-sm"
                    value={form.stt} onChange={e => set("stt", e.target.value)} placeholder="Tự động điền STT" disabled />
                </div>
                <div className="col-6 col-md-4">
                  <label className="form-label small fw-medium">Tổ Hạ Tầng<span className="text-danger">*</span></label>
                  <select
                    required
                    className="form-control form-control-sm"
                    value={form.ttht}
                    onChange={e => {
                      const selectedTht = e.target.value;
                      set("ttht", selectedTht);
                      const fillSoBB = fillSttSoBB(selectedTht);
                      // set("soBB", fillSoBB);
                    }}
                    disabled={fetchStateTht === "loading"}
                  >
                    {/* Option này sẽ hiển thị lúc đầu nhưng không thể chọn lại sau khi đã chọn cái khác */}
                    <option value="" disabled hidden>
                      {fetchStateTht === "loading" ? "Đang tải danh sách TTHT..." : "-- Vui lòng chọn một tổ --"}
                    </option>

                    {thtList.map((item) => (
                      <option key={item.STT} value={item.Tên}>
                        {item.Tên}
                      </option>
                    ))}
                  </select>
                  <div className="invalid-feedback">Vui lòng chọn TTHT.</div>
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label small fw-medium">Ngày / tháng / năm <span className="text-danger">*</span></label>
                  <input required type="date" className="form-control form-control-sm"
                    value={form.ngay} onChange={e => set("ngay", e.target.value)} />
                  <div className="invalid-feedback">Vui lòng chọn ngày.</div>
                </div>
                <div className="col-12 col-sm-6 col-md-4">
                  <label className="form-label small fw-medium">Số BB</label>
                  {latestSoBB === "loading" && (
                    <span className="ms-2 spinner-border spinner-border-sm text-secondary" style={{ width: 12, height: 12, borderWidth: 2 }} />
                  )}
                  <input required className="form-control form-control-sm" placeholder="Tự động điền số biên bản"
                    value={form.soBB} onChange={e => set("soBB", e.target.value)} disabled />

                  <div className="invalid-feedback">Vui lòng nhập số biên bản. </div>
                </div>
                <div className="col-12 col-sm-6 col-md-8">
                  <label className="form-label small fw-medium">Địa điểm thi công <span className="text-danger">*</span></label>
                  <input required className="form-control form-control-sm" placeholder="Nhập địa điểm thi công"
                    value={form.diaDiem} onChange={e => set("diaDiem", e.target.value)} />
                  <div className="invalid-feedback">Vui lòng nhập địa điểm.</div>
                </div>
                <label className="form-label small fw-medium">Nội dung sự cố <span className="text-danger">*</span></label>
                <textarea required className="form-control form-control-sm" rows={3}
                  placeholder="Mô tả chi tiết sự cố..."
                  value={form.noiDung} onChange={e => set("noiDung", e.target.value)} />
                <div className="invalid-feedback">Vui lòng nhập nội dung sự cố.</div>

              </div>
            </div>

            {/* ── Nội dung sự cố ── */}
            {/* <div className="mb-4">
              <p className="text-uppercase text-secondary fw-semibold mb-3"
                style={{ fontSize: 11, letterSpacing: "0.08em", borderBottom: "1px solid #e9ecef", paddingBottom: 8 }}>
                Nội dung sự cố
              </p>
              <label className="form-label small fw-medium">Nội dung sự cố <span className="text-danger">*</span></label>
              <textarea required className="form-control form-control-sm" rows={3}
                placeholder="Mô tả chi tiết sự cố..."
                value={form.noiDung} onChange={e => set("noiDung", e.target.value)} />
              <div className="invalid-feedback">Vui lòng nhập nội dung sự cố.</div>
            </div> */}

            {/* ── Toạ độ ── */}
            <div className="mb-4">
              <p className="text-uppercase text-secondary fw-semibold mb-3"
                style={{ fontSize: 14, letterSpacing: "0.08em", borderBottom: "1px solid #e9ecef", paddingBottom: 8 }}>
                Toạ độ
              </p>
              <div className="row g-3">
                {/* Tọa độ điểm đầu - có nút chọn trên bản đồ */}
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-medium">Toạ độ điểm đầu</label>

                  <div className="d-flex gap-2">
                    <input required className="form-control" placeholder="VD: 9.671402, 105.364600"
                      value={form.toaDau} onChange={e => set("toaDau", e.target.value)} />
                    <button type="button" className="btn btn-outline-secondary" title="Chọn tọa độ trên bản đồ"
                      onClick={() => openMapPicker("toaDau")}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M8 1C4.5 1 2 3.5 2 7c0 3.5 6 8 6 8s6-4.5 6-8c0-3.5-2.5-6-6-6zm0 3c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2z" fill="currentColor" />
                      </svg>
                    </button>
                  </div>

                </div>

                {/* Tọa độ điểm cuối - có nút chọn trên bản đồ */}
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-medium">Toạ độ điểm cuối</label>
                  <div className="d-flex gap-2">
                    <input required className="form-control" placeholder="VD: 10.234567, 106.890123"
                      value={form.toaCuoi} onChange={e => set("toaCuoi", e.target.value)} />
                    <button type="button" className="btn btn-outline-secondary" title="Chọn tọa độ trên bản đồ"
                      onClick={() => openMapPicker("toaCuoi")}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M8 1C4.5 1 2 3.5 2 7c0 3.5 6 8 6 8s6-4.5 6-8c0-3.5-2.5-6-6-6zm0 3c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2z" fill="currentColor" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
            {/* ── DIALOG CHỌN TỌA ĐỘ TRÊN BẢN ĐỒ ── */}
            {mapPickerOpen && (
              <div className="position-fixed top-0 start-0 vw-100 vh-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center"
                style={{ zIndex: 1080 }}>
                <div className="bg-white rounded-3 shadow" style={{ width: "min(95vw, 760px)", maxHeight: "90vh", overflow: "hidden" }}>
                  {/* Header dialog */}
                  <div className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom">
                    <div>
                      <div className="fw-semibold">Chọn tọa độ trên bản đồ</div>
                      <div className="small text-secondary">Nhấp vào bản đồ hoặc kéo marker để chọn vị trí.</div>
                    </div>
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={closeMapPicker}>Đóng</button>
                  </div>

                  {/* Nội dung - bản đồ hoặc thông báo lỗi */}
                  <div className="p-3">
                    <div style={{ height: 360, minHeight: 360 }} ref={mapContainerRef} />
                  </div>

                  {/* Footer dialog - hiển thị tọa độ và nút xác nhận */}
                  <div className="border-top p-3 d-flex flex-column flex-sm-row gap-2 justify-content-between align-items-center">
                    <div className="small text-secondary">Tọa độ hiện tại: {mapPosition.lat.toFixed(6)}, {mapPosition.lng.toFixed(6)}</div>
                    <div className="d-flex gap-2">
                      <button type="button" className="btn btn-sm btn-outline-secondary" onClick={closeMapPicker}>Huỷ</button>
                      <button type="button" className="btn btn-sm btn-primary" onClick={confirmMapPosition}>Chọn vị trí này</button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Vật tư (động) ── */}
            <div className="mb-4">
              <p className="text-uppercase text-secondary fw-semibold mb-3"
                style={{ fontSize: 14, letterSpacing: "0.08em", borderBottom: "1px solid #e9ecef", paddingBottom: 8 }}>
                Vật tư sử dụng
                {fetchStateVatTu === "loading" && (
                  <span className="ms-2 spinner-border spinner-border-sm text-secondary" style={{ width: 12, height: 12, borderWidth: 2 }} />
                )}
              </p>

              {/* Header row — ẩn trên mobile */}
              <div className="d-none d-sm-flex gap-2 mb-1 px-1">
                <div className="flex-grow-1 small text-secondary fw-medium">Vật tư</div>
                <div style={{ width: 140 }} className="small text-secondary fw-medium">Số lượng</div>
                <div style={{ width: 62 }} />
              </div>

              {/* Danh sách các hàng vật tư */}
              <div className="d-flex flex-column gap-2">
                {form.items.map((item) => (
                  <div key={item.id}
                    className="d-flex flex-column flex-sm-row align-items-sm-center gap-2 p-2 rounded-2 bg-light border">

                    <div className="d-sm-none small text-secondary fw-medium">Vật tư</div>

                    {/* Input datalist để chọn vật tư với tính năng tìm kiếm */}
                    <div className="d-flex flex-column flex-grow-1" >
                      <input type="text"
                        list={`vatTu-${item.id}`}
                        className="form-control form-control-sm"
                        placeholder={fetchStateVatTu === "loading" ? "Đang tải danh sách..." : "Chọn vật tư hoặc gõ để tìm..."}
                        value={item.name}
                        disabled={fetchStateVatTu === "loading"}
                        onChange={e => setItem(item.id, "name", e.target.value)}
                        autoComplete="off" required />

                      {/* Datalist chứa danh sách vật tư khả dụng */}
                      {/* <datalist id={`vatTu-${item.id}`}>
                        {(() => {
                          const list = getAvailableVatTu(item);

                          // log ở đây
                          console.log("option keys:", list.map(vt => vt.id));
                          console.log("option full:", list);

                          return list.map(vt => (
                            <option key={vt.id} value={vt.name} />
                          ));
                        })()}
                      </datalist> */}

                      <datalist id={`vatTu-${item.id}`}>
                        {getAvailableVatTu(item).map((vt, index) => (
                          <option key={`${vt}-${index}`} value={vt} />
                        ))}
                      </datalist>
                    </div>

                    {/* Input số lượng */}
                    <div className="d-sm-none small text-secondary fw-medium text-nowrap">Số lượng</div>
                    <div className="d-flex d-sm-contents align-items-center gap-2">
                      <input type="number" min="0" className="form-control form-control-sm"
                        style={{ width: "100%" }} placeholder="0"
                        value={item.quantity} onChange={e => setItem(item.id, "quantity", e.target.value)} required />
                    </div>

                    {/* Nút xoá hàng */}
                    <div className="d-flex justify-content-end gap-1">
                      <button type="button"
                        className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1"
                        disabled={form.items.length === 1}
                        onClick={() => removeItem(item.id)}>
                        <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                          <line x1="2" y1="6.5" x2="11" y2="6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                        <span className="d-sm-none">Xoá</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Nút thêm hàng vật tư mới — ẩn nếu đã dùng hết vật tư */}
              {form.items.length < vatTuList.length && (
                <button type="button"
                  className="btn btn-sm btn-outline-secondary mt-2 d-flex align-items-center gap-1 w-100 w-sm-auto justify-content-center"
                  onClick={addItem} disabled={fetchStateVatTu === "loading"}>
                  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                    <line x1="6.5" y1="1" x2="6.5" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="1" y1="6.5" x2="12" y2="6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  Thêm vật tư
                </button>
              )}
            </div>

            {/* ── Tóm tắt ── */}
            {/* Hiển thị danh sách vật tư đã chọn dưới dạng badge */}
           {/* Hiển thị danh sách vật tư đã chọn */}
{form.items.some(i => i.name && i.quantity) && (
  <div className="alert alert-info py-2 px-3 mb-4 overflow-hidden">
    <div className="fw-semibold small mb-2">Tóm tắt:</div>

    {/* Mobile: hiển thị dạng list */}
    <div className="d-block d-sm-none">
      <div className="d-flex flex-column gap-2">
        {form.items
          .filter(i => i.name && i.quantity)
          .map(i => (
            <div
              key={i.id}
              className="bg-white text-primary border border-primary-subtle rounded px-2 py-2"
              style={{
                fontSize: 12,
                lineHeight: 1.4
              }}
            >
              <div style={{ wordBreak: "break-word" }}>{i.name}</div>
              <div className="fw-semibold text-dark">
                {Number(i.quantity).toLocaleString("vi-VN")}
              </div>
            </div>
          ))}
      </div>
    </div>

    {/* Desktop: hiển thị badge */}
    <div className="d-none d-sm-flex flex-wrap align-items-center gap-2">
      {form.items
        .filter(i => i.name && i.quantity)
        .map(i => (
          <span
            key={i.id}
            className="badge bg-white text-primary border border-primary-subtle fw-normal text-start"
            style={{
              fontSize: 12,
              maxWidth: "220px",
              whiteSpace: "normal",
              wordBreak: "break-word",
              overflowWrap: "anywhere",
              lineHeight: 1.4,
              padding: "8px 10px"
            }}
          >
            {i.name}: <strong>{Number(i.quantity).toLocaleString("vi-VN")}</strong>
          </span>
        ))}
    </div>
  </div>
)}
            {/* ── Trạng thái gửi ── */}
            {/* Thông báo thành công */}
            {status === "success" && (
              <div className="alert alert-success py-2 px-3 d-flex align-items-center gap-2 mb-3">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <polyline points="2,8 6,12 14,4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Đã ghi dữ liệu vào Google Sheets thành công!
              </div>
            )}

            {/* Thông báo lỗi */}
            {status === "error" && (
              <div className="alert alert-danger py-2 px-3 d-flex align-items-center gap-2 mb-3">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <line x1="4" y1="4" x2="12" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <line x1="12" y1="4" x2="4" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                Lỗi: {errMsg}
              </div>
            )}

            {/* ── Nút hành động ── */}
            <div className="d-flex flex-column-reverse flex-sm-row justify-content-end gap-2 pt-3 border-top">
              {/* Nút đặt lại form */}
              <button type="button" className="btn btn-sm btn-outline-secondary"
                disabled={isLoading} onClick={handleReset}>
                Đặt lại
              </button>

              {/* Nút gửi form */}
              <button type="submit"
                className="btn btn-sm btn-primary d-flex align-items-center justify-content-center gap-2"
                disabled={isLoading || fetchStateVatTu === "loading" || fetchStateTht === "loading"} style={{ minWidth: 160 }}>
                {isLoading ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M1.5 10.5L4 3.5L7 9L10 5L12.5 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Lưu vào Google Sheets
                  </>
                )}
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}
