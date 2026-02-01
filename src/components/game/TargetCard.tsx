'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Crosshair, User } from 'lucide-react';

interface TargetCardProps {
  targetName: string;
  targetId: string;
}

export function TargetCard({ targetName, targetId }: TargetCardProps) {
  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Crosshair className="h-5 w-5 text-primary" />
          Your Target
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center">
            <User className="w-8 h-8 text-muted-foreground" />
          </div>
          <div>
            <p className="text-2xl font-bold">{targetName}</p>
            <p className="text-muted-foreground">ID: {targetId}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
