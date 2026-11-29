import { useState } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { Button } from '../../components/Button/Button';
import { TextInputField } from '../../components/TextInputField/TextInputField';
import { formatDot, type SettingsProfile } from './settingsData';
import styles from './Settings.module.css';

export type ProfileTabProps = {
  profile: SettingsProfile;
  /** 저장하기. 이름만 바뀔 수 있어요 */
  onSave?: (next: { name: string }) => void;
  onChangePhoto?: () => void;
  onChangePassword?: () => void;
};

/** Figma `설정 - 내 정보` (node 895:18345) 설정 카드 */
export function ProfileTab({ profile, onSave, onChangePhoto, onChangePassword }: ProfileTabProps) {
  const [name, setName] = useState(profile.name);
  const trimmed = name.trim();
  const error = trimmed ? undefined : '이름을 입력해 주세요.';

  return (
    <form
      className={styles.card}
      onSubmit={(e) => {
        e.preventDefault();
        if (!error) onSave?.({ name: trimmed });
      }}
    >
      <div className={styles.profile}>
        <Avatar size="large" initial={(trimmed || profile.name)[0]} src={profile.avatarUrl ?? undefined} />
        <div className={styles.profileText}>
          <strong>{trimmed || profile.name}</strong>
          <span>{profile.email}</span>
        </div>
        <Button variant="neutral-outlined" size="small" onClick={onChangePhoto}>
          프로필 변경하기
        </Button>
      </div>

      <div className={styles.fields}>
        <TextInputField
          label="이름"
          value={name}
          onChange={(e) => setName(e.target.value)}
          status={error ? 'error' : undefined}
          error={error}
          description="팀원들에게 보이는 이름이에요."
          maxLength={20}
        />
        <TextInputField label="이메일" value="" placeholder={profile.email} disabled description="이메일은 바꿀 수 없어요." />
      </div>

      {profile.passwordChangedAt && (
        <div className={[styles.row, styles.rowLine].join(' ')}>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>비밀번호</span>
            <span className={styles.rowDesc}>마지막 변경 {formatDot(profile.passwordChangedAt)}</span>
          </div>
          <Button variant="neutral-outlined" size="small" onClick={onChangePassword}>
            변경하기
          </Button>
        </div>
      )}

      <div className={styles.footer}>
        <Button type="submit" variant="neutral-solid" size="small" disabled={Boolean(error)}>
          저장하기
        </Button>
      </div>
    </form>
  );
}
