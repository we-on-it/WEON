import { Badge, type BadgeSize } from '../../components/Badge/Badge';
import { getTeam } from '../../mocks/queries';
import type { ID } from '../../mocks/types';
import { TEAM_BADGE } from '../MyTasks/tabs/HomeTab';

/** 팀 배지 (팀 accent → Badge 팀 타입은 나의 태스크 홈과 같은 매핑). 일정·할 일은 모두 팀 소속 */
export function TeamBadge({ teamId, size }: { teamId: ID; size: BadgeSize }) {
  const team = getTeam(teamId);
  if (!team) return null;
  return (
    <Badge size={size} type={TEAM_BADGE[team.accent]}>
      {team.name}
    </Badge>
  );
}
