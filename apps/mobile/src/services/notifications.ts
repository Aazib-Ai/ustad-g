/**
 * apps/mobile/src/services/notifications.ts
 *
 * Notification service — CRUD operations for in-app notifications.
 * All operations go through RLS-protected Supabase queries.
 */

import { supabase } from '../lib/supabase';

// ─── Types ───────────────────────────────────────────────────────────

export type NotificationType = 'booking' | 'system' | 'promo' | 'chat' | 'reminder';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: NotificationType;
  is_read: boolean;
  data: Record<string, any>;
  created_at: string;
}

export interface NotificationResult<T> {
  data: T | null;
  error: string | null;
}

// ─── Functions ───────────────────────────────────────────────────────

/**
 * Get all notifications for the current user, newest first.
 */
export async function getNotifications(
  limit = 50
): Promise<NotificationResult<Notification[]>> {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.warn('[Notifications] fetch error:', error.message);
      return { data: null, error: 'Failed to load notifications.' };
    }

    return { data: data as Notification[], error: null };
  } catch (e) {
    return { data: null, error: 'Failed to load notifications.' };
  }
}

/**
 * Get the count of unread notifications.
 */
export async function getUnreadCount(): Promise<number> {
  try {
    const { count, error } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('is_read', false);

    if (error) return 0;
    return count || 0;
  } catch {
    return 0;
  }
}

/**
 * Mark a single notification as read.
 */
export async function markAsRead(
  notificationId: string
): Promise<NotificationResult<Notification>> {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .select()
      .single();

    if (error) return { data: null, error: 'Failed to mark as read.' };
    return { data: data as Notification, error: null };
  } catch {
    return { data: null, error: 'Failed to mark as read.' };
  }
}

/**
 * Mark all notifications as read for the current user.
 */
export async function markAllAsRead(): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('is_read', false);

    if (error) return { error: 'Failed to mark all as read.' };
    return { error: null };
  } catch {
    return { error: 'Failed to mark all as read.' };
  }
}

/**
 * Delete a single notification.
 */
export async function deleteNotification(
  notificationId: string
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId);

    if (error) return { error: 'Failed to delete notification.' };
    return { error: null };
  } catch {
    return { error: 'Failed to delete notification.' };
  }
}

/**
 * Clear all notifications for the current user.
 */
export async function clearAllNotifications(): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000'); // delete all (RLS filters to user)

    if (error) return { error: 'Failed to clear notifications.' };
    return { error: null };
  } catch {
    return { error: 'Failed to clear notifications.' };
  }
}
