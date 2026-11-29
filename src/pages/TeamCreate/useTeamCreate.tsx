import { useState } from 'react';
import { TeamCreateModal } from './TeamCreateModal';

/**
 * 사이드바 [+]로 여는 "새 팀 프로젝트" 모달.
 * `open`을 Sidebar의 onProjectCreate에 넘기고, `modal`을 화면 어딘가에 그려 주세요.
 * 다음 단계(마일스톤 · 그라운드룰)가 아직 없어서 [프로젝트 시작하기]도 지금은 닫기만 해요
 */
export function useTeamCreate() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return {
    open: () => setIsOpen(true),
    modal: <TeamCreateModal open={isOpen} onClose={close} onStart={close} />,
  };
}
