# WEON

## 커밋 규칙

```
<타입>: <요약>
```

| 타입 | 언제 쓰나 | 예시 |
|---|---|---|
| `feat` | 새 기능 | `feat: 메인 페이지 추가` |
| `fix` | 버그 수정 | `fix: 모바일 메뉴 오류 수정` |
| `docs` | 문서 수정 | `docs: README 수정` |
| `style` | 포맷 등 동작과 무관한 수정 | `style: 들여쓰기 정리` |
| `design` | UI/CSS 변경 | `design: 버튼 색상 변경` |
| `refactor` | 동작은 같고 구조만 개선 | `refactor: 헤더 분리` |
| `chore` | 설정, 빌드, 배포 등 | `chore: 도메인 연결` |

- 요약은 한국어, 50자 이내, 마침표 없음
- 한 커밋에는 한 가지 작업만

## 브랜치 구조

```
main                  ← 배포 브랜치 (직접 커밋 X)
 ├ feat/button        ← 작업 단위 브랜치
 ├ design/color-token
 └ fix/mobile-menu
```

| 브랜치 | 역할 |
|---|---|
| `main` | 배포되는 코드. 작업 브랜치에서 PR로만 합침 |
| `<타입>/<작업명>` | 작업 하나당 브랜치 하나. `main`에서 따고, 끝나면 `main`으로 PR |

- `<타입>`은 커밋 타입과 같이 씀 (`feat`, `fix`, `docs`, `style`, `design`, `refactor`, `chore`)
- `<작업명>`은 영어 소문자, 단어는 `-`로 연결 (예: `feat/login-page`)
- merge된 브랜치는 삭제

```bash
git switch main && git pull           # 1. main 최신화
git switch -c feat/login-page         # 2. 작업 브랜치 만들기
git push -u origin feat/login-page    # 3. 커밋 후 push
```

4. GitHub에서 `main`으로 PR → 리뷰 후 merge → 브랜치 삭제

## 스토리북

팀 프로젝트 홈은 `npm ci` 후 `npm run dev`를 실행하고 `/team-project-home/`에서 확인합니다.
Storybook의 `Pages/TeamProjectHome`에는 실제 데모 데이터 화면과 Figma 비교용 화면, 목록 보기, 빈 보드가 있습니다.

```bash
npm install
npm run storybook        # http://localhost:6006
npm run build-storybook  # storybook-static/ 로 정적 빌드
```

- 컴포넌트는 `src/components/<이름>/` 아래에 `컴포넌트.tsx` + `컴포넌트.stories.tsx`로 둡니다
- 화면(페이지)은 `src/pages/<이름>/` 아래에 두고, 스토리 제목은 `Pages/<이름>`으로 씁니다
- 전역 폰트 설정은 `src/styles/global.css`, 웹폰트 링크는 `.storybook/preview-head.html`

## 컬러

```css
.button { background: var(--fill-brand); color: var(--foreground-inverted); }
.button:hover { background: var(--fill-brand-hover); }
```

- 화면 작업에는 **semantic 변수**(`--background-*`, `--foreground-*`, `--fill-*`, `--border-*`)와 강조용 `--accent-*`를 쓰고, `--palette-*`는 직접 쓰지 않기
- 목록은 스토리북 `Foundations/Color`에서 확인, 클릭하면 `var(...)` 복사
### 그라디언트 · 그림자

```css
.card { box-shadow: var(--shadow-normal); }  /* --shadow-weak, --shadow-normal */
```

- 그림자 목록은 스토리북 `Foundations/Shadow`에서 확인

### 화면 배경

- 모든 화면의 배경은 `src/styles/global.css`의 `body`(`--background-default`, 뷰포트 고정) **한 곳에서만** 정한다
- 화면·탭·컴포넌트에서 `html` · `body` · `AppLayout` · 페이지 최상단에 배경을 따로 깔거나 덮어쓰지 않는다. 시안에서 화면마다 배경이 달라 보여도 전역 배경을 쓴다
- 진입점 `index.html`에도 배경색을 적지 않는다 (`global.css`가 빌드 때 `<head>`에 들어가서 첫 화면부터 깔림)
- 카드·패널처럼 화면 위에 올라가는 요소는 `--background-floated` 등 토큰을 그대로 쓴다

## 간격 · 모서리

```css
.card { display: flex; gap: var(--gap-8); padding: var(--padding-16); border-radius: var(--round-16); }
.chip { border-radius: var(--round-pill); }
```

- `--gap-*`, `--padding-*`, `--round-*` (숫자 = px). 목록은 `src/styles/numbers.css`

### 토큰 갱신

`src/styles/colors.css`, `src/styles/numbers.css`는 아래 JSON에서 자동 생성되는 파일이라 직접 수정하지 않습니다.

| 파일 | 내용 | 갱신 방법 |
|---|---|---|
| `src/styles/tokens/figma-variables.tokens.json` | 팔레트·semantic 색 (Figma 변수) | Figma에서 변수 export → 파일 교체 |
| `src/styles/tokens/figma-styles.tokens.json` | 그라디언트·그림자 (Figma 스타일) | 스타일은 export되지 않아 값을 직접 수정 |
| `src/styles/tokens/figma-numbers.tokens.json` | 간격·모서리 (Figma 숫자 변수) | Figma에서 변수 export → 파일 교체 |

```bash
npm run tokens   # JSON → colors.css, numbers.css 재생성
```

## 화면 폭

| 항목 | 값 | 설명 |
|---|---|---|
| 디자인 기준 | 1502px | Figma 시안 폭. 이 폭에서 시안과 똑같이 보여야 함 |
| 데스크톱 최소 폭 | 1280px | 이보다 좁으면 모바일 레이아웃으로 바뀜 (아래) |
| 확인할 높이 | 약 600px | 1280×720 노트북에서 브라우저 UI를 뺀 높이 |

- 1280px 이상에서는 고정 폭 대신 `flex`, `max-width` 등으로 폭에 맞춰 늘고 줄게 만들기
- 어느 폭에서도 화면이 잘리거나 가로 스크롤이 생기면 안 됨
- **1280px 미만** 은 시안 없이 데스크톱 시안을 바탕으로 정한 모바일 레이아웃을 씀. 미디어 쿼리는 `@media (max-width: 1023px)` 하나만 쓰고, 각 컴포넌트·화면 CSS 맨 아래에 모아 둠 (JS에서는 `useIsMobile`)
  - 768~1023px은 같은 레이아웃을 본문 가운데 720px, 앱 바 480px로 띄움 (AppLayout · Sidebar)
  - 사이드바 → 화면 아래 앱 바(메뉴 5개, 높이 `--mobile-app-bar-height`) + 팀 프로젝트 화면 위쪽 팀 전환 탭 (`Sidebar`)
  - 본문 좌우 여백 16, 카드 여백 16 · radius 16, 2·3열 배치는 한 열로, 표는 줄마다 카드 모양으로
  - 타이포는 모바일 세트를 따로 두지 않고 `global.css`에서 Heading 토큰만 한 단계씩 줄임 (본문·캡션은 그대로)
  - 확인 폭: 375px · 1024px
- 600px 높이에서 주요 버튼이 화면 밖으로 밀리지 않는지 확인

## 화면 추가 · 배포

`main`에 merge되면 GitHub Actions(`.github/workflows/pages.yml`)가 빌드해서 [weonit.kr](https://weonit.kr)에 자동 배포합니다.

| 주소 | 내용 |
|---|---|
| `/` | 홈 화면 (루트 `index.html` → `home/main.tsx`) |
| `/my-tasks/`, `/team-project-home/` … | 화면별 페이지 |
| `/storybook/` | Storybook 정적 빌드 |

새 화면을 weonit.kr에 올리려면:

1. 화면은 `src/pages/<이름>/`에 만들고, 루트에 `<경로>/index.html` + `<경로>/main.tsx` 진입점을 만든다 (`my-tasks/` 참고)
2. `vite.config.ts`의 `input`에 `'<경로>/index.html'` 추가
3. 사이드바 메뉴에 해당하는 화면이면 각 진입점 `App.tsx`의 메뉴 이동에 경로 추가

```bash
npm run build                     # dist/ 로 빌드
npx vite preview                  # http://localhost:4173 에서 배포본 확인
```

## Google Analytics

목적: **어디서 이탈하는지** 찾고, **AI 결과가 마음에 드는지** 보고 서비스를 개선하기.

- 측정 ID `G-YTSXR6JDY7` (GA 속성 "WEON"). `vite.config.ts`의 플러그인이 빌드할 때 `input`의 모든 화면에 넣어서, 새 화면을 추가해도 따로 할 일이 없어요
- `npm run dev`에서는 보내지 않고, 브라우저 콘솔에 `[analytics] 이벤트명`으로만 찍혀요
- 실제로 보내는 건 **weonit.kr에서 열었을 때만**이에요. Storybook · Chromatic 스냅샷 · `vite preview`(localhost) · `weonit.kr/storybook/`에서는 보내지 않아요 (Storybook도 같은 vite 설정으로 빌드돼서, 막지 않으면 Chromatic 스냅샷 수백 개가 미국 방문자로 잡혀요)
- 맞춤 이벤트는 `track('이벤트명', { ... })` (`src/lib/analytics.ts`)로 보내요
- ⚠️ 팀 이름 · 태스크 제목 · 공지 내용처럼 **사용자가 입력한 글은 절대 보내지 않아요**. 개수 · 상태 값 · 정해진 이름만 보내요

### 이벤트 목록

| 흐름 | 이벤트 | 파라미터 | 보는 것 |
|---|---|---|---|
| 팀 만들기 | `team_create_open` | | 모달을 연 수 |
| | `team_create_complete` | `edit`, `member_count`, `period_days` | 1단계 [다음]까지 간 수 |
| | `team_invite_copy` | `success` | 초대 링크를 복사했는지 |
| | `team_create_start_project` | | [프로젝트 시작하기]까지 간 수 |
| | `team_create_close` | `step`(info·created), `created` | 어느 단계에서 닫았는지 (이탈) |
| 프로젝트 시작 | `project_start_open` | `resumed`, `from_view` | 시작하기를 연 수 · 이어서 쓰기 |
| | `project_start_close` | `view`(input·loading·result·error·ground-rule), `attempts` | 어느 화면에서 닫았는지 (이탈) |
| | `project_start_complete` | `milestone_count`, `attempts`, `recommended_kept`/`recommended_total`, `option_changed`, `custom_count`, AI 결과였다면 `kept_as_is` 등 비교값 | 끝까지 마친 수 · 최종적으로 AI 결과를 얼마나 고쳤는지 · 추천 그라운드 룰을 얼마나 받아들였는지 |
| AI 마일스톤 | `ai_milestone_generate` | `attempt`, `reason`(first·input_changed·retry·after_cancel) | AI를 부른 수 · 왜 다시 불렀는지 |
| | `ai_milestone_result` | `attempt`, `count`, `duration_ms` | 성공 · 걸린 시간 |
| | `ai_milestone_error` | `attempt`, `duration_ms` | 실패 |
| | `ai_milestone_cancel` | `via`(cancel·close), `waited_ms` | 기다리다 포기했는지 |
| | `ai_milestone_manual` | `attempts` | 실패 후 직접 만들기로 간 수 |
| | `ai_milestone_back` | | 결과를 보고 [이전]으로 입력 화면에 돌아간 수 |
| | `ai_milestone_accept` | `kept_as_is`, `renamed`, `date_changed`, `added`, `removed`, `ai_count`, `final_count`, `attempts`, `source` | **AI 만족도**: AI 결과를 처음 [다음]으로 넘길 때 얼마나 고쳤는지 (AI 결과마다 한 번) |
| 태스크 | `task_status_change` | `from`, `to` | 상태를 바꾸는지 (활성도) |
| | `task_done_request` | `from` | 완료(결과물 제출)로 가려는 시도 |
| | `task_save` | `is_new`, `status`, `important`, `assigned` | 태스크를 만들고 고치는지 |
| | `task_delete` | `status` | 태스크 삭제 |
| 협업 | `request_action` | `kind`, `type`, `was_unread` | 받은 요청에 반응하는지 |
| | `notice_submit` | `is_new`, `pinned`, `request_confirm`, `file_count` | 공지를 쓰는지 |
| 화면 | `tab_view` | `menu`, `tab` | 어느 탭을 보는지 |

**AI 만족도 읽는 법:** `ai_milestone_accept`에서 `kept_as_is=true` 비율이 높을수록 AI 결과를 그대로 썼다는 뜻이에요. `renamed` · `date_changed` · `added` · `removed`가 크거나 `reason=input_changed`, `ai_milestone_back`, `ai_milestone_cancel`이 많으면 결과가 마음에 안 들었다는 신호예요.

### GA 관리 화면에서 한 번 해 둘 것

- **파라미터를 맞춤 측정기준으로 등록:** 관리 → 맞춤 정의 → 맞춤 측정기준 만들기 (범위: 이벤트). 위 표의 파라미터 이름을 그대로 적어요 (`view`, `step`, `reason`, `kept_as_is`, `attempt`, `tab` 등). 등록하지 않으면 이벤트 수만 보이고 파라미터 값별로는 나눠 볼 수 없어요. 등록한 뒤부터 쌓여요
- **주요 이벤트 지정:** 관리 → 이벤트에서 `team_create_complete`, `project_start_complete`를 주요 이벤트로 표시
- **이탈 보기:** 탐색 → 유입경로 탐색 분석에서 `project_start_open → ai_milestone_result → ai_milestone_accept → project_start_complete`처럼 단계를 넣으면 단계별 이탈률이 나와요

## 아이콘

```tsx
import { Icon } from './components/Icon/Icon';

<Icon name="bell" />                          // 24px, 기본
<Icon name="bell" size={16} fill />           // 16px, 채움 버전
<Icon name="search" style={{ color: '#2563eb' }} title="검색" />
```

- 크기 규칙: `size` 22 미만은 16px 원본, 22 이상은 24px 원본을 사용 (컴포넌트가 자동 선택)
- 색은 `color`로 지정 (SVG가 `currentColor` 사용)
- 목록은 스토리북 `Foundations/Icon > All`에서 확인, 클릭하면 이름 복사
- 추가: `src/assets/icons/16/`, `src/assets/icons/24/`에 `<이름>[-fill].svg`를 각각 넣고 `src/components/Icon/icons.ts` 목록에 이름 추가
