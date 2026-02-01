'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Video, Upload, Loader2, Check, X } from 'lucide-react';

interface ProofUploaderProps {
  onSubmit: (videoUrl: string) => Promise<void>;
  disabled?: boolean;
}

export function ProofUploader({ onSubmit, disabled }: ProofUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('video/')) {
      setError('Please select a video file');
      return;
    }

    // Validate file size (50MB max for videos)
    if (file.size > 50 * 1024 * 1024) {
      setError('Video must be less than 50MB');
      return;
    }

    setError(null);

    // Create preview and check duration
    const videoUrl = URL.createObjectURL(file);
    setPreview(videoUrl);

    // Check video duration
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = async () => {
      URL.revokeObjectURL(video.src);
      const duration = video.duration;
      setVideoDuration(duration);

      if (duration > 10) {
        setError('Video must be 10 seconds or less');
        setPreview(null);
        return;
      }

      // Duration is valid, proceed with upload
      setUploading(true);

      try {
        // Upload to Cloudinary (video endpoint)
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_PRESET || 'cca_squirt_tag');
        formData.append('resource_type', 'video');

        const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`,
          {
            method: 'POST',
            body: formData,
          }
        );

        if (!response.ok) {
          throw new Error('Upload failed');
        }

        const data = await response.json();
        setUploadedUrl(data.secure_url);
      } catch (err) {
        console.error('Upload error:', err);
        setError('Failed to upload video. Please try again.');
        setPreview(null);
      } finally {
        setUploading(false);
      }
    };
    video.src = videoUrl;
  };

  const handleSubmit = async () => {
    if (!uploadedUrl) return;

    setSubmitting(true);
    setError(null);

    try {
      await onSubmit(uploadedUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit tag');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClear = () => {
    setPreview(null);
    setUploadedUrl(null);
    setError(null);
    setVideoDuration(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Video className="h-5 w-5" />
          Report Tag
        </CardTitle>
        <CardDescription>
          Upload a video proof (10 seconds max) for admin approval
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          capture="environment"
          onChange={handleFileSelect}
          className="hidden"
          id="proof-upload"
          disabled={disabled || uploading || submitting}
        />

        {!preview ? (
          <label
            htmlFor="proof-upload"
            className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors ${
              disabled ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {uploading ? (
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            ) : (
              <>
                <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground">
                  Tap to record or upload a video
                </span>
                <span className="text-xs text-muted-foreground mt-1">
                  Maximum 10 seconds
                </span>
              </>
            )}
          </label>
        ) : (
          <div className="relative">
            <div className="relative w-full rounded-lg overflow-hidden bg-black">
              <video
                ref={videoRef}
                src={preview}
                className="w-full h-48 object-contain"
                controls
                playsInline
              />
              {uploading && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-white mx-auto" />
                    <span className="text-white text-sm mt-2 block">Uploading...</span>
                  </div>
                </div>
              )}
            </div>
            {!submitting && !uploading && (
              <Button
                variant="destructive"
                size="icon"
                className="absolute top-2 right-2 h-8 w-8"
                onClick={handleClear}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
            {videoDuration && (
              <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                {videoDuration.toFixed(1)}s
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
            {error}
          </div>
        )}

        {uploadedUrl && (
          <Button
            className="w-full h-12 text-base font-medium"
            onClick={handleSubmit}
            disabled={submitting || disabled}
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Check className="mr-2 h-4 w-4" />
                Submit for Approval
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
