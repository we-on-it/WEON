import { useState } from 'react';
import { Button } from '../../components/Button/Button';
import { Popup } from '../../components/Popup/Popup';
import { TextAreaField } from '../../components/TextAreaField/TextAreaField';
import { TextInputField } from '../../components/TextInputField/TextInputField';
import { ProjectSummaryBar, formatSummaryDate } from './ProjectSummaryBar';
import { StepChips } from './StepChips';
import styles from './ProjectStartModal.module.css';

/** 개요 최대 글자 수 */
export const OVERVIEW_MAX_LENGTH = 300;

/** 이 팝업이 쓰는 팀 정보 (팀 만들기에서 받은 team을 그대로 넘겨도 돼요) */
export type ProjectStartTeam = {
  name: string;
  startDate: Date;
  endDate: Date;
};

/** [다음]을 누르면 넘기는 값 (앞뒤 공백 제거) */
export type ProjectStartInfo = {
  /** 최종 결과물 (예: "발표+프로토타입") */
  deliverable: string;
  /** 프로젝트 성격 · 개요 (300자 이하) */
  overview: string;
};

export type ProjectStartModalProps = {
  open: boolean;
  team: ProjectStartTeam;
  /** [나중에 하기] · X · Esc. 팀은 그대로 두고 마일스톤만 안 정한 채 닫혀요 (나중에 팀방에서 다시 열 수 있어요) */
  onClose: () => void;
  /** [다음]. 필수 두 칸이 다 채워지고 개요가 300자 이하일 때만 눌려요 */
  onNext: (info: ProjectStartInfo) => void;
  /** 처음 값 (스토리 · 다시 열기용). 열 때마다 이 값으로 시작해요 */
  initialValues?: Partial<ProjectStartInfo>;
};

const OVERVIEW_PLACEHOLDER =
  '어떤 수업의 어떤 과제인지, 무엇을 만드는지, 중간 발표가 있는지 적어 주세요.\n' +
  '예) UXUI 디자인 수업 기말 과제예요. 앱 리디자인을 피그마 프로토타입까지 만들고 12/4에 발표해요.';

/**
 * "시작하기" 팝업 1단계 (마일스톤 설정 - 프로젝트 정보 입력).
 * 최종 결과물과 프로젝트 개요를 받아 onNext로 넘겨요. 이후(AI 마일스톤 생성 · 결과 확인)는 부모가 이어가요.
 */
export function ProjectStartModal({ open, ...rest }: ProjectStartModalProps) {
  // 닫혔다 다시 열면 처음 값부터 (안쪽을 새로 마운트)
  return open ? <ProjectStartForm {...rest} /> : null;
}

function ProjectStartForm({ team, onClose, onNext, initialValues }: Omit<ProjectStartModalProps, 'open'>) {
  const [deliverable, setDeliverable] = useState(initialValues?.deliverable ?? '');
  const [overview, setOverview] = useState(initialValues?.overview ?? '');

  const overviewLength = Array.from(overview).length;
  const overLimit = overviewLength > OVERVIEW_MAX_LENGTH;
  const info: ProjectStartInfo | null =
    deliverable.trim() && overview.trim() && !overLimit
      ? { deliverable: deliverable.trim(), overview: overview.trim() }
      : null;

  return (
    <Popup
      open
      onClose={onClose}
      title="시작하기"
      closeOnDimClick={false}
      actions={
        <>
          <Button variant="neutral-weak" onClick={onClose}>
            나중에 하기
          </Button>
          <Button variant="neutral-solid" disabled={!info} onClick={() => info && onNext(info)}>
            다음
          </Button>
        </>
      }
    >
      <div className={styles.body}>
        <StepChips current={1} />

        <div className={styles.intro}>
          <h3 className={styles.heading}>최종 결과물과 프로젝트 설명을 작성해 주세요</h3>
          <p className={styles.subheading}>작성해주신 내용을 기반으로 단계를 나눠 드려요.</p>
        </div>

        <ProjectSummaryBar
          items={[
            { label: '프로젝트 시작일', value: formatSummaryDate(team.startDate) },
            { label: '최종 마감일', value: formatSummaryDate(team.endDate) },
          ]}
        />

        <TextInputField
          label="최종 결과물"
          indicator="required"
          placeholder="발표+프로토타입"
          value={deliverable}
          onChange={(e) => setDeliverable(e.target.value)}
        />

        <TextAreaField
          label="프로젝트의 성격이나 개요를 알려주세요"
          indicator="required"
          placeholder={OVERVIEW_PLACEHOLDER}
          value={overview}
          onChange={(e) => setOverview(e.target.value)}
          // 넘어도 입력은 막지 않고 표시만 해요 ([다음]은 비활성)
          status={overLimit ? 'over-limit' : 'default'}
          error={`${OVERVIEW_MAX_LENGTH}자까지 쓸 수 있어요`}
          counter={`${overviewLength} / ${OVERVIEW_MAX_LENGTH}자`}
        />
      </div>
    </Popup>
  );
}

export default ProjectStartModal;
