import { useRef, useState } from "react";
import { fetchSheetAsObjects } from "../utils/sheets";
import { generateDocxFromTemplate } from "../utils/docx";
import { pickFolderOnce, saveBlobToFolder } from "../utils/saveFolder";
import FormPanel from "../components/FormPagae";
import ReactLoading from "react-loading";

export default function Form() {
    const [folderName, setFolderName] = useState("");
    const [loading, setLoading] = useState(false);
    const folderRef = useRef(null);

    const exportAllRowsToFolder = async () => {
        setLoading(true);
        try {
            const spreadsheetId = "1S6EDfHlp-ClfruwjaNdBsfozSW2-dpmfmwFax3Hx5dI";
            // const sheetName = "Unpivot";
            const sheetName = "Kho";

            //Lấy dữ liệu từ Google Sheet
            const rows = await fetchSheetAsObjects({ spreadsheetId, sheetName });
            if (!rows.length) {
                alert("Sheet không có dữ liệu");
                return;
            }

            console.log("Dữ liệu lấy từ Sheet:", rows);

            for (let i = 0; i < rows.length; i++) {

            }

        } catch (e) {
            console.error(e);
            alert(e.message || "Xuất lỗi, xem console");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <FormPanel />
        </>
    );
}
