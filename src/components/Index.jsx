import React from "react";
import { useNavigate } from "react-router-dom";



function ActionPanel({
    folderName,
    loading,
    chooseFolder,
    exportAllRowsToFolder,
    showData
}) {
    const navigate = useNavigate();
    
    const goToForm = () => {
        navigate("/form");
    };
    return (
        <>
            <div style={{ padding: 24, display: "grid", gap: 12, maxWidth: 520 }}>
                <button onClick={chooseFolder}>
                    {folderName ? `📁 Đã chọn: ${folderName}` : "Chọn thư mục lưu (1 lần)"}
                </button>

                <button onClick={exportAllRowsToFolder} disabled={loading}>
                    {loading ? "⏳ Đang xuất file..." : "Xuất tất cả dòng và lưu vào thư mục"}
                </button>

                <button onClick={goToForm}>
                    Nhập thông tin quyết toán vật tư
                </button>

                <button onClick={showData}>
                    Click to show
                </button>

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

export default ActionPanel;