import { Button } from '../../components/Button/Button';
import { Icon } from '../../components/Icon/Icon';
import type { ProjectSetupStatus } from './useProjectSetupDraft';
import styles from './ProjectSetupBanner.module.css';

/** 배너를 보여주는 상태 (done이면 배너를 안 보여주면 돼요) */
export type ProjectSetupBannerStatus = Exclude<ProjectSetupStatus, 'done'>;

const COPY: Record<ProjectSetupBannerStatus, { title: string; description: string; action: string }> = {
  'not-started': {
    title: '프로젝트를 시작해 주세요',
    description: '마일스톤과 그라운드 룰을 정하고 태스크를 추가해 보세요.',
    action: '시작하기',
  },
  'draft-milestone': {
    title: '작성 중인 마일스톤이 있어요',
    description: '마일스톤을 정하고 태스크를 추가해 보세요.',
    action: '이어서 쓰기',
  },
  'draft-ground-rule': {
    title: '작성 중인 그라운드 룰이 있어요',
    description: '그라운드 룰을 정하면 프로젝트 준비가 끝나요.',
    action: '이어서 쓰기',
  },
};

export type ProjectSetupBannerProps = {
  /** useProjectSetupDraft의 status를 그대로 넘겨요 (done이면 배너를 그리지 마세요) */
  status: ProjectSetupBannerStatus;
  /** [시작하기] · [이어서 쓰기]: 시작하기 팝업을 (저장된 지점부터) 열어요 */
  onAction: () => void;
  className?: string;
};

/**
 * 팀 홈 위쪽 "프로젝트 준비" 배너. 시작하기(마일스톤 · 그라운드 룰)를 아직 안 했거나 중간에 닫았을 때 보여줘요.
 * 팀 홈 화면에서 import해서 써요:
 *   const setup = useProjectSetupDraft(team.id);
 *   {setup.status !== 'done' && <ProjectSetupBanner status={setup.status} onAction={openProjectStart} />}
 */
export function ProjectSetupBanner({ status, onAction, className }: ProjectSetupBannerProps) {
  const copy = COPY[status];
  return (
    <section className={[styles.banner, className].filter(Boolean).join(' ')} aria-label="프로젝트 준비">
      <div className={styles.lead}>
        <Icon name="flag" size={24} className={styles.icon} />
        <div className={styles.texts}>
          <h2 className={styles.title}>{copy.title}</h2>
          <p className={styles.description}>{copy.description}</p>
        </div>
      </div>
      <Button variant="brand-solid" size="medium" onClick={onAction}>
        {copy.action}
      </Button>
    </section>
  );
}

export default ProjectSetupBanner;
