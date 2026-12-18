# CLAUDE.md — SkyWatch 인수인계·개발 안내

> 이 문서는 개발 PC 의 상위 폴더(`SkyWatch/`) 기준으로 쓴 인수인계 문서다. 공개 저장소에는 `skywatch/` 폴더만 올라가므로, 문서의 `skywatch/...` 경로는 이 저장소 루트를 뜻한다. `skynet/`·`patch/`·`packages/`·`harness/`·`.claude/` 등은 이 저장소에 없다.


관제 근무 업무 시스템. 업무일지·근무일지, 문의사항, PR(버전 검증) 관리, 관제시스템 문서, 통합검색을 한 곳에서 다룬다.
이 문서만 보고 **설치 → 실행 → 수정 → 내부망 배포**까지 할 수 있게 정리했다. 세부 코딩 규칙은 `skywatch/CLAUDE.md`.

## 1. 운영 환경 (중요)
- **개발 PC**: 인터넷 가능. 이 저장소에서 개발·시험한다.
- **운영(내부망)**: 인터넷 불가, DB는 pgAdmin4로만 다룰 수 있음. 배포는 `patch/` 폴더를 수동 반입한다.
- 코드에 외부 인터넷 의존 금지: CDN·외부 API·실행 중 패키지/모델 다운로드 불가. 필요한 리소스(글꼴, 모델, wheel)는 로컬에 둔다.
- 접속정보(DB 비밀번호, SECRET_KEY 등)는 `skywatch/backend/.env` 에만 둔다. 문서·코드·로그에 쓰지 않는다.

## 2. 폴더 구조
| 경로 | 내용 |
|---|---|
| `skywatch/` | 메인 앱. `backend/`(FastAPI), `frontend/`(React), `start.bat`·`stop.bat`, `mockup/`(화면 목업) |
| `skynet/` | 문서 크롤러 (Flask, 포트 5000). 자체 `skynet/.venv` 사용 |
| `.venv/` | **skywatch 백엔드가 쓰는 공용 Python 가상환경** (start.bat 이 이것을 씀). `skywatch/backend/.venv` 는 쓰지 않는 잔여물 |
| `patch/` | 내부망 반입 묶음 (아래 8장) |
| `packages/` | 오프라인 설치용 분할 파일(한국어 모델, sentence-transformers wheel) + `INSTALL.md` |
| `spa-viewer/` | 3D 공역 뷰어 (메뉴 "3D 공역관리" → `:7070`) |
| `DATA/`, `TEST/`, `근무편성/` | 가져오기용 원본 자료·시험 파일 (앱 실행에는 불필요) |
| `skywatch_260702/` | 2026-07-02 시점 skywatch 사본 (참고용, 수정 대상 아님) |
| `harness/` | 역할 분리 작업 기록 (`tasks/NNN-*.md`, 틀 `TEMPLATE.md`) — 12장. 역할 정의는 `.claude/agents/` |
| `skywatch-agent/` | 첨부파일 로컬 동기화 에이전트 (별도 개발 예정, 웹과 분리 — `README.md`) |

### 넘겨줄 때 필요한 것
- **필수**: `CLAUDE.md`, `skywatch/`(폴더째 복사 — git 에서 빠지는 `backend/models`(약 2.6GB), `backend/.env`, `backend/uploads`, `frontend/node_modules` 포함), 루트 `.venv`(또는 새로 만들 수 있는 인터넷/`packages/`), DB 백업(`patch/db/*.backup`)
- **기능별**: `skynet/`(SkyNet 메뉴·크롤러), `spa-viewer/`(3D 공역), `packages/`(오프라인 설치), `patch/`(내부망 배포 진행 중일 때), `.claude/skills/`(Claude Code 프로젝트 스킬)
- `.env` 에는 비밀번호·SECRET_KEY 가 있다. 묶음과 따로, 안전한 경로로 전달한다.
- `start.bat` 은 `skywatch` **바로 위 폴더의 `.venv`** 를 찾는다. 받은 쪽도 `상위폴더\.venv` + `상위폴더\skywatch` 배치를 유지한다.

## 3. 요구 환경 (개발 PC 기준 확인된 버전)
- Windows 11, **Python 3.13** (`.venv`), **Node.js 22 / npm 11**
- **PostgreSQL 17** + **pgvector** 확장, DB 이름 `skywatch` (SkyNet 은 `skynet`)
- 임베딩 모델: `skywatch/backend/models/kure-v1` (KURE-v1, 1024차원). git 제외 — `packages/` 분할본이나 기존 PC에서 복사
- PDF 한글 글꼴: Windows 맑은 고딕(`C:\Windows\Fonts\malgun.ttf`)을 PDF에 내장

## 4. 처음 설치
1. PostgreSQL 17 설치 → pgvector 확장 설치 → 빈 DB `skywatch` 생성 (스키마는 백엔드가 처음 켜질 때 Alembic 으로 자동 생성)
   - 기존 데이터를 옮기려면 `patch/db/*.backup` 을 pgAdmin4 "복원(Restore)" 으로 넣는다 (7장).
2. Python: 저장소 루트에서 `py -3.13 -m venv .venv` → `.venv\Scripts\pip install -r skywatch\backend\requirements.txt`
   - 인터넷이 없으면 `packages/INSTALL.md` 순서로 wheel·모델을 푼다.
3. 모델: `skywatch/backend/models/kure-v1` 폴더가 있어야 한다 (경로는 `app/services/vector_model.py` 에 고정. `.env` 의 `EMBEDDING_MODEL_PATH` 는 쓰이지 않는 옛 설정)
4. 프론트: `skywatch\frontend` 에서 `npm install` (내부망은 `node_modules` 를 통째로 복사)
5. 설정: `skywatch\backend\.env.example` 을 `.env` 로 복사 후 값 채우기
   - `DATABASE_URL`, `SKYNET_DATABASE_URL` (`postgresql://계정:비밀번호@localhost:5432/skywatch`)
   - `SECRET_KEY`, `SESSION_EXPIRE_HOURS`, `UPLOAD_DIR`(기본 `./uploads` = `backend/uploads`, 첨부파일 저장 위치)
   - `PG_DUMP_PATH`, `PSQL_PATH` (DB 백업 기능용 — 설치된 PostgreSQL 버전 경로와 맞출 것. 이 PC는 17)
   - `SKYNET_API_URL`, `BOARD_DIRECT_URL`

## 5. 실행·중지
```
skywatch\start.bat   # 기존 8000/5173 프로세스 정리 → 배포 패치 확인 → 백엔드(8000) + 화면 개발서버(5173) 창을 띄우고 브라우저 열기
skywatch\stop.bat    # 두 서버 종료
skynet\start.bat     # 크롤러 (5000)
```
- **사용자 접속 주소: `http://<서버IP>:5173`** (Vite 개발서버가 `/api`·`/uploads`·`/ws` 를 8000 으로 넘김). API 문서: `http://<서버IP>:8000/docs`
- 화면은 빌드 없이 개발서버로 뜬다. 소스 수정은 저장 즉시 반영, 백엔드 수정은 재시작 필요.
- start.bat 순서: `backend\scripts\apply_deploy_patches.py`(wheel·DB 스크립트 적용) → 백엔드 기동 시 `alembic upgrade head` 자동 실행.
- Claude Code 등 도구 안에서 start.bat 을 실행하면 도구 종료 때 서버 창이 같이 닫힐 수 있다. 그때는 탐색기에서 직접 실행하거나 WMI(`Invoke-CimMethod Win32_Process Create`)로 분리 실행.

## 6. 아키텍처
- **백엔드** `skywatch/backend/app`: FastAPI, 3계층 `api/`(라우팅) → `services/`(로직·DB) → `models/`(ORM). SQLAlchemy 2.0, 테이블 접두어 `skywatch_`.
- **프론트** `skywatch/frontend/src`: React 19, TypeScript, Vite, Tailwind CSS v4, Zustand 5, React Router v7. API 호출은 `services/api/*` → `hooks/*` 경유.
- **검색**: 키워드(ILIKE + 동의어) + 벡터(KURE-v1, pgvector)를 RRF로 합침. 평가: `backend/scripts/eval_search.py` (메모리 8GB PC는 백엔드를 끄고 실행).
  - 키워드 SQL 속도(작업 039): 양성 조건에 `coalesce(칸,'')` 를 씌우면 트라이그램 인덱스를 못 쓴다(`search_text_match.has_text`). 동의어 여러 개를 한 조건에 OR 로 묶으면 플래너가 전체 스캔을 고르므로 칸·낱말별 `UNION` 을 `id IN (...)` 로(`card_text_ids`). 대소문자 없는 낱말은 LIKE(`search_query_service.contains`).
- **화면 두 벌 (같은 주소, 바깥 틀만 다름)**
  - 기존 화면(classic) / 새 화면(v2). 상단 바 버튼으로 전환, PC별 `localStorage['skywatch-ui']`, 기본은 기존 화면.
  - 틀: `components/layout/AppLayout.tsx` 가 선택, 새 틀은 `components/layout/v2/`, 메뉴 정의·새 창 동작은 `layout/navMenu.ts` 공용.
  - 페이지별 새 디자인은 Tailwind 변형 `v2:` (index.css `@custom-variant v2`, `.ui-v2` 안에서만) + 색 변수 `--v2-*` + 공용 묶음 `components/common/v2Styles.ts`. 기존 클래스 뒤에 덧붙이므로 기존 화면은 그대로다. 적용 완료: 근무일지 작성(/shift). 다음 후보: 홈 → 문의 → PR → 문서 → 검색 → 업무일지.
  - 새 화면 아이콘 줄(`layout/v2/RailNav.tsx`)은 스크롤 없이 한 화면에 들어간다: 버튼이 화면 높이에 맞춰 줄어들고(34~52px), 620px보다 낮으면 글자를 숨기고 아이콘만 둔다. 한 줄 이름은 `navMenu.ts` 의 `rail`, 전체 이름은 마우스 올림 말풍선. 이 프로젝트는 Tailwind 간격 단위가 커서(`min-h-9` = 40.5px) 높이는 px 로 적고, `[@media(...)]:` 같은 클래스는 문자열로 조합하지 말고 통째로 적어야 만들어진다.
  - 색 통일(2026-11-11): 새 화면이면 `<html>` 에도 `ui-v2` 가 붙고(main.tsx·uiStore), index.css 가 그 안에서 Tailwind slate·gray·sky·blue 색 변수를 v2 색으로 바꾼다 → SkyNet·관리·팝업까지 컴포넌트 수정 없이 같은 색. 근무 구분색은 `.v2-shift[data-shift]`·`tr[data-shift]`.
  - 보기 창(일지·PR·문의)은 새 화면에서 화면 반쪽 크기로 왼쪽/오른쪽 번갈아 열린다(`readerFeatures`), 창 제목은 날짜·제목(`setWindowTitle`). 적용 전 백업: `backups/ui-redesign-20261111/`.
  - 목업: `skywatch/mockup/layout-redesign.html`
  - 일지 보기 팝업(`/logs/view-popup`)의 참고일지(2026-11-12): 어두운 막을 없애고 팝업 안 오른쪽에 붙는 도킹 패널(`logs/LogRefDock.tsx`, `role="separator"` 손잡이·폭은 `localStorage['sw-log-reference-dock-width']`). 메인 앱·작성 창은 떠 있는 창(`LogReferencePanelPopup`) 유지(막만 제거). 머리 막대 버튼 묶음은 `logs/LogHeaderActions.tsx`, 참고 목록 줄·카드 미리보기는 `LogRefRow.tsx`·`LogRefCardModal.tsx`. 이 파일들은 모두 `logs/` 라 새 클래스는 index.css `@source inline(...)` 에 등록한다. **index.css 주석 안에 별표+슬래시를 쓰면 주석이 끊겨 그 아래 규칙이 사라진다**(라이트 `--v2-*` 변수가 정의되지 않던 원인).
- **사용 안내(도움말)**: `frontend/public/help/index.html` (+ `help/img/*.png` 화면 사진, 외부 리소스 없음). 상단 바(기존·새 화면)와 관제문서 창의 "? 도움말" 버튼(`layout/HelpButton.tsx`)이 현재 메뉴 절(`#shift`·`#logs`·`#inquiry`·`#techdocs`·`#pr`, `utils/help.ts`)로 연다. 버튼·흐름이 바뀌면 이 파일도 고친다.
- **본문 편집기**: TipTap(`components/logs/CardEditor.tsx`) — 표·이미지 붙여넣기, 이미지 크기 조절, `#검색어` 카드 링크. 업무일지·근무일지·PR·관제시스템 문서가 같이 씀.
- **본문 링크**: 카드 링크(`#card-번호`), `#TD:번호`(관제시스템 문서), `#LOG:번호`(일지). 보기 화면 클릭 처리 `hooks/useContentLinks.tsx`.

## 7. DB
- 스키마 변경은 **Alembic 추가 마이그레이션만** (기존 테이블 파괴·교체 금지). 현재 head: **053 `n9o0p1q2r3s4`** (PR 항목 검증률 제외 플래그 `exclude_from_rate`·`exclude_reason`, 내부망 SQL `db_patch/53_pr_item_exclude_rate.sql`). 직전 052 `m8n9o0p1q2r3` = SkyNet 키워드 알림 표 2개 `skywatch_skynet_alerts`·`skywatch_skynet_alert_keys`(작업 040, 내부망 SQL `db_patch/52_skynet_alerts.sql`). 직전 051 `l7m8n9o0p1q2` = (조회 성능 인덱스 8개 `ix_sw_*` — 일지 날짜·첨부 소유자·카드 상태/분류·댓글·알림·문의 카드·근무자, 작업 039). 내부망 SQL `db_patch/51_perf_indexes.sql`. **삭제 여부 거르기 주의**: 코드는 `is_deleted.is_(False)` → SQL `IS false` 라 `WHERE is_deleted = false` 부분 인덱스를 PostgreSQL 이 쓰지 못한다(첨부·카드 상태 부분 인덱스가 사용 0회였던 원인). 새 인덱스는 조건 없이 만든다. 직전 050 `k6l7m8n9o0p1` = 배포 묶음 표 3개 `skywatch_adapt_deploy_sets`·`_set_items`·`_set_docs` + `skywatch_adapt_change_sets` 칸 추가 `doc_no_key`·`submit_dept`·`submit_date`·`no_deploy_*`·`legacy_moved_*`(작업 024, `db_patch/50_adapt_deploy_sets.sql`). 직전 049 `j5k6l7m8n9o0` = 시험 확인서 첫 장 검증결과 `skywatch_pr_verifications.cover_result`(작업 025, `db_patch/49_pr_cover_result.sql`). 그 전 048 `i4j5k6l7m8n9` = 근무일지 날씨 기록(작업 018, `db_patch/48_shift_log_weather.sql`). 그 전 047 `h3i4j5k6l7m8` = 적응자료 변경 건 표 4개 `skywatch_adapt_*`(작업 014, `db_patch/47_adapt_change_sets.sql`).
- 마이그레이션을 추가하면 내부망용 SQL 도 같이 만든다 (8장 db_patch).
- 전체 백업: `pg_dump -Fc` → `patch/db/skywatch_YYYYMMDD_HHmm.backup` (pgAdmin4 "복원"으로 되돌림). 비밀번호는 `PGPASSWORD` 환경변수로만 넘긴다.
- 특정 테이블만 내부망으로 옮길 때는 9장(INSERT SQL) 방식.

## 8. 내부망 배포 (patch 폴더)
반입 묶음 구성:
| 경로 | 내용 |
|---|---|
| `patch/skywatch/` | 이번에 바뀐 소스만, `skywatch/` 와 같은 상대 경로 |
| `patch/skywatch/db_patch/NN_이름.sql` | DB 스키마 SQL (배포 전용, 소스 트리에는 없음) |
| `patch/wheels/` | 새 Python 패키지 wheel (Python 3.13 win_amd64, 의존성 포함). npm 패키지는 추가하지 않는다 |
| `patch/2026-11-files.txt` | `patch/skywatch` 파일 목록 — UTF-8 BOM, 역슬래시 경로, CRLF. 실제 파일과 항상 일치 |
| `patch/db/*.backup` | DB 전체 백업 (필요할 때) |
| `patch/ui-redesign-20261111/` | 화면 개선분만 따로: `new/`(새 디자인) 37개·`old/`(개선 전) 31개 파일(스케줄 달력·일지 보기 창 참고일지 도킹 포함, 신규 6개는 old 없음) + `적용방법.txt`. 사용자가 골라 적용·롤백하도록 기본 묶음 `patch/skywatch` 에는 넣지 않음. 이 파일들을 다시 고치면 `new/` 와 `files.txt` 에 반영 |

수정 시 규칙:
1. `skywatch/` 아래를 고치면 **고친 파일만** `patch/skywatch/` 같은 경로에 덮어쓴다 (날짜 폴더 금지). 안 고친 파일은 넣지 않는다. **단, 고친 파일이 import 하는 파일 중 내부망에 없을 수 있는 것(2026-11-10 이후 만들거나 고친 파일 — 화면 개선 선택 묶음이 내부망에 적용되지 않았음)은 의존 관계를 끝까지 따라가 함께 넣는다** (2026-12-08 `LogUnsavedConfirm` 누락 사고, 작업 021). 넣은 뒤 상대 import·`app.` import 가 모두 patch 안 또는 11-10 이전 파일로 해석되는지 확인한다.
2. 남아 있는 이전 배포분 정리는 담당자 확인 후.
3. DB 변경 시 `db_patch` SQL: 마이그레이션 단계마다 DO 블록, `alembic_version` 이 직전 버전일 때만 실행·버전 갱신, 아니면 "건너뜀" (재실행 안전). 개발 DB에서 트랜잭션 안에 두 번 실행 → 롤백으로 검증.
4. `.bat` 은 CRLF, 한글 echo 금지(CP949 문제).

내부망 적용 절차:
1. 덮어쓸 파일을 목록(`2026-11-files.txt`) 기준으로 백업 (DB 변경이 있으면 DB 백업도)
2. `patch\skywatch`·`patch\wheels` 를 서비스 루트에 폴더째 덮어쓰기
3. `skywatch\stop.bat` → `skywatch\start.bat` (wheel 설치·db_patch 실행은 자동, 적용된 SQL 은 `.sql.applied` 로 이름 변경)
4. 사용자 PC `Ctrl+F5`. 문제 시 1의 백업으로 되돌리고 재시작.

**배포 공지(변경 내역 팝업) — 사용자가 "배포할게/배포할께/배포한다"라고 하면 항상 (작업 020)**
1. 그날 공지 파일 `skywatch/backend/release_notes/YYYY-MM-DD.json`(오늘 날짜)을 만든다. **이미 있으면 새로 만들지 말고 그 파일에 항목을 덧붙인다(amend)** — 공지는 하루 한 건.
2. 내용은 지난 배포 이후 바뀐 것 중 근무자가 느끼는 것만, 근무자 말투로 "어디서(메뉴·버튼) 무엇이 됐는지". 파일명·개발 용어·접속정보 금지. 형식은 `release_notes/README.md`.
3. 공지 파일을 `patch/skywatch/backend/release_notes/` 에 복사하고 `patch/2026-11-files.txt` 갱신, patch 전체가 소스와 같은지 확인한 뒤 "복사해도 됨"을 알린다.
4. 팝업은 로그인 후 아직 안 본 최신 공지가 있을 때 한 번(`localStorage['sw-release-seen:<사용자id>']` = 본 날짜). 같은 날 amend 해도 이미 본 사람에게 다시 뜨지 않는다. 지난 공지는 상단 바 "변경 내역"에서 본다.

## 9. 내부망 테이블 이전 (pgAdmin4 전용)
내부망에서는 pg_dump/COPY/CSV Import 가 오류 → **INSERT SQL 파일**로 옮긴다.
```python
# skywatch/backend 에서 실행 (루트 .venv). 접속정보는 .env 에서 읽힘
from sqlalchemy import text
from app.db.session import SessionLocal

def sql_val(v):
    if v is None: return 'NULL'
    if isinstance(v, bool): return 'TRUE' if v else 'FALSE'
    return "'" + str(v).replace("'", "''") + "'"

db = SessionLocal()
lines = ['BEGIN;', 'TRUNCATE TABLE 테이블명 RESTART IDENTITY CASCADE;']
for r in db.execute(text('SELECT col1, col2 FROM 테이블명 ORDER BY id')).fetchall():
    lines.append(f"INSERT INTO 테이블명 (col1, col2) VALUES ({', '.join(sql_val(v) for v in r)});")
lines.append('COMMIT;')
with open('patch/output.sql', 'w', encoding='utf-8', newline='\n') as f:
    f.write('\n'.join(lines))
db.close()
```
- 인코딩 UTF-8(BOM 없음), 줄바꿈 LF, FK 참조 대상 테이블 먼저, 저장 위치 `patch/` 루트.
- 실행: pgAdmin4 → skywatch DB → Tools → Query Tool → 파일 열기 → F5.

## 10. 주요 업무 흐름 (코드 위치)
- **근무일지 `/shift`**: 기존 업무일지 테이블 공유, 과제(이어지는 일·장기 과제)로 카드 연결. `pages/shiftlog/`, `components/shiftlog/`.
  - 탭: 일지 쓰기 / 일지 보기(`/shift/read`, 왼쪽 근무 목록 + 오른쪽 카드) / 카드 검색 / 이어지는 업무. 일지 보기의 찾기는 화면 안 거르기만 한다 — 목록은 불러온 근무를 근무자·조·날짜로, 날짜 칸은 그 날로 이동, 오른쪽 "이 근무에서 찾기"는 선택한 근무의 카드. 전체 기간 본문 검색은 카드 검색 탭.
  - 일지 보기(`hooks/useReadShift.ts`): 오른쪽 머리의 "이전/다음 근무"로 시간 순 이동(미래 근무 불가, `utils/shiftNav.ts`), 주소 없이 열었는데 지금 근무가 비어 있으면 직전에 쓴 근무를 대신 열고 안내 띠("지금 근무 보기"), 날짜 칸은 그날 있는 근무 종류(주야 등)로 열림. 두 칸 배치는 컨테이너 쿼리(640·1100px)라 반쪽 창에서도 유지(기존·새 화면 공용). 카드 검색 결과의 "일지 보기 ›"는 `/shift/read?date=&shift=&card=` 로 열려 그 카드로 이동·강조하고, 카드 검색 조건은 `sessionStorage['skywatch-shift-explore']` 로 뒤로 와도 유지.
  - "이어서 쓰기"로 저장한 카드는 `skywatch_work_thread_cards` 로 같은 과제에 묶이고(카드 하나는 과제 하나), 과제 상세(`ThreadDrawer`)에 근무별 타임라인으로 모인다. 본문 `#card-번호` 링크가 생기는 것은 아니다.
  - 카드 수동 묶기: 카드 탐색(`CardExplorePage`)의 "🔗 카드 묶기"로 **완료된** 카드(기존 업무일지 카드 포함)를 여러 장 골라 새 묶음(종료 상태) 또는 기존 이어지는 일에 연결한다(`work_thread_link_service`, `POST /api/work-threads/link-cards`, origin=`manual`). 다른 묶음의 카드는 이동되고, 장기 과제(project)의 카드는 옮기거나 빼거나 대상으로 삼을 수 없다. 과제 상세의 "묶음에서 빼기"로 되돌린다.
  - 묶음 상태 ↔ 카드 상태 동기화(이어지는 일 `kind=thread` 만, 장기 과제 제외): 일 open→카드 `in_progress`(진행중), hold→hold, done→done. 새 이어짐 카드·이어서 쓰기는 진행중으로 저장되고 묶음 전체가 따라온다. 카드 하나를 완료하면 묶음 전체 종료, 보류/진행중으로 바꾸면 전체가 따라간다(`services/work_thread_card_status.py`, 진입점 `work_thread_sync.on_card_status`). 수동 묶기는 일 상태를 따르고 "묶음에서 빼기"는 완료로 되돌린다. 기존 업무일지 화면은 묶음 카드가 2장 이상이면 완료 전 확인창(`LogCardList`).
  - 종료(`done`)한 이어지는 일도 다시 이어 쓸 수 있다: 작성 화면 "종료된 일 찾기"(`ThreadResumeDialog`) 또는 과제 상세 "다시 열고 이어서 쓰기". 카드를 저장하면 서버(`shift_log_service.add_card`)가 과제를 `open` 으로 되돌린다. 종료한 장기 과제(project)는 카드로 다시 열리지 않고 상세의 "다시 진행"으로만 연다.
  - 쓰기 화면 카드 수정·삭제·이어짐 전환: "이 근무의 카드"(`ShiftCardsPanel`)에서 최근 7일 근무의 카드를 제자리에서 고치고(`CardEditForm`) 지운다. 로그인한 누구나(남의 카드는 저장 전 확인. 수정 알림은 카드 작성자가 아니라 **그 근무 일지를 처음 만든 사람**에게 가고, 수정자가 그 사람이면 없다 — `card_edit_service.notify_card_edit`, classic 동일), 7일 넘은 근무는 안내만 하고 막지 않는다. 신규 API `PATCH /api/shift-logs/cards/{id}`(`title·content·category_id·thread_mode keep|single|thread·expected_updated_at·base_title·base_content·base_category_id`, 충돌 409(`updated_at` 이 달라도 base 와 비교해 제목·본문·분류가 실제로 바뀐 경우만), 없는/비활성 분류로 바꾸면 400, 장기 과제 카드는 이어짐 변경 400)·`DELETE /api/shift-logs/cards/{id}` — 서비스 `shift_card_edit_service.py` 가 기존 `card_edit_service.apply_card_edit/notify_card_edit`·`card_service.soft_delete_card`·`work_thread_link_service.detach_card` 를 재사용한다(classic `PATCH/DELETE /api/cards/{id}` 는 그대로). `single` = 이 카드만 묶음에서 빼 완료(묶음에 하나뿐이면 일 종료), `thread` = 일회성 카드로 새 이어지는 일 + 진행중. 삭제는 묶음에서 카드를 빼고 남은 카드가 없으면 일을 종료(목록에서 숨김). 수정 중 이탈 경고는 `hooks/useEditGuard.ts` — 메뉴 버튼의 `navigate` 는 `AppLayout` 의 `NavGuardProvider`(`NavigationContext` 의 push·replace 를 감쌈, `utils/navGuard.ts` 에 훅이 등록)가 한 곳에서 가로채고, 브라우저 뒤로가기만 못 막는다. 수정 중 카드의 폼은 목록을 못 불러와도 같은 자리에 남는다. **삭제 복원**: 화면에서는 되살릴 수 없다. 관리자가 pgAdmin4 에서 `skywatch_log_cards` 의 `is_deleted=FALSE, deleted_by=NULL, deleted_at=NULL` 로 되돌려야 하고(`WHERE id=카드번호`, 접속정보는 쓰지 않는다), 이어지는 일에서 빠진 연결(`skywatch_work_thread_cards`)·일 상태는 자동 복구되지 않는다. 재조회 중 이전 근무 데이터 유지는 `ShiftWritePage`.
- **PR 버전 검증 `/pr-batches`**
  - 누구나(관리자 제한 없음): "신규 버전" (버전·수정일자 + 보고서 기본값: Skyline/Adaptation 버전, 시험 세그먼트). 제작사 PR 목록 엑셀을 함께 고르면 버전을 만든 뒤 PR 목록·개별 PR 이 자동으로 만들어진다. 배치번호는 서버 자동(`YYYYMMDD-n`). 단계(합의중→완료) 관리는 화면에서 쓰지 않음. 버전 삭제·PR 항목·문서 첨부·근무자 엑셀 원본 다운로드도 모두 누구나. 검증 기록 삭제만 본인(과 관리자).
  - PR 항목 삭제: 다른 근무자의 검증 기록이 남아 있으면 일반 사용자는 삭제할 수 없다(관리자 제외) — 남의 검증 결과가 함께 사라지는 것을 막는다. 입력 길이는 스키마가 컬럼 길이대로 제한한다.
  - `/uploads` 정적 파일(`core/safe_static.py`): 스크립트가 실행될 수 있는 형식(html·svg 등)은 내려받기로만 열리고 `nosniff` 를 붙인다. PR 첨부 저장 이름의 확장자는 영문·숫자만 남긴다.
  - 화면 흐름은 3단계(1 PR 목록 → 2 검증하기 → 3 원본 문서). 문서는 PDF·이미지·txt 만 "보기"(브라우저에서 바로 열기), 나머지는 내려받기.
  - 기준 엑셀(.xlsx/.xlsm) 첫 시트의 PR 번호·제목 → `skywatch_pr_batch_items`, 원본은 버전 첨부.
  - 근무자(누구나): 화면 입력 또는 엑셀 업로드(확정된 PR 목록에만 결과 연결, 목록에 없는 PR 시트는 경고 후 건너뜀) → `skywatch_pr_verifications`(근무자·PR당 최신 1건, 다른 근무자 기록은 덮지 않음), 원본 엑셀 → `skywatch_pr_workbook_imports`. PR 번호는 `SL-8670`, `D-2024-004` 형식 모두 인식하며, 첫 시트가 시험확인서인 단일 시트 파일도 처리한다.
  - 보고서 PDF: `services/pr_report_pdf.py` — "시험 확인서" 2장 양식(1장 정보표·결과, 2장 시험항목/방법/결과 표). 공통값은 버전 기본값 → 입력창 기본값/엑셀 빈 칸 보충.
- **콤보박스 목록 규칙 (작업 042)**: 카드 분류·상태를 고르는 목록은 `utils/cardPickers.ts`(활성 분류에서 "전달사항" 제외 — 근무일지 메모가 이름으로 찾으므로 DB 에서 끄지 말 것, 상태 "취소" 제외, 지금 값은 항상 남김). 업무일지 근무 구분은 `utils/logShiftTypes.ts`(주간·야간·주야·공지, 서버는 예전 값 비번·휴가도 허용). 문의 상태는 화면 `constants/inquiryStatus.ts` = 서버 `core/constants.INQUIRY_STATUS_LABELS`(PR중복은 예전 표시만). 문의 카테고리는 자유 입력이라 목록·거르기에서 소문자·공백 제거 키로 묶는다(`services/inquiry_category.py`, 저장 값은 그대로). PR 항목 직접 추가는 항상 개별 PR, 항목 수정 상태는 화면에서 숨김.
- **문의 카드 → 문의사항 자동 등록**: 분류 이름에 "문의"가 들어간 카드(현재 "문의사항/요청사항")가 완료되면 `services/inquiry_auto_service.on_cards_done` 이 문의사항 한 건을 만든다(업무일지·근무일지·일 종료·묶음에서 빼기 등 카드가 완료되는 사용자 경로마다 호출, 가져오기·과제 후보 일괄 정리는 제외). 기본값: 일지 날짜·카드 작성 시각·작성자·제목·본문·완료·완료일, 발생버전 = 가장 최근 입력 버전(`latest_sw_version`, 손 입력 창도 `useLatestSwVersion` 으로 미리 채움). 자동 등록은 카드당 한 번(`card_id`), 수동 [문의등록] 중복은 근무자가 메뉴에서 지운다. 실패해도 카드 저장은 성공(SAVEPOINT). 작업 기록 `harness/tasks/008-inquiry-from-done-card.md`. 시각 칸은 UTC `0530z` 형식.
  - 근무일지 새 카드·업무일지 작성 창 카드(작업 038): 문의 분류를 고르면 `shiftlog/InquiryDraftBox`(+`hooks/useInquiryDraft`)가 시각·발생버전을 미리 채우고 관제사·카테고리·PR·비고를 받아 `POST /api/shift-logs/cards` 의 `inquiry`(`ShiftInquiryDraft`, 모두 선택, `enabled=false` 면 안 만듦)로 보낸다 → `services/inquiry_draft_service.from_draft` 가 카드와 같은 트랜잭션에서 만든다(실패하면 카드도 실패, 카드가 이어지는 일이면 진행중 문의). 업무일지는 `CardUpsert.inquiry`(`components/inquiry/CardInquiryDraft` → `log_write_service._sync_cards` 가 같은 `from_draft` 호출), 상자는 `LogCardOut.inquiry_no` 가 없는 카드만. 이미 이 카드의 문의사항이 있으면 안 만든다. `inquiry` 가 없으면 예전 자동 등록. 체크를 끈 진행중 카드를 나중에 완료하면 예전 규칙대로 자동 등록된다(끈 것을 저장할 칸 없음).
- **통근비 계산 (새 창 `frontend/public/commute-calc.html`)**: 설정·고친 칸은 `skywatch_configs` 의 `commute_calc` 행(`commute_calc_service`), 올린 ERP 근태 자료는 달별로 `skywatch_commute_months`(한 달 한 줄, 계산에 쓰는 칸만 — 사번·소속 없음, `commute_month_service`, API `/api/commute-calc/months`). 파일을 올리면 그 파일에 든 달만 덮어쓰고 다른 달은 그대로 둔다. 창을 열면 저장된 달 목록을 받고 가장 최근 달을 파일 없이 보여 준다. "저장된 달 · 기간 합계" 창: 달 목록(보기·삭제, 삭제해도 고친 칸은 남음)·기간 합계(달마다 `buildModel` 의 총근무). 원본 보기와 거기서 고친 값은 저장 안 됨. 작업 기록 `harness/tasks/007-commute-monthly-store.md`.
- **적응자료 변경 건 (관제시스템 문서 창 `/tech-docs-popup?view=sets`, 작업 014)**: 왼쪽 칸 맨 위 "문서 | 변경 건" 전환. 건 하나 = 접수·검토·수정·결과배포 네 칸(순서 강제 없음), 출처 4종(전산개발위·요청부서·자체·제작사 수정본). 관제문서는 **연결만**(역할: 원본·검토자료·수정내역·결과문서·기타, 복사·이동 없음, 건을 지워도 문서는 남음). 수정 칸 = 작업 내용(자유 작성, CardEditor) + 변경 줄(선택: 대상 종류·동작 추가/변경/삭제·대상 이름·값/정의/그림/파일). 대상 이름은 `norm_name`(앞뒤 공백 제거·연속 공백 하나·영문 대문자, 서버 `utils/adapt_text.py` = 프론트 `utils/targetName.ts`). 대상 목록·현재값은 저장하지 않고 변경 줄에서 계산(대상 이력·계단선). 버전은 베이스(제작사, PR 버전 `/pr-batches` 와 연결, 수치는 실시간) > 적응자료 버전(자유 입력). 엑셀 붙여넣기(TSV 미리보기)·엑셀 내려받기. 표 `skywatch_adapt_change_sets/_set_docs/_rows/_row_files`(047), API `/api/adapt-changes`, 서비스 `adapt_change_*`, 화면 `components/tech_docs/changesets/`, 반쪽 창 `/tech-docs/change-sets/:id`. 변경 줄 그림·파일은 `uploads/adapt_changes/`(API 로 내려줌). 남은 일: 찾기 트라이그램 인덱스 미사용(속도), 통합검색·벡터·`#AD:` 링크는 2차.
- **배포 묶음·심의 문서 올리기 (변경 건 보기 첫 화면 "배포 1년 보기", 작업 024)**: 실제로 적용한 날 하나 = 배포 묶음(`skywatch_adapt_deploy_sets`, 종류 base/adapt/non_skyline, 베이스는 PR 버전 연결·이름 복사). 묶음 ↔ 심의(변경) 건 `_set_items`(UNIQUE(묶음, 건) — 한 건이 인천·대구처럼 여러 묶음 가능), 묶음 ↔ 관제문서 `_set_docs`(plan/result/confirm/other, 연결만). 상태(계획 → 적용 → 확인 완료, 취소)·2주 예정일(적용일 + 14, 배포 아님은 없음)·D-day 는 저장하지 않고 계산(`services/adapt_deploy_common.status`, 화면은 글자만 `utils/deployStatus.ts`). 파일 올리기: `POST /api/adapt-deploys/files/read`(저장 없이 파일 이름·본문에서 번호·제목·심의일·제출·문서 종류·의결 장소/날짜 — `adapt_committee_parse`·`adapt_committee_decision`, 줄로 갈라진 표도 읽음) → `files/commit`(파일 하나 = 관제문서 하나 자동 등록: 심의 → (SKYLINE-1, SKY11), 배포 → (SKYLINE, SKY17), (project_code, category_code) 쌍으로 찾고 DB 에 없으면 그 코드로 등록 + 경고, 같은 분류 안에 이름·크기·sha256 이 같은 첨부가 있으면 그 문서를 연결(이름만 같으면 새로 등록), 커밋은 파일마다 한 번·실패하면 쓴 파일 삭제, 같은 번호 동시 올리기는 번호 키 advisory 잠금, 같은 번호(`doc_no_key` = "제"·공백·"호" 뺀 번호) 건에 붙임/없으면 새 심의 건, 필수 입력 없음). "24:00 이후" 날짜는 칩만 보여 주고 눌러야 들어감(기본 선택 없음). 심의 결과 문서는 "의결 결과" 문장에서 심의 결과(승인·반려·보류)도 짐작해 건의 빈 칸만 채움(`adapt_committee_decision.find_result`, 작업 035, 예전 건은 `backend/scripts/fill_committee_review_results.py`). 014 건의 `applied_date`·버전은 그대로 두고 1년 보기 "예전 기록" 줄로 읽기만, [묶음으로 옮기기](`legacy-move`, `adapt_deploy_legacy`)는 누를 때만(`legacy_moved_at`, 장소 없음·취소 안 됨·같은 적응자료/베이스 버전·PR 연결 묶음만 재사용, 결과문서는 묶음 "적용 결과"로 연결만). 취소된 묶음의 건은 배포일 없음으로 돌아온다. 문서 없이 완료(`applied_mark_*`·`confirmed_mark_*`)·빼기·배포 없음(`no_deploy_*`)은 확인창 없이 되돌리기 알림(`hooks/useUndoNotice`), 확인창은 묶음 삭제만. 2주 확인 알림은 화면 안 띠·배지만(종 알림 없음). 화면 `components/tech_docs/changesets/` 의 `ChangeSetYearMode`·`DeployYearView`·`CommitteeUploadSheet`·`DeploySetDetail`(진행 레일 `DeployRail`)·`CommitteeSections`(전산개발위 건 자세히: 배포·근거 문서·"검토·작업 내용"(예전 "더 적기", 작업 034)), 반쪽 창 `/tech-docs/deploy-sets/:id`, 주소 `?view=sets&year=&deploy=`. API `/api/adapt-deploys`, 서비스 `adapt_deploy_*`·`adapt_committee_*`. 새 변경 건 화면은 결과배포 칸·출처 "제작사 수정본"을 숨기고(기존 값은 읽기만) [건 목록]이 예전 목록. 작업 기록 `harness/tasks/024-dev-committee-deploy-sets.md`.
- **첨부 본문 추출 (작업 015)**: 관제문서 첨부 hwp(olefile)·hwpx·pdf·txt 는 업로드 때 `content_text` 에 본문 저장(`services/doc_text_*.py`, 실패해도 업로드 성공, 암호·배포용 hwp·스캔 pdf 제외). 기존 첨부는 `backend/scripts/extract_attachment_texts.py`(`--dry-run --limit 20` → `--only-missing`, 벡터는 백엔드를 끄고 `--reindex`). 개발 PC 에는 첨부 원본이 없어 내부망에서 실행해야 채워진다.
- **상단 바 날씨·기념일 효과 (작업 018·022)**: 기념일 예고 일수는 `skywatch_configs` 의 `bar_fx` 행(`{"lead_days":{코드:0~30}}`, 서비스 `bar_fx_settings_service`, API `GET/PUT /api/bar-fx-settings`, 누구나 수정·모든 PC 공통, 없거나 깨지면 기본값 성탄절 10일·나머지 1일). 화면은 관리 → 상단 바 효과(`settings/BarFxSettingsManager`). 날씨 저장 알림은 `utils/weatherBus.ts`(같은 창 이벤트 + BroadcastChannel, 없으면 storage) — 업무일지 작성 새 창에서 넣어도 메인 창 상단 바가 지금 근무 날씨일 때 한 번 재생(메인 창이 여럿이면 보이는 한 창만). 겹친 작은 창 Esc 는 `hooks/useEscLayer.ts`(맨 위 창 하나만 닫힘).
- **자리 비움 화면 효과·효과 미리 보기 (작업 031)**: 기념일 당일(현충일 제외)에만, 이 PC 의 SkyWatch 창 어디에서도 10분 입력이 없으면 메인 창 전체에 15초(기념일 + 지금 근무 날씨, 하늘 띠는 창 맨 위·떨어지는 날씨는 창 전체, 클릭 통과·바탕 칠 없음). 입력·새 알림·막 있는 창(`[role=dialog]`·`.fixed.inset-0`)·숨김이면 사라지거나 시작 안 함, 끝난 때부터 다시 10분. 입력 감시 `hooks/useActivityReport`(App 최상위, 팝업 포함) → `utils/fx/idleBus`(BroadcastChannel, 한 창만 `sw-idle-fx-owner`), 층 `components/fx/IdleFxLayer`(AppLayout 만), 조건 `utils/fx/idleGate`, 장면 `fxIdle`. 끄기 `localStorage['sw-idle-fx-off']`(상단 바 끄기와 독립). 관리 → 상단 바 효과 아래 "효과 안내·미리 보기"(`settings/FxGuidePanel`·`useFxPreview`). **개발 서버 StrictMode 는 새 캔버스 ref 를 뗐다 붙인다** — 효과 엔진(BarFx)을 ref 로 새로 만드는 곳은 뗀 엔진의 stop 알림을 무시하고 다시 붙으면 이어 재생해야 한다(`useIdleFxPlayer`·`useFxPreview`).
- **SkyNet 키워드 알림 (작업 040)**: SkyNet 이 문서 new 수집(자동·"지금 수집")·게시판 수집 끝에 **이번에 처음 들어온** 키워드 문서·게시글만 `skynet/skywatch_alert.py`(표준 urllib, 프록시 안 거침, 별도 스레드, timeout 5초, 실패해도 수집 성공·로그만)로 SkyWatch `POST /api/skynet-alerts/internal` 에 보낸다(헤더 `X-SkyWatch-Alert-Token`). 토큰은 SkyWatch `backend/.env` 의 `SKYNET_ALERT_TOKEN` = SkyNet `config.local.json` 의 `skywatch_alert.token`(또는 환경변수 `SKYWATCH_ALERT_TOKEN`, 주소 `skywatch_alert.url`/`SKYWATCH_ALERT_URL` 기본 `http://127.0.0.1:8000`) — 한쪽이라도 비면 기능 꺼짐(SkyWatch 403). 다시 매칭·손 매칭·month/range 등 기간 수집은 보내지 않는다(`crawler._match_new_batch_documents(collect=)`·`crawl_board_once` 의 새 글만). 서버(`services/skynet_alert_service.receive`)는 `skywatch_skynet_alert_keys`(`docno:<수집 부서>:<문서번호>` — 문서번호가 없으면 `doc:<id>` —·`board:<atcl_id>`, `INSERT … ON CONFLICT DO NOTHING RETURNING` 으로 새 키만, `services/skynet_alert_items`)로 이미 알린 것을 빼고 수집 한 번 = 알림 한 건(`skywatch_skynet_alerts`, 항목 JSON)을 저장, 종 알림은 **활성 사용자 전원**에게 `type='skynet'`, `ref_type='skynet_docs'|'skynet_board'`, `ref_id`=알림 번호, WebSocket 은 접속자에게 `{type:'skynet_alert', alert:{id,kind,finished_at,total,items(5),board_direct_url}}` broadcast. 조회 `GET /api/skynet-alerts/recent`(12시간 안 내 안 읽은 것)·`/{id}`(한 수집분 전부 + 게시글 칸, 매칭 해제·삭제된 것은 SkyNet DB 를 보고 뺌)·`POST /read`(내 것만 읽음, `skynet_alert_query`). 화면: 상단 바 아래 높이 0 받침의 `skynet/SkynetAlertDock`(classic `AppLayout`·v2 `AppShellV2`, z-45, 스트립 `SkynetAlertStrip`·발 `SkynetAlertWinHint`, 상태 `hooks/skynet/useSkynetAlerts`), 창이 숨었거나 다른 프로그램이 앞이면 창 제목 건수 깜빡임(`utils/windowTitleBlink`, 60초 뒤 고정), 문서만 생성음(`utils/skynetChime`, Web Audio), Windows 알림(`utils/skynetWinNotify`, 보안 주소·허용·이 PC 켜짐일 때만, 허용 요청은 버튼으로만). 한 PC 여러 창은 `utils/skynetAlertBus`(닫음 BroadcastChannel `sw-skynet-alert`+`localStorage['sw-skynet-alert-closed:<사용자id>']` 같은 사용자 창끼리, 한 번 울림 `sw-skynet-alert-ring:<sound|win>:<알림번호>` — 소리는 클릭·키 입력으로 소리가 준비된 창끼리만). 이 PC 설정 `sw-skynet-alert-sound-off`·`-win-off`·`-hint-off`(관리 → SkyNet 알림 `settings/SkynetAlertSettings`). 목록 `?alert=` 띠 `skynet/SkynetAlertBand`(문서 목록·게시판). 도움말 `#skynet`·`#skynet-alert-windows`. "보안 주소로 취급"은 화면 주소(:5173)만 등록하면 되고 `ws://…:8000`·`/uploads` 는 혼합 콘텐츠로 막히지 않음(Chrome·Edge 헤드리스 시험, 작업 문서 3장). 배포는 `patch/skynet/`(목록 파일에는 없음)도 SkyNet 폴더에 덮어쓰고 SkyNet 재시작 + 양쪽 토큰 설정.
- **야간 날씨 이어받기·일지 창 효과 (작업 023)**: 야간 일지에 자기 날씨가 없으면 같은 날 주간의 마지막 날씨를 보여 줄 때만 이어받는다(저장·복사 없음, 규칙 한 곳 `services/weather_values.inherit_from`/`inherited`). 응답의 `weather` 는 자기 기록 그대로(put expected 비교 대상)이고 이어받은 값은 `inherited`(`{code,at,by,by_name,from_shift}`, 날씨 get·current·일지 상세·근무일지 보기) / 근무 목록 `inherited_code` 에 따로 실린다. 화면은 흐린 글씨 "주간에서 이어짐", 야간에 넣으면 자체 기록 시작. 일지 보기 창(메인 `LogDetailModal`·새 창 view-popup 공용 `logs/LogDetailHeader`) 머리 막대에 그 일지 날짜 당일 기념일·그 근무 날씨 아이콘 + 4초 효과(`hooks/useLogFx.ts`·`components/fx/LogFx.tsx`, 엔진 `buildLogScene`·`play(scene,{alphaMul})`), 같은 일지는 창마다 한 번(`sessionStorage['sw-log-fx-last']`), 끄기 `localStorage['sw-log-fx-off']`(관리 → 상단 바 효과 "일지 창에서도 재생"), 상단 바 끄기·움직임 줄이기·숨은 창·상단 바 재생 중이면 자동 재생 없음.

## 11. 작업 시 주의 (경험)
- 소스 수정 후 **2회 리뷰**, 화면 변경은 라이트/다크 둘 다 브라우저로 확인.
- 이 저장소에서 Claude Code 의 Grep 도구가 일부 파일을 빠뜨린 적이 있다. "없다"고 결론 내기 전 `Select-String` 이나 실제 화면으로 재확인.
- PowerShell 큰따옴표 안의 `$`·`${}` 는 변수로 바뀐다. JS/JSX 템플릿 문자열 편집은 편집 도구로.
- 메모리 8GB PC: 모델을 올리는 프로세스를 두 개 띄우면 죽는다 (검색 평가는 백엔드를 끄고).
- 기존 lint 오류(사용 안 하는 변수, effect 안 setState 등)가 남아 있다. 고친 줄에서 새 오류만 없게 한다.
- `.gitignore` 의 `**/logs/` 때문에 `frontend/src/components/logs/` 는 git 에 없고 Tailwind 도 읽지 않는다. 그 폴더에 새 클래스를 쓰면 index.css 의 `@source inline(...)` 에 같이 적어야 만들어진다 (폴더 전체를 `@source` 하면 기존 화면 모양이 바뀜). `v2:!클래스`·`클래스!` 강제 표기는 inline 에서 안 만들어져 일반 CSS 로 처리했다.

## 12. 작업 방식 — 하네스 (역할 분리, 2026-11-12)
기능 추가·화면 변경은 세 역할을 거친다. 역할 정의는 `.claude/agents/*.md`, 작업 기록은 `harness/tasks/NNN-이름.md`(틀: `harness/TEMPLATE.md`).

| 순서 | 역할 (agent) | 하는 일 | 코드 수정 |
|---|---|---|---|
| 1 | 교대근무자 `shift-worker` | 요청을 근무자 언어로 정리, 사용 시나리오, 수용 기준 | 안 함 |
| 2 | 디자이너 `ui-designer` | **`frontend-design` 스킬** 로 배치·문구·상태·라이트/다크 명세 (목업은 `skywatch/mockup/`) | 안 함 |
| 3 | 코더 `coder` | 명세대로 구현 → tsc·lint → patch 반영 → 도움말 갱신 | 함 |
| 4 | 교대근무자 `shift-worker` | 수용 기준으로 검사, 남은 불편은 다음 작업으로 | 안 함 |

- **사용자 = 교대근무자.** 관리자 업무(사용자·코드 관리, PR 버전 등록 등)도 근무자가 대행한다. 관리자 전용 흐름을 따로 설계하지 않고, 근무자 화면 안에서 끝나게 한다.
- **판단 우선순위: 근무자 사용 편의 > 기존 습관 유지 > 디자인 개성 > 구현 편의.** 역할 간 의견이 부딪히면 이 순서로 정하고, 정하기 어려우면 사용자에게 묻고 작업 문서 "5. 결정 기록"에 남긴다.
- 디자인 개성(스킬의 과감한 시도)은 한 화면에 한 곳만. 기존 v2 디자인 언어와 classic 화면 불변 원칙이 우선.
- 작은 수정(문구·버그 한 줄)은 1·4단계를 짧게 하거나 생략해도 되지만, 작업 문서에는 한 줄이라도 남긴다.
- 메인 대화(Claude)는 조율만 한다: 역할 결과를 작업 문서에 모으고, 단계 사이에 사용자 확인이 필요한 결정을 묻는다.

## 13. 글자색 가독성 규칙 (작업 010, 2026-12-04 — 모든 개발에 항상 적용)
라이트에서 쓴 글을 다크에서, 다크에서 쓴 글을 라이트에서 읽어도 모든 글자가 읽혀야 한다. 상세·표: `skywatch/docs/color-contrast-guide.md`, 목업 `skywatch/mockup/color-contrast.html`.
- 글자 대비: 본문·라벨·안내문 4.5:1, 굵은(700+)·24px+·배지 3:1. 다크 기준 바탕 `#1E293B`, 라이트 `#FAFAF8`.
- 글자·바탕 클래스는 라이트↔다크 짝으로 쓴다: `text-slate-700 dark:text-slate-200`, `text-slate-500 dark:text-slate-400`(안내문 최소), `bg-white dark:bg-slate-900`(팝업 안 상자는 `dark:bg-slate-800`), 상태색 `bg-{색}-100 text-{색}-700 dark:bg-{색}-500/15 dark:text-{색}-300`.
- 새 코드의 상태색 글자는 700 단계(흰 바탕에서 600 은 amber·green·orange·sky·cyan 이 4.5 미달). `text-slate-400` 은 글자에 쓰지 않는다. 진한 노랑 칠 위 글자는 `text-slate-900`, 흰 글자 금지.
- v2 는 `--v2-text`·`--v2-muted`·`--v2-panel` 변수를 먼저 쓴다. classic 은 라이트 클래스를 그대로 두고 `dark:` 만 덧붙인다.
- `frontend/src/index.css` 의 "다크 표면 내부의 기본 텍스트 가독성 보정"(`.dark :is(.bg-slate-900, .bg-slate-950, …)` 안의 slate·gray 글자 보정)이 `dark:` 짝 없는 옛 클래스를 다크 바탕 안에서 받쳐 주지만, 새 코드는 여기에 기대지 않고 짝 클래스를 직접 쓴다. (밝은 칠을 다크에서도 그대로 두는 전용 클래스는 없다 — 그런 요소는 `dark:` 짝을 같은 색으로 명시한다.)
- 사용자 본문(일지·카드·문의·PR·문서)은 **저장 HTML 을 바꾸지 않는다**. 보여 줄 때 DOMPurify 훅(보기)·`SwContrast` 꾸밈(편집기)이 `data-sw-fg/bg` 와 `--sw-fg-l/-d`·`--sw-bg-l/-d` 를 붙이고 CSS 가 `.dark` 로 고른다(색상은 그대로, 밝기만). 새 본문 보기·편집기를 만들면 이 경로를 반드시 탄다(`.sw-content` + DOMPurify, 편집기 extensions 에 `SwContrast`). 시험 확인서 PDF 는 흰 종이 기준으로 `backend/app/services/pr_report_color.py` 가 같은 라이트 규칙을 적용한다.
- 형광펜은 두 테마 같은 칠 + 진한 글자 `#0f172a`. 붙여넣은 흰 칠은 다크에서 투명, 밝은 표 칸은 같은 색조의 어두운 칸.
- 편집기 글자색·형광펜 팔레트는 가이드 팔레트만 쓴다(`logs/ToolbarColorPicker.tsx`).
- 화면을 바꾸면 라이트/다크 × classic/v2 네 조합을 확인한다(가이드 D 체크리스트). 남은 일: 기존 화면 라이트의 굵지 않은 600 단계 상태색 글자 38곳(다음 작업).
