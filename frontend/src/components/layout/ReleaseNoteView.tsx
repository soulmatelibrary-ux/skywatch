// 변경 내역 창 본문 — 고른 날의 공지 섹션 목록과 불러오기·빈·오류 상태 (작업 020)
import type { useReleaseNotes } from '../../hooks/useReleaseNotes';

/** 섹션 이름별 이름표 색 (13장 짝 클래스) — 모르는 이름은 회색 */
const HEADING_TONE: Record<string, string> = {
  '새 기능': 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  '바뀐 것': 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  '고친 것': 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300',
};
const TONE_OTHER = 'bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-200';
const STATE_TEXT = 'py-6 text-center text-[13px] text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]';

export function ReleaseNoteView({ rn }: { rn: ReturnType<typeof useReleaseNotes> }) {
  if (!rn.target) {
    if (rn.listStatus === 'loading') return <p className={STATE_TEXT}>변경 내역을 불러오는 중…</p>;
    if (rn.listStatus === 'error') return <p className={STATE_TEXT}>변경 내역을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>;
    return <p className={STATE_TEXT}>아직 등록된 변경 내역이 없습니다.</p>;
  }
  if (rn.noteLoading) return <p className={STATE_TEXT}>변경 내역을 불러오는 중…</p>;
  if (rn.noteFailed || !rn.note) return <p className={STATE_TEXT}>이 날의 변경 내역을 불러오지 못했습니다.</p>;
  if (!rn.note.sections.length) return <p className={STATE_TEXT}>적힌 항목이 없습니다.</p>;

  return (
    <div className="space-y-5">
      {rn.note.sections.map((sec, i) => (
        <section key={`${sec.heading}-${i}`} aria-labelledby={`sw-release-sec-${i}`}>
          <h3 id={`sw-release-sec-${i}`}
            className={`inline-flex rounded-md px-2 py-0.5 text-[12px] font-bold ${HEADING_TONE[sec.heading] ?? TONE_OTHER}`}>
            {sec.heading}
          </h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-slate-700 marker:text-slate-400 dark:text-slate-200 dark:marker:text-slate-500 v2:text-[var(--v2-text)]">
            {sec.items.map((item, j) => <li key={j}>{item}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}
