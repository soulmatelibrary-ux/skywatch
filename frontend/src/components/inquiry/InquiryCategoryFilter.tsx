import { useId, useState } from 'react';

interface Props {
  value: string | null;
  categories: string[];  // 서버가 표기만 다른 것을 묶어 많이 쓴 순으로 준다
  onChange: (value: string | null) => void;
  inputCls: string;
}

// 문의 카테고리 거르기 (작업 042): 글자를 치면 목록이 좁혀진다. 목록에서 고르거나 Enter·칸을 벗어나면 적용.
// 대소문자·띄어쓰기는 서버가 무시하고 찾는다.
export function InquiryCategoryFilter({ value, categories, onChange, inputCls }: Props) {
  const listId = useId();
  const [text, setText] = useState(value ?? '');
  const [shown, setShown] = useState(value);
  if (shown !== value) {  // 밖에서 거르기가 바뀌면(초기화 등) 칸 글자도 맞춘다
    setShown(value);
    setText(value ?? '');
  }

  const apply = (next: string) => {
    const v = next.trim() || null;
    if (v !== (value ?? null)) onChange(v);
  };

  return (
    <span className="relative inline-flex items-center">
      <input
        list={listId}
        value={text}
        placeholder="전체"
        aria-label="카테고리"
        title="글자를 치면 목록이 좁혀집니다. 대소문자·띄어쓰기는 달라도 같이 찾습니다."
        onChange={e => {
          setText(e.target.value);
          if (!e.target.value || categories.includes(e.target.value)) apply(e.target.value);  // 목록에서 고른 경우 바로 적용
        }}
        onKeyDown={e => { if (e.key === 'Enter') apply(text); if (e.key === 'Escape') { setText(''); apply(''); } }}
        onBlur={() => apply(text)}
        className={`w-[136px] ${value ? 'pr-6' : ''} ${inputCls}`}
      />
      <datalist id={listId}>
        {categories.map(c => <option key={c} value={c} />)}
      </datalist>
      {value && (
        <button
          type="button"
          onClick={() => { setText(''); apply(''); }}
          aria-label="카테고리 거르기 지우기"
          className="absolute right-1.5 inline-flex h-5 w-5 items-center justify-center rounded text-[11px] text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          ✕
        </button>
      )}
    </span>
  );
}
