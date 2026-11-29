import { useState, type KeyboardEvent } from 'react';
import { Button } from '../../components/Button/Button';
import { CheckboxIcon, DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../../components/Dropdown/Dropdown';
import { FilterButton } from '../../components/FilterButton/FilterButton';
import { Icon } from '../../components/Icon/Icon';
import { TextInput } from '../../components/TextInput/TextInput';
import { CUSTOM_RULE_MAX_LENGTH, findRecommended, ruleSentence, type GroundRuleState } from './groundRules';
import styles from './GroundRuleList.module.css';

export type GroundRuleListProps = {
  rules: GroundRuleState[];
  /** 체크 · 선택값 · 직접 추가. 이전 목록을 받아 새 목록을 돌려주는 함수로 넘겨요 (useState setter 그대로) */
  onChange: (update: (prev: GroundRuleState[]) => GroundRuleState[]) => void;
  /** 직접 추가 입력칸 글 (null이면 입력칸 닫힘, "+ 직접 추가" 표시). [완료] 때 남은 글도 룰로 넣으려고 밖에서 들고 있어요 */
  draftText: string | null;
  onDraftTextChange: (text: string | null) => void;
  /** 리뷰용: 처음부터 이 룰의 드롭다운을 연 상태로 */
  defaultOpenMenuId?: string;
};

/**
 * 시작하기 02 그라운드 룰 목록. 추천 룰(체크 · 문장 중간 선택값) + 직접 추가.
 * 항목 아무 곳이나 누르면 체크 토글(드롭다운 버튼은 제외), 체크 안 된 룰에서 선택값을 바꾸면 자동으로 체크돼요.
 */
export function GroundRuleList({
  rules,
  onChange,
  draftText,
  onDraftTextChange,
  defaultOpenMenuId,
}: GroundRuleListProps) {
  const checkedCount = rules.filter((r) => r.checked).length;
  const adding = draftText !== null;
  /** 열린 드롭다운 (한 번에 하나) */
  const [openMenuId, setOpenMenuId] = useState<string | null>(defaultOpenMenuId ?? null);

  const toggle = (id: string) => onChange((prev) => prev.map((r) => (r.id === id ? { ...r, checked: !r.checked } : r)));

  /** 선택값 바꾸기. 체크 안 된 룰이면 같이 체크 */
  const choose = (id: string, value: string) =>
    onChange((prev) => prev.map((r) => (r.id === id && r.kind === 'recommended' ? { ...r, value, checked: true } : r)));

  const addCustom = (text: string) =>
    onChange((prev) => [...prev, { kind: 'custom', id: `custom-${Date.now()}`, checked: true, text }]);

  const onInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      const text = (draftText ?? '').trim();
      if (!text) {
        onDraftTextChange(null);
        return;
      }
      // 체크된 상태로 목록 끝(입력칸 위)에 추가, 입력칸은 비우고 열린 채로
      addCustom(text);
      onDraftTextChange('');
    } else if (e.key === 'Escape') {
      // 입력칸만 닫고 시작하기 팝업(Popup의 document keydown)까지 가지 않게
      e.preventDefault();
      e.stopPropagation();
      onDraftTextChange(null);
    }
  };

  return (
    <div
      className={styles.list}
      // 드롭다운 메뉴에서 Esc: 메뉴만 닫고 시작하기 팝업은 닫히지 않게 (메뉴는 body에 떠 있지만 이벤트는 여기로 올라와요)
      onKeyDown={(e) => {
        if (e.key === 'Escape' && (e.target as HTMLElement).closest('[role="menu"]')) e.stopPropagation();
      }}
    >
      <div className={styles.head}>
        <div className={styles.headLeft}>
          <span className={styles.title}>추천 규칙</span>
          {checkedCount === 0 && (
            <span className={styles.alert} role="alert">
              <Icon name="alert-triangle" size={16} />
              그라운드 룰을 최소 1개 선택해 주세요.
            </span>
          )}
        </div>
        <span className={styles.count} aria-live="polite">
          {checkedCount}개 선택
        </span>
      </div>

      <ul className={styles.items}>
        {rules.map((rule) => {
          const base = rule.kind === 'recommended' ? findRecommended(rule.id) : undefined;
          return (
            <li key={rule.id}>
              {/* label이라 항목 아무 곳이나 누르면 체크가 바뀌어요. 안의 드롭다운 버튼을 누를 땐 안 바뀌어요 */}
              <label className={[styles.item, rule.checked && styles.checked].filter(Boolean).join(' ')}>
                <input
                  type="checkbox"
                  className={styles.input}
                  checked={rule.checked}
                  onChange={() => toggle(rule.id)}
                  aria-label={ruleSentence(rule)}
                />
                <CheckboxIcon checked={rule.checked} size={24} className={styles.box} />
                <span className={styles.sentence}>
                  {rule.kind === 'custom' || !base?.options ? (
                    ruleSentence(rule)
                  ) : (
                    <>
                      {base.before}
                      <DropdownMenu
                        className={styles.menu}
                        open={openMenuId === rule.id}
                        onOpenChange={(open) => setOpenMenuId(open ? rule.id : null)}
                        trigger={
                          <FilterButton
                            type="neutral-ghost"
                            className={styles.choice}
                            aria-label={`${base.before.replace(/[\s,]+$/, '')} 선택값: ${rule.value}`}
                          >
                            {rule.value ?? ''}
                          </FilterButton>
                        }
                      >
                        <MenuRadioGroup value={rule.value ?? ''} onValueChange={(v) => choose(rule.id, v)}>
                          {base.options.map((o) => (
                            <MenuRadioItem key={o} value={o} label={o} />
                          ))}
                        </MenuRadioGroup>
                      </DropdownMenu>
                      {base.after}
                    </>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      {adding ? (
        <TextInput
          // 입력칸이 열리면 바로 포커스 (공용 TextInput은 ref를 받지 않아서 autoFocus로)
          autoFocus
          className={styles.addInput}
          placeholder="지킬 약속을 적어 주세요"
          aria-label="직접 추가할 그라운드 룰"
          showSuffix
          suffixText="Enter로 등록"
          maxLength={CUSTOM_RULE_MAX_LENGTH}
          value={draftText ?? ''}
          onChange={(e) => onDraftTextChange(e.target.value)}
          onKeyDown={onInputKeyDown}
          // 포커스가 빠지면: 비어 있으면 닫기 (글이 있으면 [완료] 때 넣으려고 그대로 둬요)
          onBlur={() => {
            if (!(draftText ?? '').trim()) onDraftTextChange(null);
          }}
        />
      ) : (
        <Button
          variant="neutral-weak"
          size="xsmall"
          icon="plus"
          className={styles.addButton}
          onClick={() => onDraftTextChange('')}
        >
          직접 추가
        </Button>
      )}
    </div>
  );
}

export default GroundRuleList;
