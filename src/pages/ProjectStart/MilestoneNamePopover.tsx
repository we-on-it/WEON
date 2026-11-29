import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../components/Button/Button';
import { TextInputField } from '../../components/TextInputField/TextInputField';
import styles from './MilestoneNamePopover.module.css';

/** 팝오버 너비 (Figma 454) */
const WIDTH = 454;
/** 막대와 팝오버 사이 · 팝업 가장자리와의 최소 간격 */
const GAP = 8;
const EDGE = 16;

export type MilestoneNamePopoverProps = {
  /** 팝오버를 붙일 막대 (위치 계산 · 바깥 클릭 판정) */
  anchor: HTMLElement;
  /** 지금 이름 (새 막대면 빈 값) */
  initialName: string;
  /** 완료 · Enter. 앞뒤 공백을 뺀 이름 */
  onSubmit: (name: string) => void;
  /** Esc · 바깥 클릭. 변경 없이 닫기 (어떻게 닫혔는지 알려줘요) */
  onCancel: (reason: 'escape' | 'outside') => void;
  /** 단계 삭제 */
  onDelete: () => void;
};

/**
 * "시작하기" 결과 화면의 단계 이름 편집 팝오버. 막대를 누르면 막대 바로 아래(모자라면 위)에 떠요.
 * 시작하기 팝업(Popup) 패널 안에 portal로 붙어서 팝업 밖으로 나가지 않고, 하단 버튼 영역보다 위에 그려져요.
 * 열려 있는 동안 포커스는 팝오버 안에서만 돌고, Esc는 팝오버만 닫아요 (Popup까지 가지 않게 막아요).
 */
export function MilestoneNamePopover({ anchor, initialName, onSubmit, onCancel, onDelete }: MilestoneNamePopoverProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(initialName);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const container = anchor.closest<HTMLElement>('[role="dialog"]') ?? document.body;
  const trimmed = name.trim();

  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  /* ── 위치: 막대 왼쪽 끝에 맞춰 바로 아래(모자라면 위), 팝업 안으로 ── */
  useLayoutEffect(() => {
    const place = () => {
      const box = rootRef.current;
      if (!box) return;
      const c = container.getBoundingClientRect();
      const a = anchor.getBoundingClientRect();
      const height = box.offsetHeight;
      const below = a.bottom + GAP - c.top;
      const above = a.top - GAP - height - c.top;
      const top =
        below + height <= c.height - EDGE ? below : above >= EDGE ? above : Math.max(EDGE, c.height - EDGE - height);
      const left = Math.min(Math.max(a.left - c.left, EDGE), c.width - EDGE - WIDTH);
      setPosition((p) => (p && p.top === top && p.left === left ? p : { top, left }));
    };
    place();
    // 마일스톤 영역 가로 스크롤 · 팝업 세로 스크롤 · 창 크기
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [anchor, container]);

  /* ── 처음 자리 잡으면 입력칸에 포커스 + 이름 전체 선택 (위치가 다시 바뀌어도 한 번만) ── */
  const focusedRef = useRef(false);
  useEffect(() => {
    if (!position || focusedRef.current) return;
    focusedRef.current = true;
    inputRef.current?.focus({ preventScroll: true });
    inputRef.current?.select();
  }, [position]);

  /* ── 바깥 클릭: 변경 없이 닫기 (다른 막대를 눌러도 먼저 이 팝오버만 닫혀요) ── */
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current?.contains(e.target as Node)) return;
      onCancelRef.current('outside');
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      // 팝오버만 닫고 시작하기 팝업(Popup의 document keydown)까지 가지 않게
      e.preventDefault();
      e.stopPropagation();
      onCancel('escape');
      return;
    }
    if (e.key === 'Tab') {
      // 포커스는 팝오버 안에서만 (Popup의 포커스 가두기보다 먼저 처리)
      e.stopPropagation();
      const items = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('input, button:not([disabled])') ?? []);
      if (!items.length) return;
      e.preventDefault();
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : i === items.length - 1 ? 0 : i + 1;
      items[next].focus();
    }
  };

  return createPortal(
    <div
      ref={rootRef}
      className={styles.popover}
      role="dialog"
      aria-label="단계 이름 편집"
      style={position ? { top: position.top, left: position.left } : { visibility: 'hidden' }}
      onKeyDown={onKeyDown}
      // 막대 · 마일스톤 영역 끌기로 번지지 않게
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className={styles.body}>
        <TextInputField
          ref={inputRef}
          label="단계 이름"
          placeholder="단계 이름을 입력하세요"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (trimmed) onSubmit(trimmed);
            }
          }}
        />
        <hr className={styles.divider} />
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.delete} onClick={onDelete}>
          단계 삭제
        </button>
        <Button variant="neutral-solid" disabled={!trimmed} onClick={() => onSubmit(trimmed)}>
          완료
        </Button>
      </div>
    </div>,
    container,
  );
}

export default MilestoneNamePopover;
