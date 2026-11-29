import { useEffect, useId, useRef, useState, type HTMLAttributes, type MouseEventHandler, type Ref } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { STATUS_LABEL, StatusChip, type TaskStatusValue } from '../StatusChip/StatusChip';
import { Tooltip, type TooltipType } from '../Tooltip/Tooltip';
import styles from './MilestoneBar.module.css';

export const MILESTONE_BAR_STATES = ['default', 'hover', 'editing', 'dragging', 'critical'] as const;
export type MilestoneBarState = (typeof MILESTONE_BAR_STATES)[number];

export const MILESTONE_BAR_SIZES = ['md', 'sm'] as const;
export type MilestoneBarSize = (typeof MILESTONE_BAR_SIZES)[number];

/** 툴팁이 보이는 상태: hover(neutral) · critical(critical)만. default · editing · dragging에서는 숨겨요 */
const TOOLTIP_STATES: readonly MilestoneBarState[] = ['hover', 'critical'];

export type MilestoneBarProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  ref?: Ref<HTMLDivElement>;
  /**
   * Figma `state`. 화면에서 계산해서 넘겨 주세요 (기본 default).
   * hover = 배경 fill/white-hover + 이름 밑줄 (default면 실제 :hover로 자동) · editing = 테두리 focus + 이름 입력칸 ·
   * dragging = 테두리 focus + shadow-normal · critical = 배경 fill/critical-weak + 테두리 critical (끝 날짜 > 최종 마감일)
   */
  state?: MilestoneBarState;
  /**
   * Figma `size` (기본 md).
   * md = 높이 58 · padding 12 · 깃발 24 · 이름 Title 18 SemiBold · ←/→ 버튼 32 ·
   * sm = 높이 49 · padding 12/10 · 깃발 16 · 이름 Body2 15 SemiBold · ←/→ 버튼 24 (아이콘 16) · 상태 칩 없음 (showStatus · status를 넘겨도 무시).
   * 색 · 테두리 · 그림자(state · disabled · placeholder)는 두 크기가 같아요
   */
  size?: MilestoneBarSize;
  /** Figma `disabled`. opacity 40%, hover 효과 없음. 켜면 state는 default로 보여요 (기본 false) */
  disabled?: boolean;
  /** Figma `label`. 마일스톤 이름 (Title 18 SemiBold). 없으면 placeholder "입력하세요" (Figma has-value=false) */
  label?: string;
  /** Figma `show-flag`. 이름 앞 Icon/flag 24 (기본 true) */
  showFlag?: boolean;
  /** Figma `show-status`. 상태 칩. 처음 팀 만들 때(온보딩)는 끔 — 전부 시작 전이라 (기본 true). size=sm에서는 무시하고 항상 숨겨요 */
  showStatus?: boolean;
  /** 상태 칩에 보일 값 (기본 todo). size=sm에서는 상태 칩을 그리지 않아 무시돼요 */
  status?: TaskStatusValue;
  /** Figma `overflow-start`. 막대가 화면 왼쪽 밖으로 이어질 때 ← 버튼 (기본 false) */
  overflowStart?: boolean;
  /** Figma `overflow-end`. 막대가 화면 오른쪽 밖으로 이어질 때 → 버튼 (기본 false) */
  overflowEnd?: boolean;
  onOverflowStartClick?: MouseEventHandler<HTMLButtonElement>;
  onOverflowEndClick?: MouseEventHandler<HTMLButtonElement>;
  /**
   * Figma `tooltip`. 막대 위에 띄우는 말풍선 { text, type }.
   * state=hover와 state=critical일 때만 보여요: hover = neutral (예: 11/20 (금) – 11/25 (수)) · critical = critical (예: 최종 마감일(12/3) 뒤로는 옮길 수 없어요).
   * default(실제 마우스 hover 포함) · editing · dragging에서는 숨겨요 (스크린리더용 설명으로는 계속 연결돼요)
   */
  tooltip?: { text: string; type?: TooltipType };
  /**
   * 이름을 눌렀을 때 (수정 시작). 주면 이름이 버튼이 되어 클릭·키보드로 누를 수 있어요.
   * 받은 쪽에서 state를 editing으로 바꿔 주세요
   */
  onRenameStart?: () => void;
  /** editing에서 Enter 또는 바깥 클릭으로 확정했을 때. 앞뒤 공백을 뺀 새 이름을 줘요. 받은 쪽에서 이름을 저장하고 state를 되돌려 주세요 */
  onRename?: (name: string) => void;
  /** editing에서 Esc로 취소했을 때. 받은 쪽에서 state를 되돌려 주세요 */
  onRenameCancel?: () => void;
};

/**
 * Figma `MilestoneBar` 컴포넌트. 마일스톤 타임라인 막대 (MilestoneChip과는 다른 컴포넌트).
 * 처음 팀 만들 때(AI 추천)와 팀 프로젝트 관리에서 같이 써요.
 * 끌기·마감일 계산은 타임라인 화면에서 처리해 state로 넘겨 주세요.
 * 이름 수정: onRenameStart로 editing을 켜면 이름 자리가 입력칸이 되고, Enter·바깥 클릭이면 onRename, Esc면 onRenameCancel.
 * 너비는 기간에 따라 부모가 정합니다 (막대는 100% 채움).
 */
export function MilestoneBar({
  ref,
  state = 'default',
  size = 'md',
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
  onRenameStart,
  onRename,
  onRenameCancel,
  className,
  'aria-describedby': ariaDescribedBy,
  ...rest
}: MilestoneBarProps) {
  const tooltipId = `${useId()}-tooltip`;
  const shownState: MilestoneBarState = disabled ? 'default' : state;
  const hasValue = label !== undefined && label !== '';
  const tooltipVisible = TOOLTIP_STATES.includes(shownState);
  const small = size === 'sm';

  const classes = [styles.bar, styles[shownState], small && styles.sm, disabled && styles.disabled, className]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={ref}
      className={classes}
      data-state={shownState}
      data-size={size}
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
              className={styles.arrowButton}
              icon={<Icon name="arrow-left" size={16} className={styles.arrow} />}
              aria-label="앞쪽 기간 보기"
              disabled={disabled}
              onClick={onOverflowStartClick}
            />
          )}
          <div className={styles.content}>
            <div className={styles.title}>
              {showFlag && <Icon name="flag" size={small ? 16 : 24} className={styles.flag} />}
              {shownState === 'editing' ? (
                <NameInput
                  initial={label ?? ''}
                  onCommit={(name) => onRename?.(name)}
                  onCancel={() => onRenameCancel?.()}
                />
              ) : onRenameStart && !disabled ? (
                <button
                  type="button"
                  className={[styles.label, styles.labelButton, !hasValue && styles.placeholder]
                    .filter(Boolean)
                    .join(' ')}
                  aria-label={`${hasValue ? label : '이름 없음'}, 이름 수정`}
                  onClick={onRenameStart}
                >
                  {hasValue ? label : '입력하세요'}
                </button>
              ) : (
                <span className={[styles.label, !hasValue && styles.placeholder].filter(Boolean).join(' ')}>
                  {hasValue ? label : '입력하세요'}
                </span>
              )}
            </div>
            {showStatus && !small && (
              <span className={styles.status}>
                <StatusChip status={status} />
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
            className={styles.arrowButton}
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

/**
 * editing일 때 이름 자리에 들어가는 입력칸. 글자 수만큼 너비가 늘어나요 (상태 칩이 이름 뒤에 붙도록).
 * Enter(한글 조합 중 제외)·바깥 클릭 = 확정, Esc = 취소. 한 번 수정에 한 번만 알려요.
 */
function NameInput({
  initial,
  onCommit,
  onCancel,
}: {
  initial: string;
  onCommit: (name: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initial);
  const inputRef = useRef<HTMLInputElement>(null);
  const done = useRef(false);

  useEffect(() => {
    // 화면이 입력칸 쪽으로 튀지 않게 스크롤 없이 포커스하고, 기존 이름을 전체 선택해요
    inputRef.current?.focus({ preventScroll: true });
    inputRef.current?.select();
  }, []);

  const finish = (commit: boolean) => {
    if (done.current) return;
    done.current = true;
    if (commit) onCommit(value.trim());
    else onCancel();
  };

  return (
    <span className={styles.editWrap}>
      {/* 입력칸 너비를 글자에 맞추기 위한 보이지 않는 복사본 */}
      <span className={styles.mirror} aria-hidden>
        {value || '입력하세요'}
      </span>
      <input
        ref={inputRef}
        className={[styles.label, styles.input].join(' ')}
        value={value}
        placeholder="입력하세요"
        aria-label="마일스톤 이름"
        // 기본 너비(약 20글자)를 없애야 복사본 글자 너비에 맞춰 줄어들어요
        size={1}
        enterKeyHint="done"
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => {
          done.current = false;
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            finish(true);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            finish(false);
          }
        }}
        onBlur={() => finish(true)}
      />
    </span>
  );
}

export default MilestoneBar;
