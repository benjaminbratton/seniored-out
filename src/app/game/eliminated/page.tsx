import { redirect } from 'next/navigation';
import { verifySession } from '@/lib/auth';
import { getPlayerById, getTaggerInfo } from '@/lib/sheets';
import { Header } from '@/components/game/Header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skull } from 'lucide-react';

export default async function EliminatedPage() {
  const session = await verifySession();

  if (!session) {
    redirect('/');
  }

  const player = await getPlayerById(session.studentId);

  if (!player) {
    redirect('/');
  }

  // Redirect if not ELIMINATED
  if (player.status !== 'ELIMINATED') {
    redirect('/game');
  }

  // Get tagger info
  let taggerName = 'Unknown';
  if (player.taggedById) {
    const taggerInfo = await getTaggerInfo(player.taggedById);
    taggerName = taggerInfo?.name || 'Unknown';
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-red-950/20 to-background">
      <Header playerName={player.name} status={player.status} />
      <main className="flex-1 container px-4 py-6 flex items-center justify-center">
        <Card className="border-red-500/30 bg-red-500/5 max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-4">
              <Skull className="h-10 w-10 text-red-400" />
            </div>
            <CardTitle className="text-3xl text-red-400">ELIMINATED</CardTitle>
            <CardDescription className="text-lg">
              You were eliminated by {taggerName}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-muted-foreground">
              Better luck next time! Thanks for playing.
            </p>
            <div className="pt-4 border-t border-border">
              <p className="text-sm text-muted-foreground">
                Want to see how others are doing? Ask your admin about the leaderboard.
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
