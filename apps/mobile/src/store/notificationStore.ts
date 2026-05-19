/**
 * apps/mobile/src/store/notificationStore.ts
 *
 * Global notification state with Zustand + Supabase Realtime.
 *
 * Features:
 *   - Fetches notifications on init
 *   - Subscribes to Supabase Realtime INSERT events
 *   - Tracks unread count for bell badge
 *   - Mark read / mark all read
 *   - Auto-cleanup on signout
 */

import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import * as notifService from '../services/notifications';
import type { Notification } from '../services/notifications';
import type { RealtimeChannel } from '@supabase/supabase-js';

// ─── Types ───────────────────────────────────────────────────────────

export interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;

  // Actions
  initialize: (userId: string) => void;
  refresh: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  cleanup: () => void;
}

// ─── Store ───────────────────────────────────────────────────────────

let realtimeChannel: RealtimeChannel | null = null;
let currentUserId: string | null = null;

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  /**
   * Initialize: fetch existing notifications + subscribe to realtime.
   * Call once after auth is confirmed.
   */
  initialize: (userId: string) => {
    // Avoid re-init for same user
    if (currentUserId === userId && realtimeChannel) return;

    currentUserId = userId;

    // Fetch existing notifications
    get().refresh();

    // Clean up old subscription
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }

    // Subscribe to realtime inserts for this user
    realtimeChannel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const newNotif = payload.new as Notification;
          set((state) => ({
            notifications: [newNotif, ...state.notifications],
            unreadCount: state.unreadCount + 1,
          }));
        }
      )
      .subscribe();
  },

  /**
   * Refresh: re-fetch all notifications + unread count from DB.
   */
  refresh: async () => {
    set({ isLoading: true });
    const [notifsResult, unreadCount] = await Promise.all([
      notifService.getNotifications(100),
      notifService.getUnreadCount(),
    ]);
    set({
      notifications: notifsResult.data || [],
      unreadCount,
      isLoading: false,
    });
  },

  /**
   * Mark a single notification as read.
   */
  markAsRead: async (id: string) => {
    await notifService.markAsRead(id);
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, is_read: true } : n
      ),
      unreadCount: Math.max(0, state.unreadCount - 1),
    }));
  },

  /**
   * Mark all notifications as read.
   */
  markAllAsRead: async () => {
    await notifService.markAllAsRead();
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
      unreadCount: 0,
    }));
  },

  /**
   * Delete a single notification.
   */
  deleteNotification: async (id: string) => {
    const notif = get().notifications.find((n) => n.id === id);
    await notifService.deleteNotification(id);
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
      unreadCount: notif && !notif.is_read
        ? Math.max(0, state.unreadCount - 1)
        : state.unreadCount,
    }));
  },

  /**
   * Clear all notifications.
   */
  clearAll: async () => {
    await notifService.clearAllNotifications();
    set({ notifications: [], unreadCount: 0 });
  },

  /**
   * Cleanup: unsubscribe from realtime and reset state.
   * Call on signout.
   */
  cleanup: () => {
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
    currentUserId = null;
    set({ notifications: [], unreadCount: 0, isLoading: false });
  },
}));
