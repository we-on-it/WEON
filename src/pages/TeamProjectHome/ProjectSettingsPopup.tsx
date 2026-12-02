import { useEffect, useState } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { DropdownMenu, MenuItem } from '../../components/Dropdown/Dropdown';
import { Icon } from '../../components/Icon/Icon';
import { Popup } from '../../components/Popup/Popup';
import { Select, SelectItem } from '../../components/Select/Select';
import { TextInput } from '../../components/TextInput/TextInput';
import { TextInputField } from '../../components/TextInputField/TextInputField';
import { Checkbox } from '../Settings/controls';
import styles from './ProjectSettingsPopup.module.css';

export const PROJECT_SETTINGS_TABS = ['team', 'members', 'rules'] as const;
export type ProjectSettingsTab = (typeof PROJECT_SETTINGS_TABS)[number];
const TAB_LABEL: Record<ProjectSettingsTab, string> = { team: '팀 관리', members: '팀원 관리', rules: '그라운드 룰 변경' };

export type SettingsMember = { id: string; name: string; email?: string; avatarUrl?: string | null; role: 'leader' | 'member' };

export type ProjectSettingsPopupProps = {
  open: boolean;
  onClose: () => void;
  initialTab?: ProjectSettingsTab;
  /** 왼쪽 탭을 바꿨을 때 (주소 ?settings=… 에 남겨서 뒤로 가기로 다시 열 수 있게) */
  onTabChange?: (tab: ProjectSettingsTab) => void;
  projectName: string;
  /** 수업/소속 (팀 관리에서 고쳐요). 팀 홈 제목 아래 한 줄 소개 */
  projectCourse?: string;
  rules: string[];
  members: SettingsMember[];
  currentUserId: string;
  /** 팀 이름 저장 (onSaveInfo가 있으면 그걸 써요) */
  onRename?: (name: string) => void;
  /** 팀 이름 · 수업/소속 저장 */
  onSaveInfo?: (info: TeamInfoValues) => void;
  /** 그라운드 룰 저장 */
  onSaveRules?: (rules: string[]) => void;
  /** 팀원 프로필을 눌렀을 때: 팀 태스크 관리에서 그 사람 태스크만 보기 */
  onShowTasks?: (memberId: string) => void;
  onTransferLeader?: (memberId: string) => void;
  onRemoveMember?: (memberId: string) => void;
  /** 팀 나가기. 팀장이면 넘겨받을 팀원 id가 같이 와요 */
  onLeave?: (delegateId?: string) => void;
  onDeleteTeam: () => Promise<void>;
};

const NAME_MAX = 30;
const COURSE_MAX = 30;

export type TeamInfoValues = { name: string; course: string };

/** 탭에서 고친 게 있는지 팝업에 알려요. 탭이 사라지면 '없음'으로 돌려요 */
function useDirty(dirty: boolean, onChange: (dirty: boolean) => void) {
  useEffect(() => {
    onChange(dirty);
  }, [dirty, onChange]);
  useEffect(() => () => onChange(false), [onChange]);
}

/* ── 팀 관리 ─────────────────────────────────────────────────────── */

function TeamTab({ projectName, projectCourse = '', isLeader, onSave, onDelete, onDirtyChange }: {
  projectName: string;
  projectCourse?: string;
  isLeader: boolean;
  onSave?: (info: TeamInfoValues) => void;
  onDelete: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const initial = { name: projectName, course: projectCourse };
  const [draft, setDraft] = useState(initial);
  const next = { name: draft.name.trim(), course: draft.course.trim() };
  const error = !next.name ? '팀 이름을 입력해 주세요.' : undefined;
  const changed = next.name !== initial.name || next.course !== initial.course;
  useDirty(draft.name !== initial.name || draft.course !== initial.course, onDirtyChange);
  const set = (key: keyof TeamInfoValues) => (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [key]: e.target.value }));
  return (
    <form className={styles.pane} onSubmit={(e) => { e.preventDefault(); if (!error && changed) onSave?.(next); }}>
      <header className={styles.paneHead}>
        <h3>팀 관리</h3>
        <p>프로젝트의 기본 정보를 변경하고 팀을 관리하세요.</p>
      </header>
      <section className={styles.block}>
        <h4 className={styles.blockTitle}>프로젝트 정보</h4>
        <TextInputField
          label="팀 이름"
          value={draft.name}
          maxLength={NAME_MAX}
          onChange={set('name')}
          disabled={!isLeader}
          status={error ? 'error' : undefined}
          error={error}
          description={`팀원 모두에게 표시되는 이름이에요. 최대 ${NAME_MAX}자까지 입력할 수 있어요.`}
        />
        <TextInputField
          label="수업/소속"
          value={draft.course}
          maxLength={COURSE_MAX}
          onChange={set('course')}
          disabled={!isLeader}
          placeholder="예: UI프로젝트 (3-2)"
          description={`팀 이름 아래 설명으로 보여요. 최대 ${COURSE_MAX}자까지 입력할 수 있어요.`}
        />
      </section>
      <section className={[styles.block, styles.blockLine].join(' ')}>
        <div className={styles.row}>
          <div className={styles.rowText}>
            <h4 className={styles.blockTitle}>팀 삭제</h4>
            <p>프로젝트와 연결된 태스크, 자료, 공지가 모두 삭제돼요. 삭제한 프로젝트는 복구할 수 없어요.</p>
          </div>
          <Button variant="critical-solid" size="small" disabled={!isLeader} onClick={onDelete}>팀 삭제</Button>
        </div>
        <div className={styles.alert}>
          <strong>팀장만 삭제할 수 있어요.</strong>
          <span>삭제 전 확인 창에서 팀 이름을 한 번 더 입력해 주세요.</span>
        </div>
      </section>
      {isLeader && (
        <footer className={styles.footer}>
          <Button variant="neutral-outlined" size="medium" disabled={!changed} onClick={() => setDraft(initial)}>취소</Button>
          <Button type="submit" variant="neutral-solid" size="medium" disabled={!changed || Boolean(error)}>변경 저장</Button>
        </footer>
      )}
    </form>
  );
}

/* ── 팀원 관리 ───────────────────────────────────────────────────── */

function MembersTab({ members, currentUserId, onShowTasks, onTransfer, onRemove, onLeave }: {
  members: SettingsMember[];
  currentUserId: string;
  onShowTasks?: (id: string) => void;
  onTransfer: (m: SettingsMember) => void;
  onRemove: (m: SettingsMember) => void;
  onLeave: () => void;
}) {
  const isLeader = members.find((m) => m.id === currentUserId)?.role === 'leader';
  const sorted = [...members].sort((a, b) => (a.role === b.role ? 0 : a.role === 'leader' ? -1 : 1));
  return (
    <div className={styles.pane}>
      <header className={styles.paneHead}>
        <h3>팀원 관리</h3>
        <p>팀원 {members.length}명을 확인하고, 이름을 누르면 그 사람의 태스크를 볼 수 있어요.</p>
      </header>

      <section className={styles.block}>
        <h4 className={styles.blockTitle}>팀원</h4>
        <ul className={styles.members}>
          {sorted.map((m) => {
            const me = m.id === currentUserId;
            return (
              <li key={m.id} className={styles.member}>
                <button type="button" className={styles.memberMain} onClick={() => onShowTasks?.(m.id)} aria-label={`${m.name}의 태스크 보기`}>
                  <Avatar size="medium" initial={m.name[0]} src={m.avatarUrl ?? undefined} />
                  <span className={styles.memberText}>
                    <strong>{m.name}<span className={styles.memberRole}>{[me && '나', m.role === 'leader' ? '팀장' : '팀원'].filter(Boolean).join(' · ')}</span></strong>
                    {m.email && <span>{m.email}</span>}
                  </span>
                  <span className={styles.memberLink}>태스크 보기<Icon name="chevron-right" size={16} /></span>
                </button>
                {isLeader && !me && (
                  <DropdownMenu align="end" width={180} trigger={
                    <button type="button" className={styles.more} aria-label={`${m.name} 더보기`}><Icon name="more" size={20} /></button>
                  }>
                    <MenuItem label="팀장 넘기기" onSelect={() => onTransfer(m)} />
                    <MenuItem label="내보내기" className={styles.critical} onSelect={() => onRemove(m)} />
                  </DropdownMenu>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className={[styles.block, styles.blockLine].join(' ')}>
        <h4 className={styles.blockTitle}>초대 링크</h4>
        <p className={styles.blockDesc}>링크를 받은 사람은 이 프로젝트에 팀원으로 참여할 수 있어요.</p>
        <div className={styles.inviteRow}>
          <TextInput className={styles.inviteInput} value="" placeholder="초대 링크는 준비 중이에요" disabled aria-label="초대 링크" onChange={() => {}} />
          <Button variant="neutral-weak" size="small" icon="link" disabled>링크 복사</Button>
        </div>
      </section>

      <section className={[styles.block, styles.blockLine].join(' ')}>
        <div className={styles.row}>
          <div className={styles.rowText}>
            <h4 className={styles.blockTitle}>팀 나가기</h4>
            <p>{isLeader ? '팀장은 팀장 권한을 넘긴 뒤 나갈 수 있어요.' : '나가면 이 프로젝트에 다시 들어오려면 초대가 필요해요.'}</p>
          </div>
          <Button variant="critical-weak" size="small" onClick={onLeave} disabled={isLeader && members.length < 2}>팀 나가기</Button>
        </div>
      </section>
    </div>
  );
}

/* ── 그라운드 룰 변경 ─────────────────────────────────────────────── */

type RuleDraft = { key: string; text: string };
const toDrafts = (rules: string[]): RuleDraft[] => rules.map((text) => ({ key: crypto.randomUUID(), text }));

function RulesTab({ rules, onSave, onDirtyChange }: { rules: string[]; onSave?: (rules: string[]) => void; onDirtyChange: (dirty: boolean) => void }) {
  const [drafts, setDrafts] = useState(() => toDrafts(rules));
  useDirty(drafts.map((d) => d.text).join('\n') !== rules.join('\n'), onDirtyChange);
  const cleaned = drafts.map((d) => d.text.trim()).filter(Boolean);
  const changed = cleaned.join('\n') !== rules.join('\n');
  const edit = (key: string, text: string) => setDrafts((list) => list.map((d) => (d.key === key ? { ...d, text } : d)));
  return (
    <form className={styles.pane} onSubmit={(e) => { e.preventDefault(); if (changed) onSave?.(cleaned); }}>
      <header className={styles.paneHead}>
        <h3>그라운드 룰 변경</h3>
        <p>팀이 함께 지킬 약속을 수정하고 공유하세요.</p>
      </header>
      <section className={styles.block}>
        {drafts.length === 0 && <p className={styles.emptyRules}>아직 정한 그라운드 룰이 없어요. 아래에서 추가해 보세요.</p>}
        <ul className={styles.rules}>
          {drafts.map((d, i) => (
            <li key={d.key} className={styles.ruleRow}>
              <TextInput
                className={styles.ruleInput}
                value={d.text}
                maxLength={60}
                placeholder="예: 회의 5분 전 전원 착석하기"
                aria-label={`그라운드 룰 ${i + 1}`}
                onChange={(e) => edit(d.key, e.target.value)}
              />
              <Button variant="critical-weak" size="small" onClick={() => setDrafts((list) => list.filter((x) => x.key !== d.key))} aria-label={`그라운드 룰 ${i + 1} 삭제`}>
                삭제
              </Button>
            </li>
          ))}
        </ul>
        <Button variant="neutral-weak" size="medium" icon="plus" iconPosition="end" className={styles.addRule}
          onClick={() => setDrafts((list) => [...list, { key: crypto.randomUUID(), text: '' }])}>
          규칙 추가
        </Button>
        <div className={[styles.alert, styles.alertBrand].join(' ')}>
          <strong>변경 내용은 팀원 모두에게 알려요</strong>
          <span>저장하면 새 규칙을 적용하고, 바뀐 내용을 알림으로 전달해요.</span>
        </div>
      </section>
      <footer className={styles.footer}>
        <Button variant="neutral-outlined" size="medium" disabled={!changed} onClick={() => setDrafts(toDrafts(rules))}>취소</Button>
        <Button type="submit" variant="neutral-solid" size="medium" disabled={!changed}>변경 저장</Button>
      </footer>
    </form>
  );
}

/* ── 확인 팝업들 ─────────────────────────────────────────────────── */

type Confirm =
  | { kind: 'transfer'; member: SettingsMember }
  | { kind: 'remove'; member: SettingsMember }
  | { kind: 'leave' }
  | { kind: 'delete' };

function LeavePopup({ projectName, members, currentUserId, onClose, onLeave }: {
  projectName: string;
  members: SettingsMember[];
  currentUserId: string;
  onClose: () => void;
  onLeave: (delegateId?: string) => void;
}) {
  const isLeader = members.find((m) => m.id === currentUserId)?.role === 'leader';
  const others = members.filter((m) => m.id !== currentUserId);
  const [delegate, setDelegate] = useState<string>();
  const delegatee = others.find((m) => m.id === delegate);
  const [agreed, setAgreed] = useState(false);
  const ready = agreed && (!isLeader || Boolean(delegate));
  return (
    <Popup open onClose={onClose} title={`${projectName} 팀에서 나갈까요?`} actions={<>
      <Button variant="neutral-outlined" size="medium" onClick={onClose}>취소</Button>
      <Button variant="critical-solid" size="medium" disabled={!ready} onClick={() => onLeave(isLeader ? delegate : undefined)}>
        {isLeader ? '위임하고 나가기' : '나가기'}
      </Button>
    </>}>
      <div className={styles.confirm}>
        <p className={styles.confirmDesc}>팀에서 나가면 프로젝트에 접근할 수 없어요.<br />기존에 작성한 태스크와 자료는 팀에 남아요.</p>
        {isLeader && (
          <label className={styles.field}>
            <span>팀장 권한을 넘겨받을 팀원</span>
            <Select value={delegate} onValueChange={setDelegate} placeholder="팀원을 골라 주세요" aria-label="팀장 권한을 넘겨받을 팀원"
              leading={delegatee && <Avatar size="small" initial={delegatee.name.charAt(0)} src={delegatee.avatarUrl ?? undefined} />}>
              {others.map((m) => <SelectItem key={m.id} value={m.id}
                leading={<Avatar size="small" initial={m.name.charAt(0)} src={m.avatarUrl ?? undefined} />}>{m.name}</SelectItem>)}
            </Select>
          </label>
        )}
        <ul className={styles.notes}>
          <li>{projectName}의 태스크 · 일정 · 자료를 더 볼 수 없어요</li>
          <li>내가 맡은 태스크는 '담당자 없음'으로 바뀌어요</li>
          <li>작성한 공지 · 댓글 · 결과물은 팀에 그대로 남아요</li>
        </ul>
        <label className={styles.agree}>
          <Checkbox checked={agreed} onCheckedChange={setAgreed} label="안내 내용을 확인했고, 팀에서 나갈게요" />
          <span aria-hidden>안내 내용을 확인했고, 팀에서 나갈게요</span>
        </label>
      </div>
    </Popup>
  );
}

function DeletePopup({ projectName, onClose, onDelete }: { projectName: string; onClose: () => void; onDelete: () => Promise<void> }) {
  const [typed, setTyped] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function submit() {
    if (pending || typed.trim() !== projectName) return;
    setPending(true);
    setError('');
    try {
      await onDelete();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '팀을 삭제하지 못했어요. 다시 시도해 주세요.');
      setPending(false);
    }
  }
  return (
    <Popup open onClose={() => { if (!pending) onClose(); }} title={`${projectName} 팀을 삭제할까요?`} actions={<>
      <Button variant="neutral-outlined" size="medium" disabled={pending} onClick={onClose}>취소</Button>
      <Button variant="critical-solid" size="medium" disabled={pending || typed.trim() !== projectName} onClick={submit}>{pending ? '삭제 중…' : '삭제하기'}</Button>
    </>}>
      <div className={styles.confirm}>
        <p className={styles.confirmDesc}>태스크, 자료, 공지가 모두 삭제되고 되돌릴 수 없어요.</p>
        <TextInputField label={`확인을 위해 팀 이름 '${projectName}'을 입력해 주세요`} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={projectName} disabled={pending} />
        {error && <p role="alert" className={styles.confirmDesc}>{error}</p>}
      </div>
    </Popup>
  );
}

/**
 * 프로젝트 설정 팝업 (Figma '팀 설정 popup' 1139:30918 · 1139:30994 · 1139:32231, 팀 나가기 1139:30401).
 * 왼쪽 메뉴: 팀 관리 · 팀원 관리 · 그라운드 룰 변경. 저장은 콜백으로만 알려요.
 */
export function ProjectSettingsPopup({
  open, onClose, initialTab = 'team', onTabChange, projectName, projectCourse, rules, members, currentUserId,
  onRename, onSaveInfo, onSaveRules, onShowTasks, onTransferLeader, onRemoveMember, onLeave, onDeleteTeam,
}: ProjectSettingsPopupProps) {
  const [tab, setTab] = useState<ProjectSettingsTab>(initialTab);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  // 팀 관리 · 그라운드 룰 탭에서 고친 게 없으면 dim을 눌러도 바로 닫혀요
  const [dirty, setDirty] = useState(false);
  useEffect(() => { if (open) setTab(initialTab); }, [open, initialTab]);
  const isLeader = members.find((m) => m.id === currentUserId)?.role === 'leader';

  return (
    <>
      <Popup open={open && confirm === null} onClose={onClose} className={styles.popup} closeOnDimClick={!dirty}
        title={<span className={styles.title}>프로젝트 설정</span>}>
        <div className={styles.body}>
          <nav className={styles.nav} aria-label="프로젝트 설정 메뉴">
            {PROJECT_SETTINGS_TABS.map((t) => (
              <button key={t} type="button" className={styles.navItem} aria-current={tab === t ? 'page' : undefined} onClick={() => { setTab(t); onTabChange?.(t); }}>
                {TAB_LABEL[t]}
              </button>
            ))}
          </nav>
          <div className={styles.slot}>
            {tab === 'team' && <TeamTab key={`${projectName}|${projectCourse ?? ''}`} projectName={projectName} projectCourse={projectCourse} isLeader={isLeader}
              onSave={onSaveInfo ?? (onRename && ((info) => onRename(info.name)))} onDelete={() => setConfirm({ kind: 'delete' })} onDirtyChange={setDirty} />}
            {tab === 'members' && <MembersTab members={members} currentUserId={currentUserId}
              // 팝업 닫기는 쓰는 쪽이 해요 (주소로 관리하면 화면 이동이 팝업을 닫아서, 뒤로 가기로 다시 열려요)
              onShowTasks={(id) => (onShowTasks ? onShowTasks(id) : onClose())}
              onTransfer={(member) => setConfirm({ kind: 'transfer', member })}
              onRemove={(member) => setConfirm({ kind: 'remove', member })}
              onLeave={() => setConfirm({ kind: 'leave' })} />}
            {tab === 'rules' && <RulesTab key={rules.join('\n')} rules={rules} onSave={onSaveRules} onDirtyChange={setDirty} />}
          </div>
        </div>
      </Popup>

      {open && confirm?.kind === 'transfer' && (
        <Popup open size="small" onClose={() => setConfirm(null)} title={`${confirm.member.name}님에게 팀장을 넘길까요?`} actions={<>
          <Button variant="neutral-outlined" size="medium" onClick={() => setConfirm(null)}>취소</Button>
          <Button variant="neutral-solid" size="medium" onClick={() => { onTransferLeader?.(confirm.member.id); setConfirm(null); }}>팀장 넘기기</Button>
        </>}>
          <p className={styles.confirmDesc}>넘기면 나는 팀원이 되고, 팀 이름 변경 · 팀원 내보내기 · 팀 삭제는 {confirm.member.name}님만 할 수 있어요.</p>
        </Popup>
      )}
      {open && confirm?.kind === 'remove' && (
        <Popup open size="small" onClose={() => setConfirm(null)} title={`${confirm.member.name}님을 내보낼까요?`} actions={<>
          <Button variant="neutral-outlined" size="medium" onClick={() => setConfirm(null)}>취소</Button>
          <Button variant="critical-solid" size="medium" onClick={() => { onRemoveMember?.(confirm.member.id); setConfirm(null); }}>내보내기</Button>
        </>}>
          <p className={styles.confirmDesc}>{confirm.member.name}님은 이 프로젝트에 접근할 수 없게 되고, 맡은 태스크는 '담당자 없음'으로 바뀌어요.</p>
        </Popup>
      )}
      {open && confirm?.kind === 'leave' && (
        <LeavePopup projectName={projectName} members={members} currentUserId={currentUserId} onClose={() => setConfirm(null)}
          onLeave={(delegateId) => { setConfirm(null); onClose(); onLeave?.(delegateId); }} />
      )}
      {open && confirm?.kind === 'delete' && (
        <DeletePopup projectName={projectName} onClose={() => setConfirm(null)} onDelete={async () => { await onDeleteTeam(); setConfirm(null); }} />
      )}
    </>
  );
}
