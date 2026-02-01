'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ProofUploader } from '@/components/game/ProofUploader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock } from 'lucide-react';

export function HuntActions() {
  const router = useRouter();
  const [submitted, setSubmitted] = useState(false);

  const handleTagSubmit = async (videoUrl: string) => {
    const response = await fetch('/api/tag/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        proofVideoUrl: videoUrl,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to submit tag');
    }

    setSubmitted(true);

    // Redirect to waiting page after short delay
    setTimeout(() => {
      router.push('/game/waiting');
      router.refresh();
    }, 2000);
  };

  if (submitted) {
    return (
      <Card className="border-amber-500/30 bg-amber-500/5">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center mb-4">
            <Clock className="h-8 w-8 text-amber-400" />
          </div>
          <CardTitle className="text-xl">Tag Submitted!</CardTitle>
          <CardDescription className="text-base">
            Waiting for admin approval...
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center text-sm text-muted-foreground">
          You&apos;ll be notified when your tag is approved.
        </CardContent>
      </Card>
    );
  }

  return <ProofUploader onSubmit={handleTagSubmit} />;
}
