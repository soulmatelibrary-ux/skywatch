// 변경 내역(패치 공지) — 서버 backend/release_notes/YYYY-MM-DD.json (작업 020)
export interface ReleaseNoteSummary {
  date: string;
  title: string;
}

export interface ReleaseNoteSection {
  heading: string;
  items: string[];
}

export interface ReleaseNote extends ReleaseNoteSummary {
  sections: ReleaseNoteSection[];
}
