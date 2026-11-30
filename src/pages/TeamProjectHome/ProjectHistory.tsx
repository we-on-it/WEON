import { useState } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { Button } from '../../components/Button/Button';
import { DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../../components/Dropdown/Dropdown';
import { FilterButton } from '../../components/FilterButton/FilterButton';
import { Icon, type IconProps } from '../../components/Icon/Icon';
import { SearchField } from '../../components/SearchField/SearchField';
import { UNKNOWN_AUTHOR, type ProjectActivity } from './projectData';
import styles from './ProjectHistory.module.css';

const actions = {
  '태스크 삭제': '태스크를 삭제했어요.',
  '태스크 추가': '태스크를 추가했어요.',
  '태스크 수정': '태스크를 수정했어요.',
  '상태 변경': '태스크 상태를 변경했어요.',
  '진행 보고': '진행 상황을 보고했어요.',
  '결과물 제출': '결과물을 제출했어요.',
  '역할 변경 수락': '역할 변경을 수락했어요',
  '문서 등록': '문서를 등록했어요',
  '일정 추가': '일정을 추가했어요.',
  '마일스톤 추가': '마일스톤을 추가했어요.',
};
/** 누가 했는지 모를 때: 이름 없이 '…됐어요' */
const passive = {
  '태스크 삭제': '태스크가 삭제됐어요.',
  '태스크 추가': '태스크가 추가됐어요.',
  '태스크 수정': '태스크가 수정됐어요.',
  '상태 변경': '태스크 상태가 바뀌었어요.',
  '진행 보고': '진행 상황이 보고됐어요.',
  '결과물 제출': '결과물이 제출됐어요.',
  '역할 변경 수락': '역할 변경이 수락됐어요',
  '문서 등록': '문서가 등록됐어요',
  '일정 추가': '일정이 추가됐어요.',
  '마일스톤 추가': '마일스톤이 추가됐어요.',
} satisfies Record<keyof typeof actions, string>;
const activityIcons = {
  '태스크 삭제': 'trash',
  '상태 변경': 'refresh', '태스크 수정': 'refresh', '태스크 추가': 'plus', '진행 보고': 'send', '결과물 제출': 'check-circle',
  '일정 추가': 'plus', '마일스톤 추가': 'plus', '역할 변경 수락': 'check', '문서 등록': 'document',
} as const satisfies Record<ProjectActivity['kind'], IconProps['name']>;
const pageSize = 5;
const dayFormat = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long', timeZone: 'Asia/Seoul' });
const dayKey = (time: number) => new Date(time + 9 * 3600000).toISOString().slice(0, 10);

function Filter({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  return <DropdownMenu width={180} trigger={<FilterButton>{value}</FilterButton>}>
    <MenuRadioGroup value={value} onValueChange={onChange}>{options.map(option =>
      <MenuRadioItem key={option} value={option} label={option} />)}</MenuRadioGroup>
  </DropdownMenu>;
}

function timeLabel(time: number, now: number) {
  const minutes = Math.floor((now - time) / 60000);
  if (minutes < 1) return '방금';
  if (minutes < 60) return minutes + '분 전';
  if (minutes < 1440) return Math.floor(minutes / 60) + '시간 전';
  return Math.floor(minutes / 1440) + '일 전';
}

export function ProjectHistory({ projectName, activities, now }: { projectName: string; activities: ProjectActivity[]; now: number }) {
  const [kind, setKind] = useState('모든 유형');
  const [author, setAuthor] = useState('등록자 전체');
  const [sort, setSort] = useState('최신 순');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const term = query.trim().toLocaleLowerCase();
  const filtered = activities.filter(a => (kind === '모든 유형' || kind === a.kind)
    && (author === '등록자 전체' || author === a.author)
    && [a.title, a.detail, a.author, a.kind, actions[a.kind]].join(' ').toLocaleLowerCase().includes(term))
    .sort((a,b) => sort === '최신 순' ? b.time - a.time : a.time - b.time);
  const groups = new Map<string, ProjectActivity[]>();
  for (const activity of filtered.slice(0, limit)) {
    const day = dayKey(activity.time);
    const group = groups.get(day);
    if (group) group.push(activity);
    else groups.set(day, [activity]);
  }
  const today = dayKey(now);
  const yesterday = dayKey(now - 86400000);
  return <section className={styles.history} aria-label={`${projectName} 프로젝트 히스토리`}>
    <div className={styles.panel}>
      <div className={styles.tools}>
        <Filter value={kind} options={['모든 유형', ...Object.keys(actions)]} onChange={v => {setKind(v); setLimit(pageSize);}} />
        <Filter value={author} options={['등록자 전체', ...[...new Set(activities.map(a => a.author))].sort((x, y) => Number(x === UNKNOWN_AUTHOR) - Number(y === UNKNOWN_AUTHOR))]} onChange={v => {setAuthor(v); setLimit(pageSize);}} />
        <Filter value={sort} options={['최신 순', '오래된 순']} onChange={v => {setSort(v); setLimit(pageSize);}} />
        <SearchField className={styles.search} placeholder="활동 검색" aria-label="활동 검색 (이름 · 내용 · 등록자)" value={query}
          onChange={e => {setQuery(e.target.value); setLimit(pageSize);}} />
      </div>
      {Array.from(groups, ([day, items]) => <section key={day} className={styles.group}>
        <h3>{day === today ? '오늘' : day === yesterday ? '어제' : dayFormat.format(items[0].time)}
          {(day === today || day === yesterday) && <small>{dayFormat.format(items[0].time)}</small>}</h3>
        <ol>{items.map(a => <li key={a.id}>
          <span className={styles.icon} data-kind={a.kind}>{a.kind === '문서 등록' ? <Icon name="document" size={20} /> : <Icon name={activityIcons[a.kind]} size={20} />}</span>
          <div className={styles.content}><div className={styles.summary}>{a.author === UNKNOWN_AUTHOR ? <span>{passive[a.kind]}</span> : <span className={styles.byline}>
            <Avatar size="small" initial={a.author.charAt(0)} src={a.authorAvatarUrl ?? undefined} />{`${a.author}님이 ${actions[a.kind]}`}</span>}
            <time dateTime={new Date(a.time).toISOString()}>{timeLabel(a.time, now)}</time></div>
            <strong>{a.title}</strong>{a.detail && <p>{a.detail}</p>}
          </div>
        </li>)}</ol>
      </section>)}
      {!filtered.length && <div className={styles.empty}>
        <h3>{activities.length ? '검색 결과가 없어요' : '아직 기록된 활동이 없어요'}</h3>
        <p>{activities.length ? '필터나 검색어를 변경해 보세요.' : '팀원이 태스크를 추가하거나 진행 상황을 변경하면 여기에 기록돼요.'}</p>
      </div>}
      {filtered.length > limit && <Button size="large" variant="neutral-weak" icon="chevron-down" iconPosition="end"
        onClick={() => setLimit(n => n + pageSize)}>이전 활동 더보기</Button>}
    </div>
  </section>;
}
