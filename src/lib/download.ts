/** 브라우저에서 파일 내려받기 (Blob → 임시 링크 클릭) */
export function downloadBlob(data: BlobPart, fileName: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  // 클릭 직후 바로 해제하면 일부 브라우저에서 다운로드가 취소될 수 있어 한 박자 늦춘다
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** 클립보드 복사. 성공하면 true */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
