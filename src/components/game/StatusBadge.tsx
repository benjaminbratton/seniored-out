'use client';

import { Badge } from '@/components/ui/badge';
import type { PlayerStatus } from '@/lib/sheets';

const statusConfig: Record<PlayerStatus, { label: string; className: string }> = {
  ALIVE: {
    label: 'ALIVE',
    className: 'bg-green-500/20 text-green-400 border-green-500/30',
  },
  PENDING: {
    label: 'PENDING',
    className: 'bg-amber-500/20 text-amber-400 border-amber-500/30 animate-pulse',
  },
  TAGGED: {
    label: 'TAGGED',
    className: 'bg-red-500/20 text-red-400 border-red-500/30',
  },
  ELIMINATED: {
    label: 'ELIMINATED',
    className: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  },
  DISPUTED: {
    label: 'DISPUTED',
    className: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  },
  IDLE: {
    label: 'IDLE',
    className: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  },
};

export function StatusBadge({ status }: { status: PlayerStatus }) {
  const config = statusConfig[status];

  return (
    <Badge variant="outline" className={`text-sm font-medium ${config.className}`}>
      {config.label}
    </Badge>
  );
}
