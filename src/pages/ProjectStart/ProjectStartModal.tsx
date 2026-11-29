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
import { BodyToastBar } from './BodyToastBar';
import { MilestoneLoading } from './MilestoneLoading';
import { MilestoneErrorBox, MilestoneTimeline } from './MilestoneTimeline';
import { ProjectSummaryBar, formatSummaryDate } from './ProjectSummaryBar';
import { GroundRuleList } from './GroundRuleList';
import { checkedRuleSentences, initialGroundRules, type GroundRuleState } from './groundRules';
import { StepChips } from './StepChips';
import { useProjectSetupDraft, type ProjectSetupDraft } from './useProjectSetupDraft';
import { diffMilestones, summarizeGroundRules } from './milestoneAnalytics';
import { track } from '../../lib/analytics';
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
   * 02 그라운드 룰 [완료]: 마일스톤과 체크된 룰(선택값을 넣은 완성 문장)을 넘겨요. 받는 쪽이 마일스톤을 DB에 저장해요.
   * 끝나면 임시 저장을 지우고(완료 표시), 팝업을 닫고, "프로젝트 준비를 마쳤어요" 토스트를 띄워요.
   * Promise가 실패하면 팝업을 그대로 두고 실패 토스트를 띄워요 (다시 [완료]를 누를 수 있어요)
   */
  onComplete?: (result: ProjectSetupResult) => void | Promise<void>;
  /** 리뷰용: 02 그라운드 룰 화면에서 처음부터 이 룰의 드롭다운을 연 상태로 */
  defaultOpenRuleMenuId?: string;
  /** 리뷰용: 02 그라운드 룰 화면에서 처음부터 직접 추가 입력칸을 연 상태로 */
  defaultAddingRule?: boolean;
};

/** 시작하기를 끝까지 마쳤을 때 넘기는 값 */
export type ProjectSetupResult = {
  milestones: GeneratedMilestone[];
  /** 체크된 그라운드 룰 (완성된 문장) */
  groundRules: string[];
};

/** 시작하기 화면: 01 입력 · AI 생성 중 · 결과 확인 · 생성 실패 / 02 그라운드 룰 */
export type MilestoneView = 'input' | 'loading' | 'result' | 'error' | 'ground-rule';

const OVERVIEW_PLACEHOLDER =
  '어떤 수업의 어떤 과제인지, 무엇을 만드는지, 중간 발표가 있는지 적어 주세요.\n' +
  '예) UXUI 디자인 수업 기말 과제예요. 앱 리디자인을 피그마 프로토타입까지 만들고 12/4에 발표해요.';

/**
 * "시작하기" 팝업 01 마일스톤 설정.
 * 입력 화면에서 최종 결과물 · 개요를 받고 [다음]을 누르면 AI 생성 중(로딩) 화면으로 넘어가요.
 * 로딩 · 실패 화면의 [취소]는 요청을 멈추고, 결과 화면의 [이전]은 그대로 입력 화면으로 돌아가요 (입력값 유지).
 * 결과 화면에서 [이전]으로 돌아간 뒤 최종 결과물 · 프로젝트 설명을 그대로 두고 [다음]을 누르면 AI를 다시 부르지 않고
 * 고친 단계 그대로 결과 화면으로, 둘 중 하나라도 바꿨으면 로딩부터 새로 만들어요.
 * 결과 화면에서 단계를 끌어 옮기거나 이름을 바꾸고 [다음]으로 02 그라운드 룰 설정으로 넘어가 [완료]로 마쳐요.
 */
export function ProjectStartModal({ open, draft: draftProp, onClose, onComplete, ...rest }: ProjectStartModalProps) {
  const setup = useProjectSetupDraft(rest.team.id);
  // 토스트(임시 저장 · 완료)는 팝업이 닫힌 뒤에도 보여야 해서 팝업 바깥에 둬요. key가 바뀌면 3초를 새로 세요
  const [toast, setToast] = useState<{ key: number; message: string } | null>(null);

  const dismiss = (snapshot: ProjectSetupDraft) => {
    if (rest.team.id && setup.save(snapshot)) setToast({ key: Date.now(), message: '작성한 내용을 임시 저장했어요' });
    onClose();
  };

  /** 02 [완료]: 결과 넘기기 → 임시 저장 지우고 완료 표시 → 닫기 → 토스트 */
  const finish = async (result: ProjectSetupResult) => {
    try {
      await onComplete?.(result);
    } catch {
      setToast({ key: Date.now(), message: '마일스톤을 저장하지 못했어요. 다시 시도해 주세요' });
      return;
    }
    setup.complete(result);
    onClose();
    setToast({ key: Date.now(), message: '프로젝트 준비를 마쳤어요' });
  };

  return (
    <>
      {/* 닫혔다 다시 열면 (저장된 지점 또는 처음 값부터) 안쪽을 새로 마운트 */}
      {open && (
        <ProjectStartForm
          {...rest}
          draft={draftProp !== undefined ? draftProp : setup.draft}
          onDismiss={dismiss}
          onFinish={finish}
        />
      )}
      {/* 팝업을 닫은 뒤에 뜨지만, 쓰는 화면 구조와 상관없이 화면 기준으로 뜨게 body에 그려요 */}
      <BodyToastBar key={toast?.key} open={toast !== null} message={toast?.message ?? ''} onClose={() => setToast(null)} />
    </>
  );
}

function ProjectStartForm({
  team,
  draft,
  initialValues,
  generateMilestones = defaultGenerateMilestones,
  initialView = 'input',
  today: todayProp,
  defaultOpenRuleMenuId,
  defaultAddingRule = false,
  onDismiss,
  onFinish,
}: Omit<ProjectStartModalProps, 'open' | 'onClose' | 'onComplete' | 'draft'> & {
  draft: ProjectSetupDraft | null;
  /** 닫기 (X · Esc · dim · [나중에 하기]): 지금까지 쓴 내용을 넘겨요 */
  onDismiss: (snapshot: ProjectSetupDraft) => void;
  /** 02 [완료] */
  onFinish: (result: ProjectSetupResult) => void;
}) {
  const [today] = useState(() => todayProp ?? new Date());
  // 이어서 쓰기: 저장된 값이 있으면 그걸로 시작 (없으면 initialValues)
  const [deliverable, setDeliverable] = useState(draft?.deliverable ?? initialValues?.deliverable ?? '');
  const [overview, setOverview] = useState(draft?.overview ?? initialValues?.overview ?? '');
  const [view, setView] = useState<MilestoneView>(() =>
    // 02에서 닫았으면 02부터, 저장된 단계 목록이 있으면 AI를 다시 부르지 않고 결과 화면으로
    draft?.step === 'ground-rule' && draft.milestones
      ? 'ground-rule'
      : draft?.milestones
        ? 'result'
        : !draft && initialView === 'loading' && initialValues?.deliverable?.trim() && initialValues?.overview?.trim()
          ? 'loading'
          : 'input',
  );
  const [milestones, setMilestones] = useState<GeneratedMilestone[]>(() => draft?.milestones ?? []);
  /**
   * 지금 단계 목록(milestones)을 만든 입력값 (앞뒤 공백 뺀 값). 입력 화면 [다음]에서 이것과 같으면 다시 만들지 않아요.
   * 이어서 쓰기로 단계 목록을 가지고 열었으면 저장된 입력값이 기준이에요
   */
  const [generatedFor, setGeneratedFor] = useState<ProjectStartInfo | null>(() =>
    draft?.milestones ? { deliverable: draft.deliverable.trim(), overview: draft.overview.trim() } : null,
  );
  /** 02 그라운드 룰: 처음 들어가면 추천 룰 전부 체크. [이전]으로 01에 다녀와도 그대로 */
  const [groundRules, setGroundRules] = useState<GroundRuleState[]>(() => draft?.groundRules ?? initialGroundRules());
  /** 직접 추가 입력칸 글 (null = 닫힘) */
  const [ruleDraftText, setRuleDraftText] = useState<string | null>(defaultAddingRule ? '' : null);

  const overviewLength = Array.from(overview).length;
  const overLimit = overviewLength > OVERVIEW_MAX_LENGTH;
  const info: ProjectStartInfo | null =
    deliverable.trim() && overview.trim() && !overLimit
      ? { deliverable: deliverable.trim(), overview: overview.trim() }
      : null;

  /* ── GA: 어디서 이탈하는지 · AI 결과를 얼마나 고쳐 쓰는지 ── */
  // 열었을 때 (이어서 쓰기면 어느 지점부터인지)
  useEffect(() => {
    track('project_start_open', { resumed: !!draft, from_view: view });
    // 열 때 한 번만
  }, []);
  /** 이번에 연 뒤 AI를 몇 번 불렀는지 (2번 이상 = 다시 만들기) */
  const attemptRef = useRef(0);
  /** AI가 돌려준 그대로의 단계 목록. [다음] 때 지금 목록과 비교해요 (직접 만들기 · 이어서 쓰기면 null) */
  const aiResultRef = useRef<GeneratedMilestone[] | null>(null);
  /** 지금 AI 결과로 ai_milestone_accept를 이미 보냈는지 (02 ↔ 01을 오가도 한 번만 세요) */
  const acceptedRef = useRef(false);
  const loadingStartedRef = useRef(0);

  /* ── AI 생성: 취소 · 팝업 닫기(언마운트)면 진행 중 요청을 중단해요 ── */
  const abortRef = useRef<AbortController | null>(null);
  const stopGenerating = () => {
    abortRef.current?.abort();
    abortRef.current = null;
  };
  /**
   * reason: first 처음 · input_changed [이전]으로 가서 입력을 바꾸고 다시 · retry 실패 후 [다시 시도] · after_cancel 취소 후 다시
   * input_changed가 많으면 첫 결과가 마음에 안 들었다는 신호예요
   */
  const startGenerating = (input: ProjectStartInfo, reason: 'first' | 'input_changed' | 'retry' | 'after_cancel') => {
    stopGenerating();
    const controller = new AbortController();
    abortRef.current = controller;
    setView('loading');
    attemptRef.current += 1;
    const attempt = attemptRef.current;
    loadingStartedRef.current = Date.now();
    track('ai_milestone_generate', { attempt, reason });
    generateMilestones({ ...input, startDate: team.startDate, endDate: team.endDate }, { signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        aiResultRef.current = result;
        acceptedRef.current = false;
        track('ai_milestone_result', { attempt, count: result.length, duration_ms: Date.now() - loadingStartedRef.current });
        setMilestones(result);
        setGeneratedFor(input);
        setView('result');
      })
      .catch(() => {
        // 중단(취소 · 닫기)은 이미 화면을 바꿨으니 무시
        if (controller.signal.aborted) return;
        track('ai_milestone_error', { attempt, duration_ms: Date.now() - loadingStartedRef.current });
        setView('error');
      })
      .finally(() => {
        if (abortRef.current === controller) abortRef.current = null;
      });
  };

  // 리뷰용: loading으로 열면 처음 값으로 바로 생성 시작 (언마운트되면 중단). 이어서 쓰기로 열었으면 안 불러요
  useEffect(() => {
    if (view === 'loading' && info) startGenerating(info, 'first');
    return stopGenerating;
    // 처음 한 번만 (열 때의 값으로)
  }, []);

  const cancelGenerating = () => {
    if (view === 'loading') track('ai_milestone_cancel', { via: 'cancel', waited_ms: Date.now() - loadingStartedRef.current });
    stopGenerating();
    setView('input');
  };

  /** 01 결과 → 02: AI가 만든 목록을 얼마나 고쳐서 넘어가는지 (= AI 결과 만족도 신호) */
  const acceptMilestones = () => {
    const ai = aiResultRef.current;
    if (!acceptedRef.current) {
      acceptedRef.current = true;
      track('ai_milestone_accept', {
        source: ai ? 'ai' : draft?.milestones ? 'resumed' : 'manual',
        attempts: attemptRef.current,
        ...(ai ? diffMilestones(ai, milestones) : { final_count: milestones.length }),
      });
    }
    setView('ground-rule');
  };

  /** 입력 화면 [다음]: 단계 목록을 만든 입력값과 같으면 (고친 단계 그대로) 결과 화면으로, 다르면 새로 만들어요 */
  const goNext = (input: ProjectStartInfo) => {
    if (generatedFor && generatedFor.deliverable === input.deliverable && generatedFor.overview === input.overview) {
      setView('result');
    } else {
      startGenerating(input, attemptRef.current === 0 ? 'first' : generatedFor ? 'input_changed' : 'after_cancel');
    }
  };

  /** 팝업 닫기: AI 생성 중이면 멈추고, 지금까지 쓴 내용(결과 화면이면 단계 목록, 02면 룰까지)을 넘겨 임시 저장 */
  const close = () => {
    if (view === 'loading') track('ai_milestone_cancel', { via: 'close', waited_ms: Date.now() - loadingStartedRef.current });
    // 이탈 지점: 어느 화면에서 닫았는지
    track('project_start_close', { view, attempts: attemptRef.current });
    stopGenerating();
    const atGroundRule = view === 'ground-rule';
    onDismiss({
      step: atGroundRule ? 'ground-rule' : 'milestone',
      deliverable,
      overview,
      milestones: view === 'result' || atGroundRule ? milestones : undefined,
      groundRules: atGroundRule ? groundRules : undefined,
    });
  };

  /** 02 [완료]: 직접 추가 입력칸에 남은 글은 체크된 룰로 넣고 마쳐요 */
  const pendingRule = (ruleDraftText ?? '').trim();
  const checkedCount = groundRules.filter((r) => r.checked).length + (pendingRule ? 1 : 0);
  const complete = () => {
    const rules: GroundRuleState[] = pendingRule
      ? [...groundRules, { kind: 'custom', id: `custom-${Date.now()}`, checked: true, text: pendingRule }]
      : groundRules;
    track('project_start_complete', {
      milestone_count: milestones.length,
      attempts: attemptRef.current,
      // 02에서 [이전]으로 돌아가 더 고쳤을 수도 있어서, 최종 결과도 AI 원본과 비교해요
      ...(aiResultRef.current ? diffMilestones(aiResultRef.current, milestones) : {}),
      ...summarizeGroundRules(rules),
    });
    onFinish({ milestones, groundRules: checkedRuleSentences(rules) });
  };

  if (view === 'ground-rule') {
    return (
      <Popup
        open
        onClose={close}
        title="시작하기"
        closeOnDimClick
        actions={
          <>
            {/* 01 결과 화면으로 (마일스톤 · 룰 선택 모두 그대로) */}
            <Button variant="neutral-weak" onClick={() => setView('result')}>
              이전
            </Button>
            <Button variant="neutral-solid" disabled={checkedCount === 0} onClick={complete}>
              완료
            </Button>
          </>
        }
      >
        <div className={styles.topMask} aria-hidden />
        <div className={styles.body}>
          <StepChips current={2} />
          <div className={styles.intro}>
            <h3 className={styles.heading}>팀 그라운드 룰을 정해 주세요</h3>
            <p className={styles.subheading}>함께 지킬 약속을 미리 정해 두면, 서로 눈치 보지 않고 일할 수 있어요.</p>
          </div>
          <GroundRuleList
            rules={groundRules}
            onChange={setGroundRules}
            draftText={ruleDraftText}
            onDraftTextChange={setRuleDraftText}
            defaultOpenMenuId={defaultOpenRuleMenuId}
          />
        </div>
      </Popup>
    );
  }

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
            {/* 결과 = [이전] (입력 화면으로, 단계 목록은 그대로 둬요) · 로딩 · 실패 = [취소] (생성 멈추고 입력 화면으로) */}
            {view === 'result' ? (
              <Button
                variant="neutral-weak"
                onClick={() => {
                  // 결과를 보고 입력 화면으로 돌아감 (입력을 바꿔 다시 만들면 ai_milestone_generate reason=input_changed)
                  track('ai_milestone_back');
                  setView('input');
                }}
              >
                이전
              </Button>
            ) : (
              <Button variant="neutral-weak" onClick={cancelGenerating}>
                취소
              </Button>
            )}
            {/* 02 그라운드 룰 설정으로 */}
            <Button variant="neutral-solid" disabled={view !== 'result'} onClick={acceptMilestones}>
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
              // 실패 안내는 로딩 안내 박스와 같은 자리에 오도록 로딩 막대 영역 높이(64 × 3 + 49)를 둬요
              minBarsHeight={view === 'error' ? 64 * 3 + 49 : 0}
              overlay={
                view === 'error' && info ? (
                  <MilestoneErrorBox
                    onRetry={() => startGenerating(info, 'retry')}
                    onManual={() => {
                      track('ai_milestone_manual', { attempts: attemptRef.current });
                      aiResultRef.current = null;
                      setMilestones([]);
                      // 직접 만들기도 이 입력값으로 만든 결과로 봐요 ([이전] 후 그대로 [다음]이면 그대로 돌아와요)
                      setGeneratedFor(info);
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
          <Button variant="neutral-solid" disabled={!info} onClick={() => info && goNext(info)}>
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
