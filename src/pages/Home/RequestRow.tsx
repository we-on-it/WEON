import { Avatar } from '../../components/Avatar/Avatar';
import type { RequestItem } from './homeData';
import styles from './RequestRow.module.css';

export type RequestRowProps = {
  request: RequestItem;
};

/**
 * 나에게 온 요청 한 줄. Avatar(medium) + 문구.
 * 보낸 사람이 있으면 그 사람, 없으면 팀 첫 글자를 프로젝트 색(팀 배지와 같은 accent)으로 보여주고,
 * 안 읽은 요청은 알림 점(dot)을 켜요.
 */
export function RequestRow({ request }: RequestRowProps) {
  const { sender, team } = request;
  // 보낸 사람을 못 찾아 팀 첫 글자를 보여줄 때만 프로젝트 색을 입혀요
  const teamAccent = !sender && team ? team.accent : undefined;
  return (
    <div className={styles.row}>
      {/* 문구에 누가 보냈는지 적혀 있어 아바타는 스크린리더에서 숨겨요 */}
      <Avatar
        size="medium"
        initial={(sender?.name ?? team?.name ?? '?').charAt(0)}
        src={sender?.avatarUrl ?? undefined}
        dot={!request.read}
        className={teamAccent ? styles.teamAvatar : undefined}
        data-accent={teamAccent}
        aria-hidden
      />
      <span className={styles.message} title={request.message}>
        {request.message}
      </span>
    </div>
  );
}

export default RequestRow;
