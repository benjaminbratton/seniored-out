'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AlertTriangle, Check, X, Loader2 } from 'lucide-react';
import Image from 'next/image';

interface PendingConfirmationProps {
  proofImage: string;
  taggerName: string;
}

export function PendingConfirmation({ proofImage, taggerName }: PendingConfirmationProps) {
  const router = useRouter();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showDenyDialog, setShowDenyDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/tag/confirm', { method: 'POST' });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to confirm tag');
      }

      router.push('/game/eliminated');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
      setShowConfirmDialog(false);
    }
  };

  const handleDeny = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/tag/deny', { method: 'POST' });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to deny tag');
      }

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
      setShowDenyDialog(false);
    }
  };

  return (
    <>
      <Card className="border-amber-500/30 bg-amber-500/5">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center mb-4">
            <AlertTriangle className="h-8 w-8 text-amber-400" />
          </div>
          <CardTitle className="text-2xl">Did You Get Tagged?</CardTitle>
          <CardDescription className="text-base">
            {taggerName} claims to have tagged you
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {proofImage && (
            <div className="relative w-full h-64 rounded-lg overflow-hidden border border-border">
              <Image
                src={proofImage}
                alt="Tag proof"
                fill
                className="object-cover"
              />
            </div>
          )}

          {error && (
            <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Button
              variant="destructive"
              className="h-14 text-base font-medium"
              onClick={() => setShowConfirmDialog(true)}
              disabled={loading}
            >
              <Check className="mr-2 h-5 w-5" />
              Confirm
            </Button>
            <Button
              variant="outline"
              className="h-14 text-base font-medium"
              onClick={() => setShowDenyDialog(true)}
              disabled={loading}
            >
              <X className="mr-2 h-5 w-5" />
              Deny
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Confirm Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Elimination</DialogTitle>
            <DialogDescription>
              Are you sure you want to confirm this tag? This will eliminate you from the game.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setShowConfirmDialog(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirm}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Confirming...
                </>
              ) : (
                'Yes, I was tagged'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deny Dialog */}
      <Dialog open={showDenyDialog} onOpenChange={setShowDenyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dispute This Tag</DialogTitle>
            <DialogDescription>
              Disputing a tag will notify the admin to investigate. If the tag is valid, you may face penalties. Only deny if you believe this tag is invalid.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setShowDenyDialog(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              variant="secondary"
              onClick={handleDeny}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Denying...
                </>
              ) : (
                'Dispute Tag'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
