import { Badge, type BadgeSize } from '../../components/Badge/Badge';
import { getTeam } from '../../mocks/queries';
import type { ID } from '../../mocks/types';

/** 팀 배지 (색은 팀 accent 그대로 `team-{accent}`). 일정·할 일은 모두 팀 소속 */
export function TeamBadge({ teamId, size }: { teamId: ID; size: BadgeSize }) {
  const team = getTeam(teamId);
  if (!team) return null;
  return (
    <Badge size={size} type={`team-${team.accent}`}>
      {team.name}
    </Badge>
  );
}
