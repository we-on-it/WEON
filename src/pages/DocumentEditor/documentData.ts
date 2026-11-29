// ⚠️ 디미버스 시연용 더미 데이터입니다. 문서·양식 테이블이 Supabase에 생기면 교체합니다.
import { getMyTeams, getTeamMembers } from '../../mocks/queries';

export type DocProject = { id: string; name: string };

/** 저장 팝업의 '저장 프로젝트' 목록 */
export const demoDocProjects: DocProject[] = getMyTeams().map((t) => ({ id: t.id, name: t.name }));

// 더미 데이터는 't1', Supabase로 받으면 id가 uuid라 이름(MIDU)으로 찾아요
const miduTeam = getMyTeams().find((t) => t.id === 't1') ?? getMyTeams().find((t) => t.name === 'MIDU');
const midu = getTeamMembers(miduTeam?.id ?? 't1');
const leader = midu.find((m) => m.role === 'leader') ?? midu[0];
const attendees = midu.map((m) => m.name).join(' · ');

/** '주간 회의록' 양식으로 시작한 문서 (Figma 용지 내용) */
export const demoWeeklyMinutes = {
  title: '11월 2주차 주간 회의록',
  templateName: '주간 회의록',
  projectId: miduTeam?.id ?? 't1',
  html: `
<h1>11월 2주차 주간 회의록</h1>
<p><span style="font-size: 13px; color: var(--foreground-tertiary)">작성자&nbsp;&nbsp;${leader?.name ?? '팀장'}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;일시&nbsp;&nbsp;2026.11.10 (화) 19:00&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;참석자&nbsp;&nbsp;${attendees}</span></p>
<hr>
<h2>1. 안건</h2>
<ul>
  <li><p>인터뷰 결과 공유 — 5명 중 4명이 일정 관리 부담을 가장 큰 불편으로 꼽음</p></li>
  <li><p>메인 화면 와이어프레임 피드백</p></li>
  <li><p>중간 발표 역할 분배</p></li>
</ul>
<h2>2. 결정 사항</h2>
<ul>
  <li><p>홈 화면 상단에 ‘오늘 할 일’ 위젯을 먼저 보여주기로 함</p></li>
  <li><p>발표 자료는 <strong>11/14(금)까지</strong> 초안 공유 <mark data-color="var(--palette-yellow-200)" style="background-color: var(--palette-yellow-200)">(필수)</mark></p></li>
</ul>
<h2>3. 다음 할 일</h2>
<ol>
  <li><p>인터뷰 결과 요약 정리 — ${midu[2]?.name ?? '이지은'} (~11/12)</p></li>
  <li><p>와이어프레임 수정 반영 — ${midu[1]?.name ?? '이시은'} (~11/13)</p></li>
  <li><p>발표 스크립트 초안 — ${midu[3]?.name ?? '김민지'} (~11/14)</p></li>
</ol>
<h2>4. 기타 메모</h2>
<p></p>
`.trim(),
};
