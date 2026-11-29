const assets = import.meta.glob<string>('./library/*', { eager: true, query: '?url', import: 'default' });

export const libraryFiles = [
  { name: '최종 발표자료.docx', url: assets['./library/presentation.docx'], type: 'docx', size: '3.5 KB', author: '김민지', days: 2 },
  { name: '인터뷰 결과 정리.docx', url: assets['./library/interview.docx'], type: 'docx', size: '3.5 KB', author: '이지은', days: 2 },
  { name: '주간 회의록.docx', url: assets['./library/minutes.docx'], type: 'docx', size: '3.5 KB', author: '김민지', days: 3 },
  { name: '사용자 리서치.docx', url: assets['./library/research.docx'], type: 'docx', size: '3.5 KB', author: '문가영', days: 4 },
  { name: '진행 보고서.docx', url: assets['./library/report.docx'], type: 'docx', size: '3.5 KB', author: '이지은', days: 5 },
  { name: '주간 회의록.pdf', url: assets['./library/minutes.pdf'], type: 'pdf', size: '11.6 KB', author: '김민지', days: 6 },
  { name: '사용자 리서치.pdf', url: assets['./library/research.pdf'], type: 'pdf', size: '11.4 KB', author: '문가영', days: 7 },
  { name: '진행 보고서.pdf', url: assets['./library/report.pdf'], type: 'pdf', size: '11.2 KB', author: '이지은', days: 8 },
];

export type LibraryFile = (typeof libraryFiles)[number];

export const recommendations = [
  { name: '주간 회의록', description: '안건, 결정 사항, 다음 할 일에 대해 쓸 수 있어요' },
  { name: '사용자 리서치', description: '인터뷰 질문과 조사 결과를 정리할 수 있어요' },
  { name: '진행 보고서', description: '진행한 작업과 다음 계획을 공유할 수 있어요' },
].map(item => ({ ...item, formats: libraryFiles.filter(file => file.name.split('.')[0] === item.name) }));
