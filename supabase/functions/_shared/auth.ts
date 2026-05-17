/**
 * apps/supabase/functions/_shared/auth.ts
 *
 * Shared JWT verification and Supabase client helpers.
 * Extracts the user from the Authorization header.
 */

import { createClient, SupabaseClient } from 'npm:@supabase/supabase-js@2';

/**
 * Create a Supabase client authenticated as the requesting user.
 * Uses the anon key + user's JWT for RLS-respecting queries.
 */
export function createUserClient(req: Request): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const authHeader = req.headers.get('Authorization') || '';

  return createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
}

/**
 * Create a Supabase admin client (bypasses RLS).
 * Uses the service role key — for server-side mutations only.
 */
export function createAdminClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL')!;
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  return createClient(url, key);
}

/**
 * Verify the JWT and return the authenticated user.
 * Returns null if not authenticated.
 */
export async function getUser(req: Request) {
  const client = createUserClient(req);
  const {
    data: { user },
    error,
  } = await client.auth.getUser();

  if (error || !user) return null;
  return user;
}
