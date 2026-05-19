-- 005_create_notifications.sql
--
-- Creates the notifications table with:
--   - Per-user notifications (customer & provider)
--   - Type categories (booking, system, promo)
--   - Read/unread tracking
--   - Auto-notification triggers on booking status changes
--   - RLS policies
--   - Realtime enabled

-- ─── Create the notifications table ───────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  body          TEXT NOT NULL,
  type          TEXT NOT NULL DEFAULT 'system'
                CHECK (type IN ('booking', 'system', 'promo', 'chat', 'reminder')),
  is_read       BOOLEAN NOT NULL DEFAULT FALSE,
  data          JSONB DEFAULT '{}'::JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE notifications IS
  'In-app notifications for customers and providers. Supports booking updates, system alerts, promos, and chat messages.';

-- ─── Indexes ──────────────────────────────────────────────────────
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX idx_notifications_type ON notifications(type);

-- ─── RLS Policies ─────────────────────────────────────────────────
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users can only read their own notifications
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  USING (auth.uid() = user_id);

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete their own notifications
CREATE POLICY "Users can delete own notifications"
  ON notifications FOR DELETE
  USING (auth.uid() = user_id);

-- Service role (triggers, edge functions) can insert for any user
CREATE POLICY "Service can insert notifications"
  ON notifications FOR INSERT
  WITH CHECK (true);

-- ─── Enable Realtime ──────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- ─── Trigger: Auto-create notifications on booking status changes ─
CREATE OR REPLACE FUNCTION notify_on_booking_change()
RETURNS TRIGGER AS $$
DECLARE
  v_provider_user_id UUID;
  v_provider_name TEXT;
  v_customer_name TEXT;
  v_service TEXT;
BEGIN
  -- Get provider's user_id and name
  SELECT p.user_id, p.business_name INTO v_provider_user_id, v_provider_name
  FROM providers p WHERE p.id = NEW.provider_id;

  -- Get customer name
  SELECT full_name INTO v_customer_name
  FROM profiles WHERE id = NEW.customer_id;

  v_service := COALESCE(NEW.service_category, 'Service');

  -- On INSERT (new booking)
  IF TG_OP = 'INSERT' THEN
    -- Notify customer: booking created
    INSERT INTO notifications (user_id, title, body, type, data) VALUES (
      NEW.customer_id,
      'Booking Created',
      'Your booking for ' || v_service || ' with ' || COALESCE(v_provider_name, 'provider') || ' has been created. Code: ' || NEW.booking_code,
      'booking',
      jsonb_build_object('booking_id', NEW.id, 'booking_code', NEW.booking_code, 'status', NEW.status)
    );

    -- Notify provider: new booking request
    IF v_provider_user_id IS NOT NULL THEN
      INSERT INTO notifications (user_id, title, body, type, data) VALUES (
        v_provider_user_id,
        'New Booking Request',
        COALESCE(v_customer_name, 'A customer') || ' booked ' || v_service || '. Code: ' || NEW.booking_code,
        'booking',
        jsonb_build_object('booking_id', NEW.id, 'booking_code', NEW.booking_code, 'status', NEW.status)
      );
    END IF;

    RETURN NEW;
  END IF;

  -- On UPDATE (status change)
  IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN

    -- Confirmed
    IF NEW.status = 'confirmed' THEN
      INSERT INTO notifications (user_id, title, body, type, data) VALUES (
        NEW.customer_id,
        'Booking Confirmed ✓',
        'Your ' || v_service || ' booking with ' || COALESCE(v_provider_name, 'provider') || ' is confirmed!',
        'booking',
        jsonb_build_object('booking_id', NEW.id, 'booking_code', NEW.booking_code, 'status', 'confirmed')
      );
      IF v_provider_user_id IS NOT NULL THEN
        INSERT INTO notifications (user_id, title, body, type, data) VALUES (
          v_provider_user_id,
          'Booking Confirmed',
          'You confirmed the ' || v_service || ' booking from ' || COALESCE(v_customer_name, 'customer') || '.',
          'booking',
          jsonb_build_object('booking_id', NEW.id, 'booking_code', NEW.booking_code, 'status', 'confirmed')
        );
      END IF;
    END IF;

    -- Completed
    IF NEW.status = 'completed' THEN
      INSERT INTO notifications (user_id, title, body, type, data) VALUES (
        NEW.customer_id,
        'Job Completed ★',
        'Your ' || v_service || ' job with ' || COALESCE(v_provider_name, 'provider') || ' is done! Please leave a review.',
        'booking',
        jsonb_build_object('booking_id', NEW.id, 'booking_code', NEW.booking_code, 'status', 'completed')
      );
      IF v_provider_user_id IS NOT NULL THEN
        INSERT INTO notifications (user_id, title, body, type, data) VALUES (
          v_provider_user_id,
          'Job Completed',
          'The ' || v_service || ' job for ' || COALESCE(v_customer_name, 'customer') || ' has been marked complete.',
          'booking',
          jsonb_build_object('booking_id', NEW.id, 'booking_code', NEW.booking_code, 'status', 'completed')
        );
      END IF;
    END IF;

    -- Cancelled
    IF NEW.status = 'cancelled' THEN
      INSERT INTO notifications (user_id, title, body, type, data) VALUES (
        NEW.customer_id,
        'Booking Cancelled',
        'Your ' || v_service || ' booking (Code: ' || NEW.booking_code || ') has been cancelled.',
        'booking',
        jsonb_build_object('booking_id', NEW.id, 'booking_code', NEW.booking_code, 'status', 'cancelled')
      );
      IF v_provider_user_id IS NOT NULL THEN
        INSERT INTO notifications (user_id, title, body, type, data) VALUES (
          v_provider_user_id,
          'Booking Cancelled',
          'The ' || v_service || ' booking from ' || COALESCE(v_customer_name, 'customer') || ' was cancelled.',
          'booking',
          jsonb_build_object('booking_id', NEW.id, 'booking_code', NEW.booking_code, 'status', 'cancelled')
        );
      END IF;
    END IF;

  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger
CREATE TRIGGER trg_notify_on_booking_change
  AFTER INSERT OR UPDATE ON bookings
  FOR EACH ROW
  EXECUTE FUNCTION notify_on_booking_change();
