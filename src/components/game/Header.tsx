'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { StatusBadge } from './StatusBadge';
import { LogOut, Target, Loader2, Users } from 'lucide-react';
import type { PlayerStatus } from '@/lib/sheets';

interface HeaderProps {
  playerName: string;
  status: PlayerStatus;
}

export function Header({ playerName, status }: HeaderProps) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [aliveCount, setAliveCount] = useState<number | null>(null);

  useEffect(() => {
    const fetchAliveCount = async () => {
      try {
        const response = await fetch('/api/admin/pending');
        const data = await response.json();
        setAliveCount(data.aliveCount);
      } catch (error) {
        console.error('Error fetching alive count:', error);
      }
    };

    fetchAliveCount();
    // Refresh every 30 seconds
    const interval = setInterval(fetchAliveCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/');
      router.refresh();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border/50">
      <div className="container flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
            <Target className="w-4 h-4 text-primary" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium">{playerName}</span>
            <StatusBadge status={status} />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Alive Counter */}
          {aliveCount !== null && (
            <div className="flex items-center gap-1.5 bg-green-500/10 text-green-400 px-2.5 py-1 rounded-full text-sm">
              <Users className="h-3.5 w-3.5" />
              <span className="font-medium">{aliveCount}</span>
            </div>
          )}

          {/* Sign Out Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            disabled={loggingOut}
            className="h-9 px-3 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
          >
            {loggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </>
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}
