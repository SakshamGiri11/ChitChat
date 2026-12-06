import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest, resolveMediaUrl } from '../../lib/api';
import type { User } from '../../types';
import { ModalDialog } from '../ui/ModalDialog';

interface EditProfileModalProps {
  open: boolean;
  onClose: () => void;
  profile: User;
}

export function EditProfileModal({ open, onClose, profile }: EditProfileModalProps) {
  const { setUser } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio || '');
  const [location, setLocation] = useState(profile.location || '');
  const [website, setWebsite] = useState(profile.website || '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [bannerPreview, setBannerPreview] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open) {
      setName(profile.name);
      setBio(profile.bio || '');
      setLocation(profile.location || '');
      setWebsite(profile.website || '');
      setAvatarFile(null);
      setBannerFile(null);
      setAvatarPreview('');
      setBannerPreview('');
      setErrorMsg('');
    }
  }, [open, profile]);

  const mutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('bio', bio.trim());
      formData.append('location', location.trim());
      formData.append('website', website.trim());
      if (avatarFile) formData.append('avatar', avatarFile);
      if (bannerFile) formData.append('banner', bannerFile);

      return apiRequest<{ user: User }>('/api/users/me', {
        method: 'PATCH',
        body: formData,
      });
    },
    onSuccess: (data) => {
      setUser((prev) => (prev ? { ...prev, ...data.user } : data.user));
      void queryClient.invalidateQueries({ queryKey: ['profile', profile.handle] });
      void queryClient.invalidateQueries({ queryKey: ['posts'] });
      void queryClient.invalidateQueries({ queryKey: ['user-posts', profile.handle] });
      showToast('Profile updated', 'success');
      onClose();
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update profile');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setErrorMsg('Display name must be at least 2 characters');
      return;
    }
    setErrorMsg('');
    mutation.mutate();
  };

  return (
    <ModalDialog open={open} onClose={onClose} title="Edit profile" maxWidthClass="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative mb-10">
          <div className="relative h-28 overflow-hidden rounded-xl bg-zinc-200 dark:bg-zinc-800">
            {(bannerPreview || profile.bannerUrl) && (
              <img
                src={bannerPreview || resolveMediaUrl(profile.bannerUrl)}
                alt="Banner preview"
                className="h-full w-full object-cover"
              />
            )}
            <label className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/35 text-white opacity-0 transition hover:opacity-100">
              <Camera className="h-5 w-5" />
              <span className="ml-1.5 text-xs font-medium">Change banner</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setBannerFile(file);
                    setBannerPreview(URL.createObjectURL(file));
                  }
                }}
              />
            </label>
          </div>

          <div className="absolute -bottom-8 left-4">
            <div className="relative h-16 w-16 overflow-hidden rounded-full border-4 border-white bg-zinc-200 dark:border-zinc-900 dark:bg-zinc-800">
              {(avatarPreview || profile.avatarUrl) && (
                <img
                  src={avatarPreview || resolveMediaUrl(profile.avatarUrl)}
                  alt="Avatar preview"
                  className="h-full w-full object-cover"
                />
              )}
              <label className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/40 text-white opacity-0 transition hover:opacity-100">
                <Camera className="h-4 w-4" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setAvatarFile(file);
                      setAvatarPreview(URL.createObjectURL(file));
                    }
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="edit-name" className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Display name
          </label>
          <input
            id="edit-name"
            type="text"
            required
            minLength={2}
            maxLength={50}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field-input mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm focus:border-brand-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
          />
        </div>

        <div>
          <label htmlFor="edit-bio" className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Bio ({bio.length}/240)
          </label>
          <textarea
            id="edit-bio"
            rows={3}
            maxLength={240}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell people what you build or care about..."
            className="mt-1 w-full resize-none rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm focus:border-brand-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="edit-location" className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Location
            </label>
            <input
              id="edit-location"
              type="text"
              maxLength={60}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City, Country"
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm focus:border-brand-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label htmlFor="edit-website" className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Website
            </label>
            <input
              id="edit-website"
              type="url"
              maxLength={120}
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://yoursite.dev"
              className="field-input mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm focus:border-brand-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
            {errorMsg}
          </p>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save changes
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
