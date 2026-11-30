import { useId, useState, type ReactNode } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../../components/Dropdown/Dropdown';
import { FilterButton } from '../../components/FilterButton/FilterButton';
import { Icon } from '../../components/Icon/Icon';
import { SearchField } from '../../components/SearchField/SearchField';
import {
  demoLibraryFiles,
  demoLibraryMembers,
  demoLibraryNow,
  demoRecommendedTemplates,
  demoTeamTemplates,
  type LibraryFile,
  type LibraryMember,
  type RecommendedTemplate,
  type TeamTemplate,
} from './libraryData';
import styles from './TeamLibrary.module.css';

export type TeamLibraryProps = {
  recommended?: RecommendedTemplate[];
  teamTemplates?: TeamTemplate[];
  files?: LibraryFile[];
  /** 등록자 이름 표시 · 등록자 필터 */
  members?: LibraryMember[];
  /** 기준 시각 ('2일 전' 계산). 기본: 시연용 현재 시각 */
  now?: string;
  /** 추천 양식 '사용하기' → 문서 편집기로 (편집기 연결 전에는 비워 둬도 돼요) */
  onUseTemplate?: (template: RecommendedTemplate) => void;
  /** 팀 양식 '양식 열기' */
  onOpenTemplate?: (template: TeamTemplate) => void;
  /** 파일 카드를 눌렀을 때. url이 있으면 다운로드도 같이 돼요 */
  onOpenFile?: (file: LibraryFile) => void;
  className?: string;
};

/* ── 필터 ───────────────────────────────────────────── */

const TYPE_ALL = '모든 유형';
const AUTHOR_ALL = '등록자 전체';
const SORTS = ['최신 순', '오래된 순', '이름 순'] as const;

/** 확장자 → 유형 필터 이름 */
const TYPE_GROUPS: Record<string, string> = {
  docx: '문서', doc: '문서', hwp: '문서', txt: '문서',
  pdf: 'PDF',
  ppt: '발표 자료', pptx: '발표 자료', key: '발표 자료',
  xls: '표', xlsx: '표', csv: '표',
  png: '이미지', jpg: '이미지', jpeg: '이미지', gif: '이미지', webp: '이미지', svg: '이미지',
};
const extOf = (name: string) => {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
};
const typeOf = (name: string) => TYPE_GROUPS[extOf(name)] ?? '기타';

function Filter({ label, value, options, onChange, isDefault }: {
  label: string; value: string; options: string[]; onChange: (v: string) => void; isDefault: boolean;
}) {
  return (
    <DropdownMenu width={180} trigger={<FilterButton applied={!isDefault} aria-label={`${label}: ${value}`}>{value}</FilterButton>}>
      <MenuRadioGroup value={value} onValueChange={onChange}>
        {options.map((option) => <MenuRadioItem key={option} value={option} label={option} />)}
      </MenuRadioGroup>
    </DropdownMenu>
  );
}

/* ── 날짜 ───────────────────────────────────────────── */

const monthDay = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' });

function ago(iso: string, now: string) {
  const minutes = Math.floor((Date.parse(now) - Date.parse(iso)) / 60000);
  if (minutes < 1) return '방금';
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}시간 전`;
  return `${Math.floor(minutes / 1440)}일 전`;
}

const fileSize = (bytes: number) => {
  const mb = bytes / (1024 * 1024);
  return mb < 1 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${mb.toFixed(1)} MB`;
};

/* ── 접히는 섹션 ─────────────────────────────────────── */

function FoldSection({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const bodyId = useId();
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>
        <button type="button" className={styles.fold} aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>
          <Icon name={open ? 'chevron-down' : 'chevron-right'} size={24} />
          {title}
        </button>
      </h2>
      <div id={bodyId} hidden={!open}>{children}</div>
    </section>
  );
}

/* ── 화면 ───────────────────────────────────────────── */

/**
 * 자료실 콘텐츠 영역 (Figma `첨부파일 · 추천 양식 선택과 파일 검색` node 587:12051).
 * 사이드바·프로젝트 탭은 바깥 화면(TeamProjectHome)이 그리고, 이 컴포넌트는 탭 안 내용만 그려요.
 */
export function TeamLibrary({
  recommended = demoRecommendedTemplates,
  teamTemplates = demoTeamTemplates,
  files = demoLibraryFiles,
  members = demoLibraryMembers,
  now = demoLibraryNow,
  onUseTemplate,
  onOpenTemplate,
  onOpenFile,
  className,
}: TeamLibraryProps) {
  const filesTitleId = useId();
  const [type, setType] = useState(TYPE_ALL);
  const [author, setAuthor] = useState(AUTHOR_ALL);
  const [sort, setSort] = useState<string>(SORTS[0]);
  const [query, setQuery] = useState('');

  const nameOf = (id: string) => members.find((m) => m.id === id)?.name ?? '알 수 없음';
  const avatarOf = (id: string) => {
    const name = nameOf(id);
    return <Avatar size="small" initial={name.charAt(0)} src={members.find((m) => m.id === id)?.avatarUrl ?? undefined} />;
  };
  const typeOptions = [TYPE_ALL, ...new Set(files.map((f) => typeOf(f.name)))];
  const authorOptions = [AUTHOR_ALL, ...new Set(files.map((f) => nameOf(f.uploadedBy)))];

  const term = query.trim().toLocaleLowerCase();
  const shown = files
    .filter((f) => (type === TYPE_ALL || typeOf(f.name) === type)
      && (author === AUTHOR_ALL || nameOf(f.uploadedBy) === author)
      && f.name.toLocaleLowerCase().includes(term))
    .sort((a, b) => sort === '이름 순' ? a.name.localeCompare(b.name, 'ko')
      : sort === '오래된 순' ? Date.parse(a.updatedAt) - Date.parse(b.updatedAt)
      : Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  const resetFilters = () => { setType(TYPE_ALL); setAuthor(AUTHOR_ALL); setQuery(''); };

  return (
    <div className={[styles.library, className].filter(Boolean).join(' ')}>
      {recommended.length > 0 && (
        <FoldSection title="추천 양식">
          <ul className={styles.recommended}>
            {recommended.map((t) => (
              <li key={t.id} className={styles.card}>
                <div className={styles.cardHead}>
                  <h3 className={styles.cardTitle}>{t.name}</h3>
                  <p className={styles.cardDesc}>{t.description}</p>
                </div>
                <div className={styles.cardFoot}>
                  <span className={styles.formats}>
                    {t.formats.map((f) => (
                      <Badge key={f} size="medium" shape="pill" type={f === 'pdf' ? 'critical-weak' : 'brand-weak'}>
                        {f === 'pdf' ? 'PDF' : 'Docx'}
                      </Badge>
                    ))}
                  </span>
                  <Button size="small" variant="neutral-solid" onClick={() => onUseTemplate?.(t)} aria-label={`${t.name} 양식 사용하기`}>
                    사용하기
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </FoldSection>
      )}

      {teamTemplates.length > 0 && (
        <FoldSection title="사용 중인 팀 양식">
          <ul className={styles.teamTemplates}>
            {teamTemplates.map((t) => (
              <li key={t.id} className={`${styles.card} ${styles.teamCard}`}>
                <div className={styles.teamHead}>
                  <span className={styles.tile} aria-hidden><Icon name="document" size={24} /></span>
                  <div className={styles.cardHead}>
                    <h3 className={styles.cardTitle}>{t.name}</h3>
                    <p className={styles.cardDesc}>{t.source}</p>
                  </div>
                </div>
                <div className={styles.cardFoot}>
                  <p className={styles.added}>
                    {avatarOf(t.addedBy)}
                    <strong>{nameOf(t.addedBy)}</strong>
                    <span>{monthDay.format(new Date(t.addedAt))} 추가</span>
                  </p>
                  <Button size="small" variant="neutral-solid" onClick={() => onOpenTemplate?.(t)} aria-label={`${t.name} 양식 열기`}>
                    양식 열기
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </FoldSection>
      )}

      <section className={styles.section} aria-labelledby={filesTitleId}>
        <h2 id={filesTitleId} className={styles.filesTitle}>
          파일 <span className={styles.count}>{files.length}</span>
        </h2>
        <div className={styles.panel}>
          <div className={styles.tools}>
            <Filter label="유형" value={type} options={typeOptions} onChange={setType} isDefault={type === TYPE_ALL} />
            <Filter label="등록자" value={author} options={authorOptions} onChange={setAuthor} isDefault={author === AUTHOR_ALL} />
            <Filter label="정렬" value={sort} options={[...SORTS]} onChange={setSort} isDefault />
            <SearchField className={styles.search} placeholder="파일 이름으로 검색" aria-label="파일 이름으로 검색"
              value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>

          {shown.length > 0 ? (
            <ul className={styles.files}>
              {shown.map((f) => {
                const ext = extOf(f.name);
                const body = (
                  <>
                    <span className={styles.preview} aria-hidden>
                      <Icon name="file" size={32} />
                      {ext ? ext.toUpperCase() : 'FILE'}
                    </span>
                    <span className={styles.fileInfo}>
                      <strong className={styles.fileName}>{f.name}</strong>
                      <span className={styles.fileMeta}>{ext || '파일'} · {fileSize(f.size)}</span>
                      <span className={styles.fileBy}>
                        {avatarOf(f.uploadedBy)}
                        <span className={styles.fileByText}>
                          {nameOf(f.uploadedBy)} {ago(f.updatedAt, now)} 마지막으로 수정됨
                        </span>
                      </span>
                    </span>
                  </>
                );
                return (
                  <li key={f.id}>
                    {f.url ? (
                      <a className={styles.file} href={f.url} download={f.name} onClick={() => onOpenFile?.(f)}>{body}</a>
                    ) : (
                      <button type="button" className={styles.file} onClick={() => onOpenFile?.(f)}>{body}</button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className={styles.empty}>
              <h3>{files.length ? '검색 결과가 없어요' : '아직 올라온 파일이 없어요'}</h3>
              <p>{files.length ? '필터나 검색어를 변경해 보세요.' : '문서를 자료실에 저장하면 여기에 모여요.'}</p>
              {files.length > 0 && (
                <Button size="small" variant="neutral-weak" onClick={resetFilters}>필터 초기화</Button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default TeamLibrary;
