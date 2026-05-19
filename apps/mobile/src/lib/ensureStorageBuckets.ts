/**
 * apps/mobile/src/lib/ensureStorageBuckets.ts
 *
 * Ensures required Supabase Storage buckets exist.
 * Called once during app initialization.
 *
 * If the bucket already exists, the createBucket call returns an error
 * which we silently ignore (expected behavior).
 *
 * NOTE: Creating buckets via the JS client with the anon key requires
 * that the Supabase project has Storage enabled. If bucket creation
 * fails due to permissions, run the SQL migration
 * (004_create_avatars_bucket.sql) in the Supabase SQL Editor instead.
 */

import { supabase } from './supabase';

/**
 * Ensure the 'avatars' bucket exists in Supabase Storage.
 * Safe to call multiple times — idempotent.
 */
export async function ensureAvatarsBucket(): Promise<void> {
  try {
    // Check if bucket already exists
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = buckets?.some((b) => b.id === 'avatars');

    if (exists) {
      return; // Already set up
    }

    // Try to create it
    const { error } = await supabase.storage.createBucket('avatars', {
      public: true,
      fileSizeLimit: 5 * 1024 * 1024, // 5 MB
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    });

    if (error) {
      // "Bucket already exists" is not a real error — ignore it
      if (error.message?.includes('already exists')) {
        return;
      }
      console.warn(
        '[Storage] Could not create avatars bucket via JS client:',
        error.message,
        '\n→ Run the SQL migration (004_create_avatars_bucket.sql) in Supabase SQL Editor instead.'
      );
    } else {
      console.log('[Storage] ✅ Created "avatars" bucket');
    }
  } catch (err) {
    // Non-critical — app can still function, avatar upload will just fail
    console.warn('[Storage] ensureAvatarsBucket error:', err);
  }
}
