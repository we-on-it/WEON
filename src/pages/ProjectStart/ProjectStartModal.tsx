import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/Button/Button';
import { Popup } from '../../components/Popup/Popup';
import { TextAreaField } from '../../components/TextAreaField/TextAreaField';
import { TextInputField } from '../../components/TextInputField/TextInputField';
import {
  generateMilestones as defaultGenerateMilestones,
  type GenerateMilestones,
  type GeneratedMilestone,
} from './generateMilestones';
import { MilestoneLoading } from './MilestoneLoading';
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

/** 입력 화면에서 받는 값 (앞뒤 공백 제거) */
export type ProjectStartInfo = {
  /** 최종 결과물 (예: "발표+프로토타입") */
  deliverable: string;
  /** 프로젝트 성격 · 개요 (300자 이하) */
  overview: string;
};

export type ProjectStartModalProps = {
  open: boolean;
  team: ProjectStartTeam;
  /**
   * [나중에 하기] · X · Esc. 팀은 그대로 두고 마일스톤만 안 정한 채 닫혀요 (나중에 팀방에서 다시 열 수 있어요).
   * AI 생성 중에 닫으면 진행 중인 요청도 중단해요
   */
  onClose: () => void;
  /** 처음 값 (스토리 · 다시 열기용). 열 때마다 이 값으로 시작해요 */
  initialValues?: Partial<ProjectStartInfo>;
  /** AI 마일스톤 생성 (기본 mock). 스토리는 로딩에 멈춰 두려고 바꿔 끼워요 */
  generateMilestones?: GenerateMilestones;
  /** 처음 화면 (리뷰용, 기본 input). loading이면 열자마자 initialValues로 생성을 시작해요 */
  initialView?: MilestoneView;
};

/** 01 마일스톤 설정 단계 안의 화면: 입력 · AI 생성 중 · 결과 확인 */
export type MilestoneView = 'input' | 'loading' | 'result';

const OVERVIEW_PLACEHOLDER =
  '어떤 수업의 어떤 과제인지, 무엇을 만드는지, 중간 발표가 있는지 적어 주세요.\n' +
  '예) UXUI 디자인 수업 기말 과제예요. 앱 리디자인을 피그마 프로토타입까지 만들고 12/4에 발표해요.';

/**
 * "시작하기" 팝업 01 마일스톤 설정.
 * 입력 화면에서 최종 결과물 · 개요를 받고 [다음]을 누르면 AI 생성 중(로딩) 화면으로 넘어가요.
 * 로딩 중 [취소]는 요청을 멈추고 입력 화면으로(입력값 유지). 결과 확인 화면은 다음 작업이에요.
 */
export function ProjectStartModal({ open, ...rest }: ProjectStartModalProps) {
  // 닫혔다 다시 열면 처음 값부터 (안쪽을 새로 마운트)
  return open ? <ProjectStartForm {...rest} /> : null;
}

function ProjectStartForm({
  team,
  onClose,
  initialValues,
  generateMilestones = defaultGenerateMilestones,
  initialView = 'input',
}: Omit<ProjectStartModalProps, 'open'>) {
  const [deliverable, setDeliverable] = useState(initialValues?.deliverable ?? '');
  const [overview, setOverview] = useState(initialValues?.overview ?? '');
  const [view, setView] = useState<MilestoneView>(() =>
    initialView === 'loading' && initialValues?.deliverable?.trim() && initialValues?.overview?.trim()
      ? 'loading'
      : 'input',
  );
  // TODO: 결과 확인 화면에서 보여주기
  const [, setMilestones] = useState<GeneratedMilestone[]>([]);

  const overviewLength = Array.from(overview).length;
  const overLimit = overviewLength > OVERVIEW_MAX_LENGTH;
  const info: ProjectStartInfo | null =
    deliverable.trim() && overview.trim() && !overLimit
      ? { deliverable: deliverable.trim(), overview: overview.trim() }
      : null;

  /* ── AI 생성: 취소 · 팝업 닫기(언마운트)면 진행 중 요청을 중단해요 ── */
  const abortRef = useRef<AbortController | null>(null);
  const stopGenerating = () => {
    abortRef.current?.abort();
    abortRef.current = null;
  };
  const startGenerating = (input: ProjectStartInfo) => {
    stopGenerating();
    const controller = new AbortController();
    abortRef.current = controller;
    setView('loading');
    generateMilestones({ ...input, startDate: team.startDate, endDate: team.endDate }, { signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        setMilestones(result);
        setView('result');
      })
      .catch(() => {
        // 중단(AbortError)은 이미 화면을 바꿨으니 무시. 실패 처리는 결과 화면과 함께 (TODO)
        if (!controller.signal.aborted) setView('input');
      })
      .finally(() => {
        if (abortRef.current === controller) abortRef.current = null;
      });
  };

  // 리뷰용: loading으로 열면 처음 값으로 바로 생성 시작 (언마운트되면 중단)
  useEffect(() => {
    if (initialView === 'loading' && info) startGenerating(info);
    return stopGenerating;
    // 처음 한 번만 (열 때의 값으로)
  }, []);

  const cancelGenerating = () => {
    stopGenerating();
    setView('input');
  };

  if (view !== 'input') {
    const summary = [
      { label: '프로젝트 시작일', value: formatSummaryDate(team.startDate) },
      { label: '최종 마감일', value: formatSummaryDate(team.endDate) },
      { label: '최종 결과물', value: deliverable.trim() },
    ];
    return (
      <Popup
        open
        onClose={onClose}
        title="시작하기"
        closeOnDimClick={false}
        actions={
          <>
            <Button variant="neutral-weak" onClick={cancelGenerating}>
              취소
            </Button>
            {/* TODO: 결과 확인 화면에서 [다음] 켜기 */}
            <Button variant="neutral-solid" disabled>
              다음
            </Button>
          </>
        }
      >
        <div className={styles.body}>
          <StepChips current={1} />
          <div className={styles.intro}>
            <h3 className={styles.heading}>프로젝트 단계를 나눠 주세요</h3>
            <p className={styles.subheading}>추천 틀에서 시작해 우리 팀 상황에 맞게 단계와 기간을 조정해 보세요.</p>
          </div>
          <ProjectSummaryBar items={summary} />
          {/* TODO: view === 'result'면 AI가 나눈 단계(결과 확인 화면) */}
          {view === 'loading' && <MilestoneLoading startDate={team.startDate} />}
        </div>
      </Popup>
    );
  }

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
          <Button variant="neutral-solid" disabled={!info} onClick={() => info && startGenerating(info)}>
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
