// 상단 바 "변경 내역" 버튼 (작업 020) — 도움말 버튼 옆, 모양은 부모가 넘긴 클래스 그대로
import { useReleaseNotesStore } from '../../store/releaseNotesStore';

export function ReleaseNotesButton({ className = '' }: { className?: string }) {
  const show = useReleaseNotesStore(s => s.show);
  return (
    <button type="button" onClick={() => show(null)} className={className} title="이번에 바뀐 내용과 지난 변경 내역을 봅니다">
      변경 내역
    </button>
  );
}
