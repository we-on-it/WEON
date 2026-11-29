import { Fragment } from 'react';
import { Button } from '../../components/Button/Button';
import { DropdownMenu, MenuItem } from '../../components/Dropdown/Dropdown';
import { Icon } from '../../components/Icon/Icon';
import { formatDot, type SettingsProject } from './settingsData';
import styles from './Settings.module.css';

export type ProjectsTabProps = {
  projects: SettingsProject[];
  onOpenProject?: (id: string) => void;
  /** ⋯ > 프로젝트 나가기 */
  onLeaveProject?: (id: string) => void;
  /** ⋯ > 설정: 그 프로젝트의 프로젝트 설정 팝업 열기 */
  onOpenProjectSettings?: (id: string) => void;
  /** 빈 화면의 [프로젝트 생성] */
  onCreateProject?: () => void;
};

function meta(p: SettingsProject) {
  const period = p.startAt && p.endAt ? ` · ${formatDot(p.startAt)} – ${formatDot(p.endAt)}` : '';
  return `팀원 ${p.memberCount}명${period}`;
}

function ProjectRow({ project, onOpen, onLeave, onSettings }: { project: SettingsProject; onOpen?: () => void; onLeave?: () => void; onSettings?: () => void }) {
  return (
    <li className={styles.row}>
      <div className={styles.rowText}>
        <span className={[styles.rowTitle, project.ended && styles.rowTitleEnded].filter(Boolean).join(' ')}>{project.name}</span>
        <span className={styles.rowDesc}>{meta(project)}</span>
      </div>
      <Button variant="neutral-weak" size="small" onClick={onOpen}>
        프로젝트로 이동하기
      </Button>
      {!project.ended && (
        <DropdownMenu
          width={280}
          align="end"
          trigger={
            <button type="button" className={styles.more} aria-label={`${project.name} 더보기`}>
              <Icon name="more" size={24} />
            </button>
          }
        >
          <MenuItem label="설정" onSelect={onSettings} />
          <MenuItem label="나가기" className={styles.menuCritical} onSelect={onLeave} />
        </DropdownMenu>
      )}
    </li>
  );
}

/** Figma `설정 - 참여 프로젝트` (node 895:18665) · 빈 화면 (node 895:19186) */
export function ProjectsTab({ projects, onOpenProject, onLeaveProject, onCreateProject, onOpenProjectSettings }: ProjectsTabProps) {
  const active = projects.filter((p) => !p.ended);
  const ended = projects.filter((p) => p.ended);

  if (active.length === 0 && ended.length === 0) {
    return (
      <section className={[styles.card, styles.emptyCard].join(' ')} aria-label="참여 프로젝트">
        <div className={styles.empty}>
          <Icon name="folder" fill size={36} />
          <h2>아직 참여 중인 프로젝트가 없어요</h2>
          <p>프로젝트를 만들거나 팀원의 초대 링크로 참여해 보세요.</p>
          <Button variant="neutral-weak" size="medium" icon="plus" onClick={onCreateProject}>
            프로젝트 생성
          </Button>
        </div>
      </section>
    );
  }

  const list = (items: SettingsProject[]) => (
    <ul className={styles.list}>
      {items.map((p, i) => (
        <Fragment key={p.id}>
          {i > 0 && <li className={styles.divider} aria-hidden />}
          <ProjectRow project={p} onOpen={() => onOpenProject?.(p.id)} onLeave={() => onLeaveProject?.(p.id)} onSettings={() => onOpenProjectSettings?.(p.id)} />
        </Fragment>
      ))}
    </ul>
  );

  return (
    <section className={[styles.card, styles.cardList].join(' ')} aria-label="참여 프로젝트">
      <h2 className={styles.sectionTitle}>참여 중인 프로젝트</h2>
      {active.length > 0 ? list(active) : <p className={styles.rowDesc}>참여 중인 프로젝트가 없어요.</p>}
      {ended.length > 0 && (
        <>
          <h2 className={[styles.sectionTitle, styles.sectionGap].join(' ')}>종료된 프로젝트</h2>
          {list(ended)}
        </>
      )}
    </section>
  );
}
