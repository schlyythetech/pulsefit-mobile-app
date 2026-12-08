import { supabase } from '@/services/supabase';

const AVATAR_BUCKET = 'avatars';
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const extensionForMime = (mimeType: string): string => {
  switch (mimeType) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'jpg';
  }
};

export interface UploadedAvatar {
  storagePath: string;
  signedUrl: string;
}

export const AvatarService = {
  /**
   * Uploads a user avatar into their private RLS-protected folder: avatars/{userId}/avatar.{ext}.
   */
  async uploadAvatar(
    userId: string,
    localUri: string,
    mimeType: string = 'image/jpeg'
  ): Promise<UploadedAvatar> {
    const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
    if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
      throw new Error('Unsupported image format. Please choose a JPEG, PNG, or WebP image.');
    }

    const response = await fetch(localUri);
    const arrayBuffer = await response.arrayBuffer();

    if (arrayBuffer.byteLength > MAX_AVATAR_BYTES) {
      throw new Error('Image is too large. Maximum avatar size is 2 MB.');
    }

    const ext = extensionForMime(normalizedMime);
    const storagePath = `${userId}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(storagePath, arrayBuffer, {
        contentType: normalizedMime,
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Avatar upload failed: ${uploadError.message}`);
    }

    const signedUrl = await this.getSignedAvatarUrl(storagePath);
    return { storagePath, signedUrl };
  },

  /**
   * Creates a time-limited signed URL for reading a private avatar object.
   */
  async getSignedAvatarUrl(storagePath: string, expiresInSeconds = 3600): Promise<string> {
    if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) {
      return storagePath;
    }

    const { data, error } = await supabase.storage
      .from(AVATAR_BUCKET)
      .createSignedUrl(storagePath, expiresInSeconds);

    if (error || !data?.signedUrl) {
      throw new Error(`Failed to resolve avatar URL: ${error?.message ?? 'Unknown error'}`);
    }

    return data.signedUrl;
  },
};
