import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Link2, Loader2, X } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import type { Post } from '../../types';
import { Avatar } from '../ui/Avatar';

interface PostComposerProps {
  onSuccess?: (post: Post) => void;
  placeholder?: string;
  autoFocus?: boolean;
  compact?: boolean;
}

const MAX_CHARS = 500;

export function PostComposer({
  onSuccess,
  placeholder = "What's happening in your world?",
  autoFocus = false,
  compact = false,
}: PostComposerProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [content, setContent] = useState('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [inlineError, setInlineError] = useState('');

  const mutation = useMutation({
    mutationFn: async () => {
      if (imageFiles.length > 0) {
        const formData = new FormData();
        formData.append('content', content.trim());
        if (imageAlt.trim()) formData.append('imageAlt', imageAlt.trim());
        imageFiles.forEach((f) => formData.append('images', f));
        return apiRequest<{ post: Post }>('/api/posts', {
          method: 'POST',
          body: formData,
        });
      }

      return apiRequest<{ post: Post }>('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          content: content.trim(),
          imageUrl: imageUrl.trim(),
          imageAlt: imageAlt.trim(),
        }),
      });
    },
    onSuccess: (data) => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
      setContent('');
      setImageFiles([]);
      setPreviewUrls([]);
      setImageUrl('');
      setImageAlt('');
      setShowUrlInput(false);
      setInlineError('');

      void queryClient.invalidateQueries({ queryKey: ['posts'] });
      void queryClient.invalidateQueries({ queryKey: ['user-posts'] });
      void queryClient.invalidateQueries({ queryKey: ['trending'] });
      if (user) {
        void queryClient.invalidateQueries({ queryKey: ['profile', user.handle] });
      }
      showToast('Post published', 'success');
      onSuccess?.(data.post);
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : 'Failed to publish post';
      setInlineError(msg);
      showToast(msg, 'error');
    },
  });

  if (!user) return null;

  const remaining = MAX_CHARS - content.length;
  const isOverLimit = remaining < 0;
  const hasMedia = imageFiles.length > 0 || imageUrl.trim().length > 0;
  const canSubmit = (content.trim().length > 0 || hasMedia) && !isOverLimit && !mutation.isPending;

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    if (files.length === 0) return;

    previewUrls.forEach((u) => URL.revokeObjectURL(u));
    const nextUrls = files.map((f) => URL.createObjectURL(f));
    setImageFiles(files);
    setPreviewUrls(nextUrls);
    setImageUrl('');
    setShowUrlInput(false);
    setInlineError('');
    e.target.value = '';
  };

  const clearMedia = () => {
    previewUrls.forEach((u) => URL.revokeObjectURL(u));
    setImageFiles([]);
    setPreviewUrls([]);
    setImageUrl('');
    setImageAlt('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setInlineError('');
    mutation.mutate();
  };

  const counterColor =
    remaining < 0
      ? 'text-rose-600 font-semibold dark:text-rose-400'
      : remaining <= 50
        ? 'text-amber-600 font-medium dark:text-amber-400'
        : 'text-zinc-400 dark:text-zinc-500';

  return (
    <form
      onSubmit={handleSubmit}
      className={compact ? '' : 'border-b border-zinc-200 px-4 py-4 dark:border-zinc-800'}
    >
      <div className="flex gap-3">
        <Avatar src={user.avatarUrl} name={user.name} size="md" />
        <div className="min-w-0 flex-1">
          <textarea
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (inlineError) setInlineError('');
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canSubmit) {
                e.preventDefault();
                mutation.mutate();
              }
            }}
            autoFocus={autoFocus}
            rows={compact ? 4 : 3}
            placeholder={placeholder}
            aria-label="Create a post"
            className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />

          {previewUrls.length > 0 && (
            <div className="relative mt-2 grid grid-cols-2 gap-2">
              {previewUrls.map((url, idx) => (
                <div
                  key={url}
                  className={`relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 ${
                    previewUrls.length === 1 ? 'col-span-2 aspect-[16/10]' : 'aspect-square'
                  }`}
                >
                  <img
                    src={url}
                    alt={`Selected upload ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={clearMedia}
                aria-label="Remove attached images"
                className="absolute right-2 top-2 rounded-full bg-zinc-950/75 p-1.5 text-white transition hover:bg-zinc-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {showUrlInput && (
            <div className="mt-2 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Attach image by URL
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowUrlInput(false);
                    setImageUrl('');
                  }}
                  className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                >
                  Remove
                </button>
              </div>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-900 focus:border-brand-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>
          )}

          {hasMedia && (
            <input
              type="text"
              value={imageAlt}
              onChange={(e) => setImageAlt(e.target.value)}
              maxLength={200}
              placeholder="Optional alt text for accessibility..."
              className="mt-2 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-800 focus:border-brand-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            />
          )}

          {inlineError && (
            <p role="alert" className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {inlineError}
            </p>
          )}

          <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5 dark:border-zinc-800/70">
            <div className="flex items-center gap-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                onChange={handleFilePick}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload image"
                aria-label="Upload image"
                className="rounded-full p-2 text-brand-600 transition hover:bg-brand-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
              >
                <ImagePlus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (imageFiles.length > 0) clearMedia();
                  setShowUrlInput((v) => !v);
                }}
                title="Attach image URL"
                aria-label="Attach image URL"
                className="rounded-full p-2 text-brand-600 transition hover:bg-brand-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
              >
                <Link2 className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className={`text-xs tabular-nums ${counterColor}`}>
                {remaining}
              </span>
              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {mutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Post
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
