import React, { useState } from "react";
import { useNavigate } from "react-router-dom";


const infrastructureTeams = [
    "THT1",
    "THT2",
    "THT3",
    "TTHT-A",
    "TTHT-B",
];

function Export({
    folderName,
    loading,
    chooseFolder,
    exportAllRowsToFolder,
    showData
}) {
    const [selectedDate, setSelectedDate] = useState("");
    const [selectedTeam, setSelectedTeam] = useState("");
    const navigate = useNavigate();
    return (
        <>
            <div style={{ padding: 24, display: "grid", gap: 12, maxWidth: 520 }}>

                <div style={{ display: "grid", gap: 12 }}>
                    <label style={{ display: "grid", gap: 8, fontSize: 14, fontWeight: 500 }}>
                        Ngày / tháng / năm
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
                            required
                        />
                    </label>

                    <label style={{ display: "grid", gap: 8, fontSize: 14, fontWeight: 500 }}>
                        Tổ hạ tầng
                        <select
                            value={selectedTeam}
                            onChange={(e) => setSelectedTeam(e.target.value)}
                            style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
                        >
                            <option value="" disabled hidden>-- Chọn tổ hạ tầng --</option>
                            {infrastructureTeams.map((team) => (
                                <option key={team} value={team}>{team}</option>
                            ))}
                        </select>
                    </label>
                </div>

                <button onClick={chooseFolder}>
                    {folderName ? `📁 Đã chọn: ${folderName}` : "Chọn thư mục lưu (1 lần)"}
                </button>

                <button onClick={exportAllRowsToFolder} disabled={loading}>
                    {loading ? "⏳ Đang xuất file..." : "Xuất tất cả dòng và lưu vào thư mục"}
                </button>

                <p className="text-uppercase text-secondary fw-semibold mb-3"
                    style={{ fontSize: 14, letterSpacing: "0.08em", borderBottom: "1px solid #000000", paddingBottom: 8 }}>
                </p>
                <button onClick={() => navigate(-1)}>
                    ← Quay lại trang trước
                </button>

                {(selectedDate || selectedTeam) && (
                    <div style={{ padding: 14, borderRadius: 10, background: "#f8f9fa", border: "1px solid #e9ecef" }}>
                        <div style={{ marginBottom: 6, fontSize: 14, fontWeight: 600 }}>Thông tin đã chọn</div>
                        <div style={{ fontSize: 13, color: "#444" }}>Ngày: {selectedDate || "Chưa chọn"}</div>
                        <div style={{ fontSize: 13, color: "#444" }}>Tổ hạ tầng: {selectedTeam || "Chưa chọn"}</div>
                    </div>
                )}

                <div style={{ color: "#666", fontSize: 14 }}>
                    * Chỉ hoạt động tốt trên Chrome/Edge, https hoặc localhost.
                </div>
            </div>

            {loading && (
                <div
                    style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: "100%",
                        background: "rgba(0,0,0,0.4)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#fff",
                        fontSize: 20,
                        zIndex: 999
                    }}
                >
                    ⏳ Đang tạo file Word...
                </div>
            )}
        </>
    );
}

export default Export;