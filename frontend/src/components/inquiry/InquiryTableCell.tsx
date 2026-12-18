// 문의사항 테이블 셀별 렌더러 (더블클릭 편집)
import type { Inquiry } from '../../types/inquiry';
import type { UserSimple } from '../../services/api/usersApi';
import { inquiryStatusColor, inquiryStatusLabel, inquiryStatusOptions } from '../../constants/inquiryStatus';

interface Props {
  field: keyof Inquiry;
  inquiry: Inquiry;
  isEditing: boolean;
  editValue: string;
  onStartEdit: (field: keyof Inquiry) => void;
  onEditValueChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
  isSaving?: boolean;
  users?: UserSimple[];
  /** td 추가 클래스 (좁은 화면에서 열 숨김 등) */
  className?: string;
}


const editCls = 'w-full px-1.5 py-0.5 text-[12px] text-slate-900 dark:text-slate-100 border border-sky-500 rounded bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:opacity-50';

export function InquiryTableCell({
  field,
  inquiry,
  isEditing,
  editValue,
  onStartEdit,
  onEditValueChange,
  onSave,
  onCancel,
  isSaving = false,
  users = [],
  className = '',
}: Props) {
  const value = inquiry[field];
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') onSave();
    if (e.key === 'Escape') onCancel();
  };

  if (isEditing) {
    let editor;
    if (field === 'status') {
      editor = (
        <select value={editValue} onChange={e => onEditValueChange(e.target.value)}
          onBlur={onSave} onKeyDown={onKeyDown} autoFocus disabled={isSaving} className={editCls}>
          {inquiryStatusOptions(editValue).map(s => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      );
    } else if (field === 'received_by_name') {
      // 접수자는 사용자 ID(received_by)로 저장
      editor = (
        <select value={editValue} onChange={e => onEditValueChange(e.target.value)}
          onBlur={onSave} onKeyDown={onKeyDown} autoFocus disabled={isSaving} className={editCls}>
          <option value="">(없음)</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      );
    } else {
      const isDate = field === 'occurred_date' || field === 'completed_date';
      editor = (
        <input type={isDate ? 'date' : 'text'} value={editValue}
          onChange={e => onEditValueChange(e.target.value)}
          onBlur={onSave} onKeyDown={onKeyDown} autoFocus disabled={isSaving} className={editCls} />
      );
    }
    return <td className={`px-1 py-1.5 ${className}`}>{editor}</td>;
  }

  const content = (() => {
    if (field === 'status') {
      const statusLabel = inquiryStatusLabel(String(value));
      const color = inquiryStatusColor(String(value));
      const colorMap: Record<string, { pill: string; dot: string }> = {
        green: { pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/90 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/35', dot: 'bg-emerald-500 dark:bg-emerald-400' },
        blue: { pill: 'bg-sky-50 text-sky-800 border-sky-200/90 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/35', dot: 'bg-sky-500 dark:bg-sky-400' },
        purple: { pill: 'bg-violet-50 text-violet-700 border-violet-200/90 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-400/35', dot: 'bg-violet-500 dark:bg-violet-400' },
        orange: { pill: 'bg-orange-50 text-orange-700 border-orange-200/90 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-400/35', dot: 'bg-orange-500 dark:bg-orange-400' },
        yellow: { pill: 'bg-amber-50 text-amber-800 border-amber-200/90 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/35', dot: 'bg-amber-500 dark:bg-amber-400' },
        gray: { pill: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700', dot: 'bg-slate-400 dark:bg-slate-500' },
      };
      const st = colorMap[color] || colorMap.gray;
      return (
        <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${st.pill}`}>
          <span className={`h-[5px] w-[5px] rounded-full shrink-0 ${st.dot}`} />
          {statusLabel}
        </span>
      );
    }
    if (field === 'occurred_date' || field === 'completed_date') {
      return value ? String(value).substring(0, 10) : '-';
    }
    if (field === 'received_by_name') {
      // 이관 데이터는 사용자 매칭 없이 원본 이름만 존재
      return inquiry.received_by_name || inquiry.received_by_raw || '-';
    }
    return value ? String(value) : '-';
  })();

  const empty = content === '-';
  const fieldStyle =
    field === 'keyword' && !empty
      ? 'font-medium text-slate-900 dark:text-slate-100'
      : field === 'pr_no' && !empty
        ? 'font-mono text-[11.5px] text-slate-700 dark:text-slate-300'
        : empty
          ? 'text-slate-300 dark:text-slate-600'
          : 'text-slate-700 dark:text-slate-300';
  const tabular = field === 'occurred_date' || field === 'completed_date' || field === 'occurred_time' ? 'tabular-nums' : '';

  return (
    <td
      onDoubleClick={() => onStartEdit(field)}
      title={typeof content === 'string' && !empty ? `${content} (두 번 눌러 고치기)` : '두 번 눌러 고치기'}
      className={`${className} cursor-text truncate px-2 py-2.5 text-[12px] transition hover:bg-slate-100/70 dark:hover:bg-slate-800 ${fieldStyle} ${tabular}`}
    >
      {content}
    </td>
  );
}
