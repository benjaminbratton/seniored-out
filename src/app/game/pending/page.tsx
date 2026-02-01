import { redirect } from 'next/navigation';
import { verifySession } from '@/lib/auth';
import { getPlayerById, getTaggerInfo } from '@/lib/sheets';
import { Header } from '@/components/game/Header';
import { PendingConfirmation } from '@/components/game/PendingConfirmation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';

export default async function PendingPage() {
  const session = await verifySession();

  if (!session) {
    redirect('/');
  }

  const player = await getPlayerById(session.studentId);

  if (!player) {
    redirect('/');
  }

  // Redirect if not PENDING or DISPUTED
  if (player.status !== 'PENDING' && player.status !== 'DISPUTED') {
    redirect('/game');
  }

  // Get tagger info
  let taggerName = 'Unknown';
  let proofImage = '';

  if (player.taggedById) {
    const taggerInfo = await getTaggerInfo(player.taggedById);
    taggerName = taggerInfo?.name || 'Unknown';

    // Get proof image from tagger
    const tagger = await getPlayerById(player.taggedById);
    proofImage = tagger?.proofImage || '';
  }

  // If DISPUTED, show different UI
  if (player.status === 'DISPUTED') {
    return (
      <div className="min-h-screen flex flex-col">
        <Header playerName={player.name} status={player.status} />
        <main className="flex-1 container px-4 py-6 flex items-center justify-center">
          <Card className="border-purple-500/30 bg-purple-500/5 max-w-md w-full">
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="h-8 w-8 text-purple-400" />
              </div>
              <CardTitle className="text-2xl">Tag Disputed</CardTitle>
              <CardDescription className="text-base">
                You have disputed a tag from {taggerName}. An admin will investigate and make a decision.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center text-muted-foreground">
              Please wait for the admin to resolve this dispute.
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header playerName={player.name} status={player.status} />
      <main className="flex-1 container px-4 py-6 flex items-center justify-center">
        <div className="max-w-md w-full">
          <PendingConfirmation proofImage={proofImage} taggerName={taggerName} />
        </div>
      </main>
    </div>
  );
}
