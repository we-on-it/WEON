import { useState, type ReactElement, type ReactNode } from 'react';
import { Button } from '../Button/Button';
import { DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../Dropdown/Dropdown';
import { Icon } from '../Icon/Icon';
import { Popup } from '../Popup/Popup';
import { STATUS_LABEL, StatusChip, TASK_STATUSES, type TaskStatusValue } from '../StatusChip/StatusChip';
import { TaskSubmitPopup } from '../SubmitPopup/SubmitPopup';
import styles from './StatusMenu.module.css';
import { track } from '../../lib/analytics';
import type { ID } from '../../mocks/types';

// 상태 값·라벨은 StatusChip에 있어요. 기존 import 경로가 깨지지 않게 다시 내보내요
export { STATUS_LABEL, TASK_STATUSES, type TaskStatusValue } from '../StatusChip/StatusChip';

export type StatusMenuProps = {
  /** 지금 상태. 이 항목이 selected(배경 + check)가 돼요 */
  value: TaskStatusValue;
  /** '시작 전' · '진행 중'을 골랐을 때 */
  onValueChange: (value: Exclude<TaskStatusValue, 'done'>) => void;
  /** 상태를 바꿀 태스크. '완료'를 고르면 이 태스크의 결과물 제출 팝업이 열려요 */
  taskId: ID;
  /** 결과물을 제출해 '완료'가 됐을 때. 화면을 다시 읽을 때 써요 */
  onSubmitted?: () => void;
  /**
   * 메뉴를 여는 요소. Figma 규칙: StatusChip(chevron 켬)을 넣어요.
   * ref를 받는 요소여야 해요 (button 등).
   */
  trigger: ReactElement;
  /** 각 행에 그릴 칩 (기본 StatusChip) */
  renderChip?: (status: TaskStatusValue) => ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/**
 * Figma `StatusMenu` 컴포넌트 (node 877:23215). 칩을 누르면 열리는 완성형 메뉴.
 * 행 = 칩(라벨 숨김) · 완료 행 meta ‘결과물 제출로 이동’ · footer 안내. 문구·순서는 여기 고정입니다.
 * '완료'를 고르면 값을 바로 바꾸지 않고 결과물 제출 팝업을 열어요 (어느 화면이든 같아요).
 * 완료인 태스크를 시작 전·진행 중으로 내리면 바로 바꾸지 않고 확인 팝업(완료를 취소할까요?)을 띄워요.
 */
export function StatusMenu({
  value,
  onValueChange,
  taskId,
  onSubmitted,
  trigger,
  renderChip = (status) => <StatusChip status={status} />,
  open,
  onOpenChange,
}: StatusMenuProps) {
  /** 완료 → 시작 전·진행 중으로 내리려 할 때 확인을 기다리는 값 */
  const [pendingUndo, setPendingUndo] = useState<Exclude<TaskStatusValue, 'done'> | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (next: string) => {
    if (next === value) return;
    if (next === 'done') {
      // 완료는 결과물 제출로 가야 바뀌어요. 제출하러 가려는 시도를 세요
      track('task_done_request', { from: value });
      setSubmitting(true);
      return;
    }
    const target = next as Exclude<TaskStatusValue, 'done'>;
    // 완료는 결과물을 내야 얻는 상태라, 내릴 때는 한 번 더 확인해요
    if (value === 'done') setPendingUndo(target);
    else {
      track('task_status_change', { from: value, to: target });
      onValueChange(target);
    }
  };

  const confirmUndo = () => {
    if (pendingUndo) {
      track('task_status_change', { from: 'done', to: pendingUndo });
      onValueChange(pendingUndo);
    }
    setPendingUndo(null);
  };

  return (
    <>
      <DropdownMenu
        trigger={trigger}
        footer="‘완료’는 결과물을 제출해야 바뀌어요"
        open={open}
        onOpenChange={onOpenChange}
      >
        <MenuRadioGroup value={value} onValueChange={handleChange}>
          {TASK_STATUSES.map((status) => (
            <MenuRadioItem
              key={status}
              value={status}
              label={STATUS_LABEL[status]}
              showLabel={false}
              leading={renderChip(status)}
              meta={
                status === 'done' && value !== 'done' ? (
                  <span className={styles.metaLink}>
                    결과물 제출로 이동
                    <Icon name="chevron-right" size={12} />
                  </span>
                ) : undefined
              }
            />
          ))}
        </MenuRadioGroup>
      </DropdownMenu>
      <Popup
        open={pendingUndo !== null}
        size="small"
        onClose={() => setPendingUndo(null)}
        title="완료를 취소할까요?"
        actions={
          <>
            <Button variant="neutral-weak" onClick={() => setPendingUndo(null)}>
              취소
            </Button>
            <Button onClick={confirmUndo}>완료 취소하기</Button>
          </>
        }
      >
        다시 완료하려면 결과물을 새로 제출해야 해요.
      </Popup>
      {submitting && (
        <TaskSubmitPopup taskId={taskId} open onClose={() => setSubmitting(false)} onSubmitted={onSubmitted} />
      )}
    </>
  );
}

export default StatusMenu;
