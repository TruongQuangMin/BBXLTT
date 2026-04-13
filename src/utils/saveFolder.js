export async function pickFolderOnce() {
  if (!window.showDirectoryPicker) {
    throw new Error("Trình duyệt không hỗ trợ chọn thư mục (dùng Chrome/Edge).");
  }
  return await window.showDirectoryPicker();
}

export async function saveBlobToFolder(dirHandle, fileName, blob) {
  const fileHandle = await dirHandle.getFileHandle(fileName, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(blob);
  await writable.close();
}
