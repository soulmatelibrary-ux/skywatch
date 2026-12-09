import { useCallback, useState } from 'react';
import { changeSetsApi } from '../services/api/changeSetsApi';
import { useUIStore } from '../store/uiStore';

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const safe = (s: string) => s.replace(/[\\/:*?"<>|]/g, '_');

function save(data: Blob, filename: string) {
  const url = URL.createObjectURL(new Blob([data], { type: XLSX }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);  // 브라우저가 내려받기를 시작할 때까지 주소를 둔다
}

/** 대상 이력·버전 모아 보기 [엑셀로 내려받기] */
export function useChangeSetExcel() {
  const addToast = useUIStore(s => s.addToast);
  const [busy, setBusy] = useState(false);

  const run = useCallback(async (fetch: () => Promise<{ data: Blob }>, filename: string) => {
    setBusy(true);
    try {
      save((await fetch()).data, safe(filename));
      addToast('엑셀 파일을 받았습니다.', 'success');
    } catch {
      addToast('엑셀 파일을 만들지 못했습니다. 다시 눌러 주세요.', 'error');
    } finally {
      setBusy(false);
    }
  }, [addToast]);

  const historyExcel = useCallback((kind: string, name: string) =>
    run(() => changeSetsApi.historyExcel(kind, name), `대상이력_${kind}_${name}.xlsx`), [run]);
  const versionExcel = useCallback((version: string) =>
    run(() => changeSetsApi.versionExcel(version), `적응자료버전_${version}.xlsx`), [run]);

  return { busy, historyExcel, versionExcel };
}
