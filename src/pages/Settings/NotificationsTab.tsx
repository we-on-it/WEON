import { useState } from 'react';
import { Button } from '../../components/Button/Button';
import { Chip } from '../../components/Chip/Chip';
import { DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../../components/Dropdown/Dropdown';
import { FilterButton } from '../../components/FilterButton/FilterButton';
import { Icon } from '../../components/Icon/Icon';
import { Checkbox, Toggle } from './controls';
import {
  BADGE_MODE_INFO,
  BADGE_MODES,
  DND_HOURS,
  NOTIFY_CHANNEL_LABEL,
  NOTIFY_CHANNELS,
  NOTIFY_KIND_INFO,
  NOTIFY_KINDS,
  REMIND_TIMING_LABEL,
  REMIND_TIMINGS,
  type BadgeMode,
  type NotificationPrefs,
  type NotifyChannel,
  type NotifyKind,
} from './settingsData';
import styles from './Settings.module.css';

export type NotificationsTabProps = {
  prefs: NotificationPrefs;
  onSave?: (next: NotificationPrefs) => void;
};

function TimeSelect({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <DropdownMenu
      width={146}
      className={styles.timeMenu}
      trigger={
        <FilterButton type="neutral-ghost" aria-label={`${label} ${value}`}>
          {value}
        </FilterButton>
      }
    >
      <MenuRadioGroup value={value} onValueChange={onChange}>
        {DND_HOURS.map((h) => (
          <MenuRadioItem key={h} value={h} label={h} />
        ))}
      </MenuRadioGroup>
    </DropdownMenu>
  );
}

/** Figma `설정 - 알림 설정` (node 895:18458) 설정 카드 */
export function NotificationsTab({ prefs, onSave }: NotificationsTabProps) {
  const [draft, setDraft] = useState(prefs);
  const set = (patch: Partial<NotificationPrefs>) => setDraft((d) => ({ ...d, ...patch }));

  const setChannel = (kind: NotifyKind, channel: NotifyChannel, on: boolean) =>
    setDraft((d) => ({ ...d, channels: { ...d.channels, [kind]: { ...d.channels[kind], [channel]: on } } }));

  // 리마인드는 PC·앱·이메일 중 하나 이상 켜져 있어야 해요. 마지막 하나는 끌 수 없어요
  const reminderOnCount = NOTIFY_CHANNELS.filter((c) => draft.channels.reminder[c]).length;

  const toggleTiming = (t: (typeof REMIND_TIMINGS)[number]) =>
    set({ remindAt: draft.remindAt.includes(t) ? draft.remindAt.filter((x) => x !== t) : [...draft.remindAt, t] });

  return (
    <form
      className={styles.card}
      onSubmit={(e) => {
        e.preventDefault();
        onSave?.(draft);
      }}
    >
      {/* 받는 방법 */}
      <section className={styles.group}>
        <header className={styles.groupHead}>
          <h2 className={styles.sectionTitle}>받는 방법</h2>
          <p>알림센터에는 모든 알림이 항상 남아요. 리마인드는 하나 이상 켜져 있어야 해요.</p>
        </header>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">알림 종류</th>
              <th scope="col">알림센터</th>
              {NOTIFY_CHANNELS.map((c) => (
                <th key={c} scope="col">
                  {NOTIFY_CHANNEL_LABEL[c]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {NOTIFY_KINDS.map((kind) => {
              const info = NOTIFY_KIND_INFO[kind];
              return (
                <tr key={kind}>
                  <th scope="row">
                    <span className={styles.kindTitle}>
                      {info.label}
                      {info.required && (
                        <span className={styles.required} aria-label="필수">
                          *
                        </span>
                      )}
                    </span>
                    <span className={styles.kindDesc}>{info.description}</span>
                  </th>
                  <td>
                    <span className={styles.lock} title="알림센터에는 항상 남아요">
                      <Icon name="lock" size={16} />
                      <span className={styles.srOnly}>알림센터: 항상 켜짐</span>
                    </span>
                  </td>
                  {NOTIFY_CHANNELS.map((c) => {
                    const on = draft.channels[kind][c];
                    const locked = kind === 'reminder' && on && reminderOnCount === 1;
                    return (
                      <td key={c}>
                        <Checkbox
                          checked={on}
                          disabled={locked}
                          title={locked ? '리마인드는 하나 이상 켜져 있어야 해요' : undefined}
                          onCheckedChange={(v) => setChannel(kind, c, v)}
                          label={`${info.label} ${NOTIFY_CHANNEL_LABEL[c]}`}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* 표시 방식 */}
      <section className={styles.group}>
        <h2 className={styles.sectionTitle}>표시 방식</h2>
        <div className={[styles.row, styles.rowLine].join(' ')}>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>알림 벨 배지</span>
            <span className={styles.rowDesc}>안 읽은 알림을 사이드바 알림 옆에 표시해요.</span>
          </div>
          <DropdownMenu align="end" width="max-content" trigger={<FilterButton aria-label="알림 벨 배지">{BADGE_MODE_INFO[draft.badge].label}</FilterButton>}>
            <MenuRadioGroup value={draft.badge} onValueChange={(v) => set({ badge: v as BadgeMode })}>
              {BADGE_MODES.map((m) => (
                <MenuRadioItem key={m} value={m} label={BADGE_MODE_INFO[m].label} description={BADGE_MODE_INFO[m].description} />
              ))}
            </MenuRadioGroup>
          </DropdownMenu>
        </div>
        <label className={[styles.row, styles.rowLine, styles.rowClickable].join(' ')}>
          <span className={styles.rowText}>
            <span className={styles.rowTitle}>새 알림 토스트</span>
            <span className={styles.rowDesc}>새 알림이 오면 화면 오른쪽 아래에 잠깐 띄워요.</span>
          </span>
          <Checkbox checked={draft.toast} onCheckedChange={(v) => set({ toast: v })} label="새 알림 토스트" />
        </label>
      </section>

      {/* 사운드 */}
      <section className={styles.group}>
        <header className={styles.groupHead}>
          <h2 className={styles.sectionTitle}>사운드</h2>
          <p>PC 푸시의 소리는 컴퓨터의 알림 설정을 따라요.</p>
        </header>
        <label className={[styles.row, styles.rowLine, styles.rowClickable].join(' ')}>
          <span className={styles.rowText}>
            <span className={styles.rowTitle}>알림 사운드</span>
          </span>
          <Checkbox checked={draft.sound} onCheckedChange={(v) => set({ sound: v })} label="알림 사운드" />
        </label>
      </section>

      {/* 리마인드 시점 · 방해 금지 */}
      <section className={styles.group}>
        <h2 className={styles.sectionTitle}>리마인드 시점 · 방해 금지</h2>
        <div className={[styles.row, styles.rowLine].join(' ')}>
          <div className={styles.rowText}>
            <span className={styles.rowTitle} id="remind-at-title">
              리마인드 받을 시점
            </span>
            <span className={styles.rowDesc}>여러 개 고를 수 있어요.</span>
          </div>
          <div className={styles.chips} role="group" aria-labelledby="remind-at-title">
            {REMIND_TIMINGS.map((t) => (
              <Chip key={t} size="medium" selected={draft.remindAt.includes(t)} aria-pressed={draft.remindAt.includes(t)} onClick={() => toggleTiming(t)}>
                {REMIND_TIMING_LABEL[t]}
              </Chip>
            ))}
          </div>
        </div>
        <div className={[styles.rowStack, styles.rowLine].join(' ')}>
          <div className={styles.row}>
            <div className={styles.rowText}>
              <span className={styles.rowTitle}>방해 금지 시간</span>
              <span className={styles.rowDesc}>이 시간엔 소리 · 푸시 없이 알림센터에만 쌓여요.</span>
            </div>
            <Toggle checked={draft.dnd.on} onCheckedChange={(on) => set({ dnd: { ...draft.dnd, on } })} label="방해 금지 시간" />
          </div>
          {draft.dnd.on && (
            <div className={styles.timeRange}>
              <TimeSelect label="시작" value={draft.dnd.start} onChange={(start) => set({ dnd: { ...draft.dnd, start } })} />
              <span className={styles.tilde} aria-hidden />
              <TimeSelect label="끝" value={draft.dnd.end} onChange={(end) => set({ dnd: { ...draft.dnd, end } })} />
            </div>
          )}
        </div>
      </section>

      <div className={styles.footer}>
        <Button type="submit" variant="neutral-solid" size="small">
          저장하기
        </Button>
      </div>
    </form>
  );
}
