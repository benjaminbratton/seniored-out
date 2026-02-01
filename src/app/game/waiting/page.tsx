import { redirect } from 'next/navigation';
import { verifySession } from '@/lib/auth';
import { getPlayerById } from '@/lib/sheets';
import { Header } from '@/components/game/Header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, Trophy } from 'lucide-react';

export default async function WaitingPage() {
  const session = await verifySession();

  if (!session) {
    redirect('/');
  }

  const player = await getPlayerById(session.studentId);

  if (!player) {
    redirect('/');
  }

  // Redirect if not IDLE
  if (player.status !== 'IDLE') {
    redirect('/game');
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-blue-950/20 to-background">
      <Header playerName={player.name} status={player.status} />
      <main className="flex-1 container px-4 py-6 flex items-center justify-center">
        <Card className="border-blue-500/30 bg-blue-500/5 max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto w-20 h-20 bg-blue-500/20 rounded-full flex items-center justify-center mb-4">
              <Trophy className="h-10 w-10 text-blue-400" />
            </div>
            <CardTitle className="text-2xl text-blue-400">Target Eliminated!</CardTitle>
            <CardDescription className="text-lg">
              Great job on eliminating your target
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-6">
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <Clock className="h-5 w-5" />
              <span>Waiting for Admin Assignment</span>
            </div>
            <p className="text-sm text-muted-foreground">
              The admin will assign you a new target soon. Check back later or wait for notification.
            </p>
            <div className="pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground">
                This page will automatically update when you receive a new target.
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
      <WaitingPoller />
    </div>
  );
}

function WaitingPoller() {
  return <WaitingPollerClient />;
}

import { WaitingPollerClient } from './WaitingPollerClient';
