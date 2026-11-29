// 자료실 [사용하기]를 누르면 문서 편집기에 처음 채워 넣을 양식 내용.
// 양식 본문이 DB에 아직 없어서, 주간 회의록은 편집기 시연 문서를 쓰고 나머지는 제목 틀만 만들어요.
import { demoWeeklyMinutes } from '../DocumentEditor/documentData';

const outline = (name: string, sections: string[]) =>
  `<h1>${name}</h1><p></p>` + sections.map((s, i) => `<h2>${i + 1}. ${s}</h2><ul><li><p></p></li></ul>`).join('');

const TEMPLATE_DOCS: Record<string, { title: string; html: string }> = {
  '주간 회의록': { title: demoWeeklyMinutes.title, html: demoWeeklyMinutes.html },
  '사용자 리서치': { title: '사용자 리서치', html: outline('사용자 리서치', ['조사 목적', '인터뷰 질문', '조사 결과', '인사이트']) },
  '진행 보고서': { title: '진행 보고서', html: outline('진행 보고서', ['이번 주에 한 일', '이슈 · 도움 필요', '다음 계획']) },
};

/** 양식 이름 → 편집기 제목·처음 내용. 모르는 양식이면 제목만 있는 빈 문서 */
export const templateDoc = (name: string) => TEMPLATE_DOCS[name] ?? { title: name, html: `<h1>${name}</h1><p></p>` };
