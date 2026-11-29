import { useState, type ReactNode } from 'react';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { DropdownMenu, MenuItem, MenuRadioGroup, MenuRadioItem } from '../../components/Dropdown/Dropdown';
import { FilterButton } from '../../components/FilterButton/FilterButton';
import { Icon } from '../../components/Icon/Icon';
import { Popup } from '../../components/Popup/Popup';
import { SearchField } from '../../components/SearchField/SearchField';
import { ToastBar } from '../../components/ToastBar/ToastBar';
import { recommendations } from './libraryData';
import type { Project } from './projectData';
import styles from './ProjectLibrary.module.css';

const addedDate = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' });

function Shelf({ title, children }: { title: string; children: ReactNode }) {
  return <details open className={styles.shelf}><summary><Icon name="chevron-down" size={24} />{title}</summary>{children}</details>;
}

function Filter({ value, options, change }: { value: string; options: string[]; change: (value: string) => void }) {
  return <DropdownMenu trigger={<FilterButton applied={value !== options[0]}>{value}</FilterButton>}>
    <MenuRadioGroup value={value} onValueChange={change}>
      {options.map(option => <MenuRadioItem key={option} value={option} label={option} />)}
    </MenuRadioGroup>
  </DropdownMenu>;
}

/**
 * onUse: 추천 양식 [사용하기] · onEdit: 팀 양식 ⋯ > 수정하기. 둘 다 그 양식으로 문서 편집기를 열어요.
 * removed · onRemove · onRestore: 팀 양식 ⋯ > 삭제하기. 바로 빠지고 토스트 [되돌리기]로 살려요 (탭을 옮겨도 유지되게 바깥이 들고 있어요)
 */
export function ProjectLibrary({ project, onUse, onEdit, removed = [], onRemove, onRestore }: {
  project: Project;
  onUse: (name: string) => void;
  onEdit?: (name: string) => void;
  removed?: string[];
  onRemove?: (name: string) => void;
  onRestore?: (name: string) => void;
}) {
  const [type, setType] = useState('모든 유형');
  const [author, setAuthor] = useState('등록자 전체');
  const [sort, setSort] = useState('최신 순');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(6);
  const [opened, setOpened] = useState<{ name: string; downloads: { name: string; url: string }[] } | null>(null);
  const [toast, setToast] = useState<{ name: string; key: number } | null>(null);
  const files = project.files ?? [];
  const results = files.filter(file => (type === '모든 유형' || file.type.toUpperCase() === type)
    && (author === '등록자 전체' || file.author === author)
    && file.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => sort === '최신 순' ? a.days - b.days : b.days - a.days);
  const teamTemplates = [
    ...project.templates.filter(file => !removed.includes(file.name)).map(file => ({ name: file.name, source: '팀 프로젝트 양식', by: file.addedBy ?? project.name, date: file.addedOn,
      downloads: [{ name: file.filename, url: file.url }] })),
  ];
  return <section className={styles.library} aria-label="자료실">
    <Shelf title="추천 양식"><div className={styles.recommended}>{recommendations.map(item =>
      <article className={styles.card} key={item.name}>
        <div><h3>{item.name}</h3><p>{item.description}</p></div>
        <footer><span className={styles.formats}><Badge type="brand-weak" shape="pill" size="medium">Docx</Badge>
          <Badge type="critical-weak" shape="pill" size="medium">PDF</Badge></span>
          <Button size="small" onClick={() => onUse(item.name)}>사용하기</Button></footer>
      </article>)}</div></Shelf>
    <Shelf title="사용 중인 팀 양식"><div className={styles.active}>{teamTemplates.map(item =>
      <article key={item.name} className={styles.card}>
        <header><span className={styles.doc}><Icon name="document" size={24} /></span><div className={styles.titleBlock}>
          <div className={styles.titleRow}><h3>{item.name}</h3>
            <DropdownMenu align="end" width={180} trigger={<button type="button" className={styles.more} aria-label={`${item.name} 더보기`}>
              <Icon name="more" size={16} /></button>}>
              <MenuItem label="수정하기" onSelect={() => onEdit?.(item.name)} />
              <MenuItem label="삭제하기" className={styles.critical} onSelect={() => {
                onRemove?.(item.name);
                setToast({ name: item.name, key: Date.now() });
              }} />
            </DropdownMenu></div>
          <p>{item.source}</p></div></header>
        <footer><div className={styles.attribution}><span>{item.by}</span>
          {item.date && <time dateTime={item.date}>{addedDate.format(new Date(item.date))} 추가</time>}</div>
          <Button size="small" onClick={() => setOpened(item)}>양식 열기</Button></footer>
      </article>)}</div>{!teamTemplates.length && <p>사용 중인 팀 양식이 없습니다.</p>}</Shelf>
    <section><h2>파일 <span>{files.length}</span></h2><div className={styles.panel}>
      <div className={styles.tools}><Filter value={type} options={['모든 유형', 'DOCX', 'PDF']} change={v => { setType(v); setLimit(6); }} />
        <Filter value={author} options={['등록자 전체', ...new Set(files.map(f => f.author))]} change={v => { setAuthor(v); setLimit(6); }} />
        <Filter value={sort} options={['최신 순', '오래된 순']} change={v => { setSort(v); setLimit(6); }} />
        <SearchField className={styles.search} placeholder="파일 이름으로 검색" value={query} onChange={e => { setQuery(e.target.value); setLimit(6); }} /></div>
      <div className={styles.files}>{results.slice(0, limit).map(file =>
        <a key={file.name} href={file.url} download={file.name} className={styles.file}>
          <div className={styles.thumb}><Icon name="document" size={28} />{file.type.toUpperCase()}</div>
          <div className={styles.info}><strong>{file.name}</strong><span>{file.type} · {file.size}</span>
            <span>{file.author} {file.days}일 전 마지막으로 수정됨</span></div>
        </a>)}</div>
      {!results.length && <p className={styles.empty}>{files.length ? '조건에 맞는 파일이 없습니다.' : '등록된 파일이 없습니다.'}</p>}
      {results.length > limit && <Button variant="neutral-weak" onClick={() => setLimit(n => n + 6)}>파일 더보기</Button>}
    </div></section>
    <ToastBar key={toast?.key} open={toast !== null} message={toast ? `‘${toast.name}’ 양식을 삭제했어요` : ''} undo
      onUndo={() => { if (toast) onRestore?.(toast.name); }} onClose={() => setToast(null)} />
    {opened && <Popup open size="small" title={opened.name} onClose={() => setOpened(null)}>
      <div className={styles.downloads}>{opened.downloads.map(file =>
        <a key={file.name} href={file.url} download={file.name}>{file.name}<Icon name="download" size={18} /></a>)}</div>
    </Popup>}
  </section>;
}
