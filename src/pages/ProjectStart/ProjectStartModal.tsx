import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/Button/Button';
import { Popup } from '../../components/Popup/Popup';
import { TextAreaField } from '../../components/TextAreaField/TextAreaField';
import { TextInputField } from '../../components/TextInputField/TextInputField';
import { ToastBar } from '../../components/ToastBar/ToastBar';
import {
  generateMilestones as defaultGenerateMilestones,
  type GenerateMilestones,
  type GeneratedMilestone,
} from './generateMilestones';
import { MilestoneLoading } from './MilestoneLoading';
import { MilestoneErrorBox, MilestoneTimeline } from './MilestoneTimeline';
import { ProjectSummaryBar, formatSummaryDate } from './ProjectSummaryBar';
import { StepChips } from './StepChips';
import { useProjectSetupDraft, type ProjectSetupDraft } from './useProjectSetupDraft';
import styles from './ProjectStartModal.module.css';

/** 개요 최대 글자 수 */
export const OVERVIEW_MAX_LENGTH = 300;

/** 이 팝업이 쓰는 팀 정보 (팀 만들기에서 받은 team을 그대로 넘겨도 돼요) */
export type ProjectStartTeam = {
  /** 팀 id. 있으면 중간에 닫을 때 이 팀 기준으로 임시 저장하고, 다시 열면 저장된 지점부터 이어서 써요 */
  id?: string;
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
   * [나중에 하기] · X · Esc · dim 클릭. 팀은 그대로 두고 닫혀요 (나중에 팀 홈 배너에서 다시 열 수 있어요).
   * team.id가 있으면 그때까지 쓴 내용을 임시 저장하고 "작성한 내용을 임시 저장했어요" 토스트를 띄워요.
   * AI 생성 중에 닫으면 생성은 멈추고 입력값만 저장해요
   */
  onClose: () => void;
  /**
   * 이어서 쓸 임시 저장 내용 (스토리 · 리뷰용). 생략하면 team.id로 저장된 걸 읽어요 (useProjectSetupDraft).
   * 단계 목록이 있으면 AI를 다시 부르지 않고 결과 화면으로, 입력값만 있으면 입력 화면에 채워서 열어요
   */
  draft?: ProjectSetupDraft | null;
  /** 처음 값 (스토리 · 다시 열기용). 열 때마다 이 값으로 시작해요 */
  initialValues?: Partial<ProjectStartInfo>;
  /** AI 마일스톤 생성 (기본 mock). 스토리는 로딩에 멈춰 두려고 바꿔 끼워요 */
  generateMilestones?: GenerateMilestones;
  /**
   * 처음 화면 (리뷰용, 기본 input). loading이면 열자마자 initialValues로 생성을 시작해요
   * (생성 함수가 바로 끝나면 결과 · 실패 화면으로 이어져요)
   */
  initialView?: 'input' | 'loading';
  /** 오늘 (날짜 줄의 오늘 표시). 스토리 고정용, 기본 진짜 오늘 */
  today?: Date;
  /**
   * 결과 화면 [다음]. 02 그라운드 룰 설정으로 넘어가며 (사용자가 고친) 단계 목록을 넘겨요.
   * TODO: 02 그라운드 룰 설정 화면이 생기면 이 팝업 안에서 이어가기
   */
  onNext?: (milestones: GeneratedMilestone[]) => void;
};

/** 01 마일스톤 설정 단계 안의 화면: 입력 · AI 생성 중 · 결과 확인 · 생성 실패 */
export type MilestoneView = 'input' | 'loading' | 'result' | 'error';

const OVERVIEW_PLACEHOLDER =
  '어떤 수업의 어떤 과제인지, 무엇을 만드는지, 중간 발표가 있는지 적어 주세요.\n' +
  '예) UXUI 디자인 수업 기말 과제예요. 앱 리디자인을 피그마 프로토타입까지 만들고 12/4에 발표해요.';

/**
 * "시작하기" 팝업 01 마일스톤 설정.
 * 입력 화면에서 최종 결과물 · 개요를 받고 [다음]을 누르면 AI 생성 중(로딩) 화면으로 넘어가요.
 * 로딩 · 결과 · 실패 화면의 [취소]는 (요청을 멈추고) 입력 화면으로 돌아가요 (입력값 유지).
 * 결과 화면에서 단계를 끌어 옮기거나 이름을 바꾸고 [다음]으로 넘겨요.
 */
export function ProjectStartModal({ open, draft: draftProp, onClose, ...rest }: ProjectStartModalProps) {
  const setup = useProjectSetupDraft(rest.team.id);
  // 임시 저장 토스트는 팝업이 닫힌 뒤에도 보여야 해서 팝업 바깥에 둬요. key가 바뀌면 3초를 새로 세요
  const [savedToast, setSavedToast] = useState<number | null>(null);

  const dismiss = (snapshot: ProjectSetupDraft) => {
    if (rest.team.id && setup.save(snapshot)) setSavedToast(Date.now());
    onClose();
  };

  return (
    <>
      {/* 닫혔다 다시 열면 (저장된 지점 또는 처음 값부터) 안쪽을 새로 마운트 */}
      {open && (
        <ProjectStartForm
          {...rest}
          draft={draftProp !== undefined ? draftProp : setup.draft}
          onDismiss={dismiss}
          // TODO: 02 그라운드 룰 설정까지 끝나는 자리에서 setup.complete()로 임시 저장을 지우고 완료 표시
        />
      )}
      <ToastBar
        key={savedToast ?? undefined}
        open={savedToast !== null}
        message="작성한 내용을 임시 저장했어요"
        onClose={() => setSavedToast(null)}
      />
    </>
  );
}

function ProjectStartForm({
  team,
  onDismiss,
  draft,
  initialValues,
  generateMilestones = defaultGenerateMilestones,
  initialView = 'input',
  today: todayProp,
  onNext,
}: Omit<ProjectStartModalProps, 'open' | 'onClose'> & {
  /** 닫기 (X · Esc · dim · [나중에 하기]): 지금까지 쓴 내용을 넘겨요 */
  onDismiss: (snapshot: ProjectSetupDraft) => void;
}) {
  const [today] = useState(() => todayProp ?? new Date());
  // 이어서 쓰기: 저장된 값이 있으면 그걸로 시작 (없으면 initialValues)
  const [deliverable, setDeliverable] = useState(draft?.deliverable ?? initialValues?.deliverable ?? '');
  const [overview, setOverview] = useState(draft?.overview ?? initialValues?.overview ?? '');
  const [view, setView] = useState<MilestoneView>(() =>
    // 저장된 단계 목록이 있으면 AI를 다시 부르지 않고 결과 화면으로
    draft?.milestones
      ? 'result'
      : !draft && initialView === 'loading' && initialValues?.deliverable?.trim() && initialValues?.overview?.trim()
        ? 'loading'
        : 'input',
  );
  const [milestones, setMilestones] = useState<GeneratedMilestone[]>(() => draft?.milestones ?? []);
  // TODO: draft.step === 'ground-rule'이면 02 그라운드 룰 설정 화면부터 (02 화면이 생기면)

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
        // 중단(취소 · 닫기)은 이미 화면을 바꿨으니 무시
        if (!controller.signal.aborted) setView('error');
      })
      .finally(() => {
        if (abortRef.current === controller) abortRef.current = null;
      });
  };

  // 리뷰용: loading으로 열면 처음 값으로 바로 생성 시작 (언마운트되면 중단). 이어서 쓰기로 열었으면 안 불러요
  useEffect(() => {
    if (view === 'loading' && info) startGenerating(info);
    return stopGenerating;
    // 처음 한 번만 (열 때의 값으로)
  }, []);

  const cancelGenerating = () => {
    stopGenerating();
    setView('input');
  };

  /** 팝업 닫기: AI 생성 중이면 멈추고, 지금까지 쓴 내용(결과 화면이면 단계 목록까지)을 넘겨 임시 저장 */
  const close = () => {
    stopGenerating();
    onDismiss({
      step: 'milestone',
      deliverable,
      overview,
      milestones: view === 'result' ? milestones : undefined,
    });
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
        onClose={close}
        title="시작하기"
        // 닫아도 임시 저장돼서 dim 클릭으로도 닫혀요
        closeOnDimClick
        actions={
          <>
            <Button variant="neutral-weak" onClick={cancelGenerating}>
              취소
            </Button>
            {/* TODO: 02 그라운드 룰 설정으로 넘어갈 때 임시 저장 step을 'ground-rule'로 */}
            <Button variant="neutral-solid" disabled={view !== 'result'} onClick={() => onNext?.(milestones)}>
              다음
            </Button>
          </>
        }
      >
        {/* 세로 스크롤하면 내용이 제목 바로 아래로 올라오지 않게 덮는 흰 띠 (Popup 내용 위쪽 여백 자리) */}
        <div className={styles.topMask} aria-hidden />
        <div className={styles.body}>
          <StepChips current={1} />
          <div className={styles.intro}>
            <h3 className={styles.heading}>프로젝트 단계를 나눠 주세요</h3>
            <p className={styles.subheading}>추천 틀에서 시작해 우리 팀 상황에 맞게 단계와 기간을 조정해 보세요.</p>
          </div>
          <ProjectSummaryBar items={summary} />
          {view === 'loading' && <MilestoneLoading startDate={team.startDate} endDate={team.endDate} today={today} />}
          {(view === 'result' || view === 'error') && (
            <MilestoneTimeline
              startDate={team.startDate}
              endDate={team.endDate}
              today={today}
              milestones={view === 'result' ? milestones : []}
              onChange={setMilestones}
              // 실패 안내는 로딩 안내 박스와 같은 자리에 오도록 로딩 막대 영역 높이(72 × 3 + 53)를 둬요
              minBarsHeight={view === 'error' ? 72 * 3 + 53 : 0}
              overlay={
                view === 'error' && info ? (
                  <MilestoneErrorBox
                    onRetry={() => startGenerating(info)}
                    onManual={() => {
                      setMilestones([]);
                      setView('result');
                    }}
                  />
                ) : undefined
              }
            />
          )}
        </div>
      </Popup>
    );
  }

  return (
    <Popup
      open
      onClose={close}
      title="시작하기"
      // 닫아도 임시 저장돼서 dim 클릭으로도 닫혀요
      closeOnDimClick
      actions={
        <>
          <Button variant="neutral-weak" onClick={close}>
            나중에 하기
          </Button>
          <Button variant="neutral-solid" disabled={!info} onClick={() => info && startGenerating(info)}>
            다음
          </Button>
        </>
      }
    >
      {/* 세로 스크롤하면 내용이 제목 바로 아래로 올라오지 않게 덮는 흰 띠 (Popup 내용 위쪽 여백 자리) */}
      <div className={styles.topMask} aria-hidden />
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
