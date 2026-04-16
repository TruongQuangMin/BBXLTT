import React from "react";
import { useNavigate } from "react-router-dom";



function ActionPanel({}) {
    const navigate = useNavigate();
    
    const goToForm = () => {
        navigate("/form");
    };

    const goToExport = () => {
        navigate("/bienban");
    };

    return (
        <>
        <h1>Quản lý biên bản QTVT</h1>
            <div style={{ padding: 24, display: "grid", gap: 12, maxWidth: 520 }}>
                <button onClick={goToExport}>
                    Xuất biên bản QTVT
                </button>

                <button onClick={goToForm} >
                    Nhập thông tin QTVT
                </button>

                <div style={{ color: "#666", fontSize: 14 }}>
                    * Chỉ hoạt động tốt trên Chrome/Edge, https hoặc localhost.
                </div>
            </div>
        </>
    );
}

export default ActionPanel;