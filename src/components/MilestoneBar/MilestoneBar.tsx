import { useId, type HTMLAttributes, type MouseEventHandler, type Ref } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { STATUS_LABEL, TempStatusChip, type TaskStatusValue } from '../StatusMenu/StatusMenu';
import { Tooltip, type TooltipType } from '../Tooltip/Tooltip';
import styles from './MilestoneBar.module.css';

export const MILESTONE_BAR_STATES = ['default', 'hover', 'editing', 'dragging', 'critical'] as const;
export type MilestoneBarState = (typeof MILESTONE_BAR_STATES)[number];

/** 툴팁이 보이는 상태. state=default는 실제 마우스 hover 때 보여요 */
const TOOLTIP_STATES: readonly MilestoneBarState[] = ['hover', 'dragging', 'critical'];

export type MilestoneBarProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  ref?: Ref<HTMLDivElement>;
  /**
   * Figma `state`. 화면에서 계산해서 넘겨 주세요 (기본 default).
   * hover = 테두리 focus + 이름 밑줄 (default면 실제 :hover로 자동) · editing = 테두리 focus + 커서 ·
   * dragging = 테두리 focus + shadow-normal · critical = 배경 fill/critical-weak + 테두리 critical (끝 날짜 > 최종 마감일)
   */
  state?: MilestoneBarState;
  /** Figma `disabled`. opacity 40%, hover 효과 없음. 켜면 state는 default로 보여요 (기본 false) */
  disabled?: boolean;
  /** Figma `label`. 마일스톤 이름 (Title 18 SemiBold). 없으면 placeholder "입력하세요" (Figma has-value=false) */
  label?: string;
  /** Figma `show-flag`. 이름 앞 Icon/flag 24 (기본 true) */
  showFlag?: boolean;
  /** Figma `show-status`. 상태 칩. 처음 팀 만들 때(온보딩)는 끔 — 전부 시작 전이라 (기본 true) */
  showStatus?: boolean;
  /** 상태 칩에 보일 값 (기본 todo) */
  status?: TaskStatusValue;
  /** Figma `overflow-start`. 막대가 화면 왼쪽 밖으로 이어질 때 ← 버튼 (기본 false) */
  overflowStart?: boolean;
  /** Figma `overflow-end`. 막대가 화면 오른쪽 밖으로 이어질 때 → 버튼 (기본 false) */
  overflowEnd?: boolean;
  onOverflowStartClick?: MouseEventHandler<HTMLButtonElement>;
  onOverflowEndClick?: MouseEventHandler<HTMLButtonElement>;
  /**
   * Figma `tooltip`. 막대 위에 띄우는 말풍선 { text, type }.
   * hover·dragging = neutral (예: 11/20 (금) – 11/25 (수)) · critical = critical (예: 최종 마감일(12/3) 뒤로는 옮길 수 없어요)
   */
  tooltip?: { text: string; type?: TooltipType };
};

/**
 * Figma `MilestoneBar` 컴포넌트. 마일스톤 타임라인 막대 (MilestoneChip과는 다른 컴포넌트).
 * 처음 팀 만들 때(AI 추천)와 팀 프로젝트 관리에서 같이 써요.
 * 모양과 상태만 그립니다. 끌기·이름 수정·마감일 계산은 타임라인 화면에서 처리해 state로 넘겨 주세요.
 * 너비는 기간에 따라 부모가 정합니다 (막대는 100% 채움).
 */
export function MilestoneBar({
  ref,
  state = 'default',
  disabled = false,
  label,
  showFlag = true,
  showStatus = true,
  status = 'todo',
  overflowStart = false,
  overflowEnd = false,
  onOverflowStartClick,
  onOverflowEndClick,
  tooltip,
  className,
  'aria-describedby': ariaDescribedBy,
  ...rest
}: MilestoneBarProps) {
  const tooltipId = `${useId()}-tooltip`;
  const shownState: MilestoneBarState = disabled ? 'default' : state;
  const hasValue = label !== undefined && label !== '';
  const tooltipVisible = TOOLTIP_STATES.includes(shownState);

  const classes = [styles.bar, styles[shownState], disabled && styles.disabled, className].filter(Boolean).join(' ');

  return (
    <div
      ref={ref}
      className={classes}
      data-state={shownState}
      aria-disabled={disabled || undefined}
      aria-describedby={[tooltip ? tooltipId : undefined, ariaDescribedBy].filter(Boolean).join(' ') || undefined}
      {...rest}
    >
      {tooltip && (
        <span className={[styles.tooltip, !tooltipVisible && styles.tooltipHidden].filter(Boolean).join(' ')}>
          <Tooltip id={tooltipId} type={tooltip.type} text={tooltip.text} />
        </span>
      )}
      <div className={styles.row}>
        <div className={styles.start}>
          {overflowStart && (
            <Button
              variant="neutral-weak"
              size="xsmall"
              icon={<Icon name="arrow-left" size={16} className={styles.arrow} />}
              aria-label="앞쪽 기간 보기"
              disabled={disabled}
              onClick={onOverflowStartClick}
            />
          )}
          <div className={styles.content}>
            <div className={styles.title}>
              {showFlag && <Icon name="flag" size={24} className={styles.flag} />}
              <span className={[styles.label, !hasValue && styles.placeholder].filter(Boolean).join(' ')}>
                {hasValue ? label : '입력하세요'}
              </span>
              {shownState === 'editing' && <span className={styles.caret} aria-hidden />}
            </div>
            {showStatus && (
              <span className={styles.status}>
                <TempStatusChip status={status} />
                {/* 임시 칩은 스크린리더에서 숨겨져 있어 상태를 글자로 알려요 */}
                <span className={styles.visuallyHidden}>상태: {STATUS_LABEL[status]}</span>
              </span>
            )}
          </div>
        </div>
        {overflowEnd && (
          <Button
            variant="neutral-weak"
            size="xsmall"
            icon={<Icon name="arrow-left" size={16} className={`${styles.arrow} ${styles.arrowEnd}`} />}
            aria-label="뒤쪽 기간 보기"
            disabled={disabled}
            onClick={onOverflowEndClick}
          />
        )}
      </div>
    </div>
  );
}

export default MilestoneBar;
