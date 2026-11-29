import { useCallback, useEffect, useState } from 'react';
import type { GeneratedMilestone } from './generateMilestones';
import type { GroundRuleState } from './groundRules';

/** 시작하기 단계: 01 마일스톤 설정 · 02 그라운드 룰 설정 */
export type ProjectSetupStep = 'milestone' | 'ground-rule';

/** 시작하기 팝업을 중간에 닫았을 때 임시 저장하는 내용 */
export type ProjectSetupDraft = {
  step: ProjectSetupStep;
  /** 입력 화면 값 (입력한 그대로) */
  deliverable: string;
  overview: string;
  /** 결과 화면 단계 목록 (결과 화면까지 갔을 때만). 있으면 이어서 쓸 때 AI를 다시 부르지 않고 결과 화면으로 */
  milestones?: GeneratedMilestone[];
  /** 02 그라운드 룰 (02까지 갔을 때만): 체크 상태 · 선택값 · 직접 추가한 룰 */
  groundRules?: GroundRuleState[];
};

/** 배너 상태로 바로 쓸 수 있는 진행 상태 */
export type ProjectSetupStatus = 'not-started' | 'draft-milestone' | 'draft-ground-rule' | 'done';

const draftKey = (teamId: string) => `weon:project-setup-draft:${teamId}`;
const doneKey = (teamId: string) => `weon:project-setup-done:${teamId}`;
/** 같은 화면에 있는 다른 훅(배너 · 팝업)에게 바뀌었다고 알리는 이벤트 */
const CHANGE_EVENT = 'weon:project-setup-draft-change';

/** 아무것도 입력하지 않았으면 저장할 게 없어요 */
export const isEmptyDraft = (d: ProjectSetupDraft) =>
  !d.deliverable.trim() && !d.overview.trim() && !(d.milestones && d.milestones.length);

type StoredMilestone = Omit<GeneratedMilestone, 'startDate' | 'endDate'> & { startDate: string; endDate: string };
type StoredDraft = Omit<ProjectSetupDraft, 'milestones'> & { milestones?: StoredMilestone[] };

/** 날짜는 "YYYY-MM-DD"로 저장해요 (시간대 영향 없이 그날로 돌아오게) */
const toDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromDay = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

function readDraft(teamId: string): ProjectSetupDraft | null {
  try {
    const raw = localStorage.getItem(draftKey(teamId));
    if (!raw) return null;
    const stored = JSON.parse(raw) as StoredDraft;
    return {
      ...stored,
      milestones: stored.milestones?.map((m) => ({
        ...m,
        startDate: fromDay(m.startDate),
        endDate: fromDay(m.endDate),
      })),
    };
  } catch {
    // 저장소를 못 쓰거나 내용이 깨졌으면 없는 걸로
    return null;
  }
}

type CompletedSetup = { groundRules: string[]; milestones?: StoredMilestone[] };
const rulesKey = (teamId: string) => `weon:project-ground-rules:${teamId}`;
function readRules(teamId: string): string[] | null {
  try {
    const rules = JSON.parse(localStorage.getItem(rulesKey(teamId)) ?? 'null');
    return Array.isArray(rules) && rules.every(rule => typeof rule === 'string') ? rules : null;
  } catch {
    return null;
  }
}

function readDone(teamId: string): CompletedSetup | true | null {
  try {
    const raw = localStorage.getItem(doneKey(teamId));
    if (raw === '1') return true;
    const data = raw && JSON.parse(raw);
    return data && Array.isArray(data.groundRules) ? { groundRules: data.groundRules, milestones: Array.isArray(data.milestones) ? data.milestones : undefined } : null;
  } catch {
    return null;
  }
}

function write(fn: () => void) {
  try {
    fn();
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return true;
  } catch {
    // 시크릿 창 · 저장 공간 부족 등: 저장 못 함
    return false;
  }
}

/**
 * 시작하기 임시 저장 (팀 id 기준). 서버가 생기기 전까지 localStorage에 둬요 (키: weon:project-setup-draft:{teamId}).
 * 같은 화면의 다른 훅(팀 홈 배너 · 시작하기 팝업)과 다른 탭에도 바로 반영돼요.
 * - save(draft): 저장. 아무것도 입력하지 않았으면 저장하지 않고(있던 것도 지워요) false
 * - clear(): 임시 저장 지우기
 * - complete(): 시작하기를 끝까지 마쳤을 때 (임시 저장 지우고 status = done). 마일스톤은 부르는 쪽이 DB에 저장해요
 * - status: 팀 홈 배너 상태로 바로 쓸 수 있어요
 */
export function useProjectSetupDraft(teamId: string | undefined) {
  const [draft, setDraft] = useState<ProjectSetupDraft | null>(() => (teamId ? readDraft(teamId) : null));
  const [editedRules, setEditedRules] = useState(() => teamId ? readRules(teamId) : null);
  const [done, setDone] = useState(() => (teamId ? readDone(teamId) : null));

  useEffect(() => {
    if (!teamId) return;
    const sync = () => {
      setDraft(readDraft(teamId));
      setDone(readDone(teamId));
      setEditedRules(readRules(teamId));
    };
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [teamId]);

  const clear = useCallback(() => {
    if (teamId) write(() => localStorage.removeItem(draftKey(teamId)));
  }, [teamId]);

  const save = useCallback(
    (next: ProjectSetupDraft) => {
      if (!teamId) return false;
      if (isEmptyDraft(next)) {
        clear();
        return false;
      }
      const stored: StoredDraft = {
        ...next,
        milestones: next.milestones?.map((m) => ({ ...m, startDate: toDay(m.startDate), endDate: toDay(m.endDate) })),
      };
      return write(() => localStorage.setItem(draftKey(teamId), JSON.stringify(stored)));
    },
    [teamId, clear],
  );

  const complete = useCallback((result: { groundRules: string[] }) => {
    if (!teamId) return;
    write(() => {
      localStorage.removeItem(draftKey(teamId));
      localStorage.removeItem(rulesKey(teamId));
      localStorage.setItem(doneKey(teamId), JSON.stringify({ groundRules: result.groundRules }));
    });
  }, [teamId]);

  const status: ProjectSetupStatus = done
    ? 'done'
    : !draft
      ? 'not-started'
      : draft.step === 'ground-rule'
        ? 'draft-ground-rule'
        : 'draft-milestone';

  function saveRules(remaining: string[]) {
    if (!teamId) return false;
    const completed = readDone(teamId);
    return write(() => {
      if (completed && completed !== true) {
        localStorage.setItem(doneKey(teamId), JSON.stringify({ ...completed, groundRules: remaining }));
      } else {
        localStorage.setItem(rulesKey(teamId), JSON.stringify(remaining));
      }
    });
  }

  return { draft, save, clear, complete, status, editedRules, saveRules, result: done === true ? null : done };
}
