import { redirect } from 'next/navigation';
import { verifySession } from '@/lib/auth';
import { getPlayerById } from '@/lib/sheets';
import { Header } from '@/components/game/Header';
import { TargetCard } from '@/components/game/TargetCard';
import { HuntActions } from './HuntActions';

export default async function HuntPage() {
  const session = await verifySession();

  if (!session) {
    redirect('/');
  }

  const player = await getPlayerById(session.studentId);

  if (!player) {
    redirect('/');
  }

  // Redirect if not ALIVE
  if (player.status !== 'ALIVE') {
    redirect('/game');
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header playerName={player.name} status={player.status} />
      <main className="flex-1 container px-4 py-6 space-y-6">
        {player.targetId && player.targetName ? (
          <>
            <TargetCard targetName={player.targetName} targetId={player.targetId} />
            <HuntActions />
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-xl text-muted-foreground">
              No target assigned. Contact the admin.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
