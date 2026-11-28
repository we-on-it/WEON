import { Badge, type BadgeSize } from '../../components/Badge/Badge';
import { getTeam } from '../../mocks/queries';
import type { ID } from '../../mocks/types';
import { TEAM_BADGE } from '../MyTasks/tabs/HomeTab';

/** 팀 배지 (팀 accent → Badge 팀 타입은 나의 태스크 홈과 같은 매핑). 개인 태스크·일정은 "개인" */
export function TeamBadge({ teamId, size }: { teamId: ID | null; size: BadgeSize }) {
  const team = teamId ? getTeam(teamId) : undefined;
  return (
    <Badge size={size} type={team ? TEAM_BADGE[team.accent] : 'neutral-weak'}>
      {team?.name ?? '개인'}
    </Badge>
  );
}
