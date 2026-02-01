'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Check, X, RefreshCw, Shield, Loader2, Target, UserPlus } from 'lucide-react';

interface PendingTag {
  targetId: string;
  targetName: string;
  taggerId: string;
  taggerName: string;
  proofVideoUrl: string;
}

interface IdlePlayer {
  studentId: string;
  name: string;
}

interface AvailableTarget {
  studentId: string;
  name: string;
}

export default function AdminPage() {
  const [pendingTags, setPendingTags] = useState<PendingTag[]>([]);
  const [aliveCount, setAliveCount] = useState<number>(0);
  const [idlePlayers, setIdlePlayers] = useState<IdlePlayer[]>([]);
  const [availableTargets, setAvailableTargets] = useState<Record<string, AvailableTarget[]>>({});
  const [selectedTargets, setSelectedTargets] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [assigning, setAssigning] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [pendingRes, idleRes] = await Promise.all([
        fetch('/api/admin/pending'),
        fetch('/api/admin/idle'),
      ]);

      const pendingData = await pendingRes.json();
      const idleData = await idleRes.json();

      setPendingTags(pendingData.pendingTags || []);
      setAliveCount(pendingData.aliveCount || 0);
      setIdlePlayers(idleData.idlePlayers || []);

      // Fetch available targets for each idle player
      const idlePlayersList = idleData.idlePlayers || [];
      const targetsMap: Record<string, AvailableTarget[]> = {};

      for (const player of idlePlayersList) {
        const targetsRes = await fetch(`/api/admin/targets?excludePlayerId=${player.studentId}`);
        const targetsData = await targetsRes.json();
        targetsMap[player.studentId] = targetsData.availableTargets || [];
      }

      setAvailableTargets(targetsMap);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Poll every 10 seconds
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleApprove = async (targetId: string) => {
    setProcessing(targetId);
    try {
      const response = await fetch('/api/admin/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetId }),
      });

      if (response.ok) {
        await fetchData();
      }
    } catch (error) {
      console.error('Error approving tag:', error);
    } finally {
      setProcessing(null);
    }
  };

  const handleDeny = async (targetId: string) => {
    setProcessing(targetId);
    try {
      const response = await fetch('/api/admin/deny', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetId }),
      });

      if (response.ok) {
        await fetchData();
      }
    } catch (error) {
      console.error('Error denying tag:', error);
    } finally {
      setProcessing(null);
    }
  };

  const handleAssignTarget = async (playerId: string) => {
    const targetId = selectedTargets[playerId];
    if (!targetId) return;

    setAssigning(playerId);
    try {
      const response = await fetch('/api/admin/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, targetId }),
      });

      if (response.ok) {
        // Clear selection and refresh
        setSelectedTargets((prev) => {
          const updated = { ...prev };
          delete updated[playerId];
          return updated;
        });
        await fetchData();
      }
    } catch (error) {
      console.error('Error assigning target:', error);
    } finally {
      setAssigning(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container flex items-center justify-between h-16 px-4">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">Admin Panel</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-green-500/10 text-green-400 px-3 py-1.5 rounded-full">
              <Users className="h-4 w-4" />
              <span className="font-medium">{aliveCount} Alive</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setLoading(true);
                fetchData();
              }}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container px-4 py-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Pending Tag Approvals
              {pendingTags.length > 0 && (
                <span className="bg-amber-500/20 text-amber-400 text-sm px-2 py-0.5 rounded-full">
                  {pendingTags.length}
                </span>
              )}
            </CardTitle>
            <CardDescription>
              Review video proof and approve or deny tags
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : pendingTags.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Check className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No pending tags to review</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingTags.map((tag) => (
                  <div
                    key={tag.targetId}
                    className="border border-border rounded-lg p-4 space-y-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">
                          <span className="text-primary">{tag.taggerName}</span>
                          {' tagged '}
                          <span className="text-amber-400">{tag.targetName}</span>
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Target ID: {tag.targetId}
                        </p>
                      </div>
                    </div>

                    {/* Video Player */}
                    {tag.proofVideoUrl ? (
                      <div className="bg-black rounded-lg overflow-hidden">
                        <video
                          src={tag.proofVideoUrl}
                          className="w-full max-h-64 object-contain"
                          controls
                          playsInline
                        />
                      </div>
                    ) : (
                      <div className="bg-muted/50 rounded-lg p-8 text-center text-muted-foreground">
                        No video proof available
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                      <Button
                        className="flex-1 bg-green-600 hover:bg-green-700"
                        onClick={() => handleApprove(tag.targetId)}
                        disabled={processing === tag.targetId}
                      >
                        {processing === tag.targetId ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4 mr-2" />
                        )}
                        Approve
                      </Button>
                      <Button
                        variant="destructive"
                        className="flex-1"
                        onClick={() => handleDeny(tag.targetId)}
                        disabled={processing === tag.targetId}
                      >
                        {processing === tag.targetId ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <X className="h-4 w-4 mr-2" />
                        )}
                        Deny
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Target Assignment Section */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Target Assignment
              {idlePlayers.length > 0 && (
                <span className="bg-blue-500/20 text-blue-400 text-sm px-2 py-0.5 rounded-full">
                  {idlePlayers.length}
                </span>
              )}
            </CardTitle>
            <CardDescription>
              Assign new targets to players who are waiting (IDLE status)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : idlePlayers.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <UserPlus className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No players waiting for target assignment</p>
              </div>
            ) : (
              <div className="space-y-4">
                {idlePlayers.map((player) => (
                  <div
                    key={player.studentId}
                    className="border border-border rounded-lg p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-primary">{player.name}</p>
                        <p className="text-sm text-muted-foreground">
                          ID: {player.studentId} • Status: IDLE
                        </p>
                      </div>
                      <span className="bg-blue-500/20 text-blue-400 text-xs px-2 py-1 rounded-full">
                        Waiting
                      </span>
                    </div>

                    <div className="flex gap-3">
                      <select
                        className="flex-1 bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        value={selectedTargets[player.studentId] || ''}
                        onChange={(e) =>
                          setSelectedTargets((prev) => ({
                            ...prev,
                            [player.studentId]: e.target.value,
                          }))
                        }
                        disabled={assigning === player.studentId}
                      >
                        <option value="">Select a target...</option>
                        {(availableTargets[player.studentId] || []).map((target) => (
                          <option key={target.studentId} value={target.studentId}>
                            {target.name}
                          </option>
                        ))}
                      </select>

                      <Button
                        onClick={() => handleAssignTarget(player.studentId)}
                        disabled={
                          !selectedTargets[player.studentId] ||
                          assigning === player.studentId
                        }
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        {assigning === player.studentId ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <Target className="h-4 w-4 mr-2" />
                            Assign
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
