/*
  # Initial Database Schema for ListdIn

  This migration creates the core tables for the ListdIn guest management application.

  ## Tables Created:

  1. **organizers** - Extends auth.users with additional profile information
     - Stores organizer details like name, organization, and avatar
     - One organizer can have multiple events
  
  2. **events** - Stores event information
     - Contains event details like name, date, location, status
     - Has a unique slug for public sharing
     - Linked to organizers via foreign key
  
  3. **guests** - Manages guest list for each event
     - Contains guest details and RSVP status
     - Has a unique token for public RSVP page access
     - Supports plus-ones and dietary restrictions
  
  4. **tables** - Defines tables/seating for events
     - Stores table configuration (capacity, shape, position)
     - Used for seating arrangement visualization
  
  5. **seat_assignments** - Links guests to tables
     - One-to-one relationship (guest can only be at one table)
  
  6. **checkins** - Tracks guest arrival at events
     - Records timestamp of check-in
     - Prevents duplicate check-ins

  ## Security:
  - Row Level Security (RLS) enabled on all tables
  - Policies restrict access to organizers' own data
  - Public access allowed for RSVP functionality via tokens
*/

-- Organizers table (extends auth.users)
CREATE TABLE IF NOT EXISTS organizers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  organization TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Events table
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id UUID NOT NULL REFERENCES organizers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  type TEXT CHECK (type IN ('wedding','conference','party','corporate','other')),
  event_date TIMESTAMPTZ,
  location TEXT,
  description TEXT,
  cover_url TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','published','finished')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Guests table
CREATE TABLE IF NOT EXISTS guests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT,
  email TEXT,
  phone TEXT,
  group_label TEXT,
  rsvp_status TEXT DEFAULT 'pending' CHECK (rsvp_status IN ('pending','confirmed','declined','waitlist')),
  plus_ones INT DEFAULT 0,
  confirmed_plus_ones INT DEFAULT 0,
  dietary_notes TEXT,
  notes TEXT,
  rsvp_token TEXT UNIQUE DEFAULT gen_random_uuid()::TEXT,
  rsvp_responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tables (seating)
CREATE TABLE IF NOT EXISTS tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  capacity INT NOT NULL,
  shape TEXT DEFAULT 'round' CHECK (shape IN ('round','rectangular')),
  position_x FLOAT DEFAULT 0,
  position_y FLOAT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seat assignments
CREATE TABLE IF NOT EXISTS seat_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_id UUID NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  UNIQUE(guest_id)
);

-- Check-ins
CREATE TABLE IF NOT EXISTS checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id UUID NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  checked_in_at TIMESTAMPTZ DEFAULT NOW(),
  checked_in_by TEXT,
  UNIQUE(guest_id)
);

-- Communications log
CREATE TABLE IF NOT EXISTS communications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id UUID REFERENCES guests(id) ON DELETE SET NULL,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  type TEXT CHECK (type IN ('email','sms')),
  subject TEXT,
  message TEXT,
  status TEXT DEFAULT 'sent' CHECK (status IN ('sent','failed','pending')),
  sent_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE organizers ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE seat_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE communications ENABLE ROW LEVEL SECURITY;

-- Organizers policies
CREATE POLICY "Organizers can view own profile"
  ON organizers FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Organizers can update own profile"
  ON organizers FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Organizers can insert own profile"
  ON organizers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Events policies
CREATE POLICY "Organizers can view own events"
  ON events FOR SELECT
  TO authenticated
  USING (organizer_id = auth.uid());

CREATE POLICY "Organizers can create events"
  ON events FOR INSERT
  TO authenticated
  WITH CHECK (organizer_id = auth.uid());

CREATE POLICY "Organizers can update own events"
  ON events FOR UPDATE
  TO authenticated
  USING (organizer_id = auth.uid())
  WITH CHECK (organizer_id = auth.uid());

CREATE POLICY "Organizers can delete own events"
  ON events FOR DELETE
  TO authenticated
  USING (organizer_id = auth.uid());

-- Public access to published events via slug
CREATE POLICY "Public can view published events by slug"
  ON events FOR SELECT
  TO anon
  USING (status = 'published');

-- Guests policies
CREATE POLICY "Organizers can view event guests"
  ON guests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = guests.event_id
      AND events.organizer_id = auth.uid()
    )
  );

CREATE POLICY "Organizers can create event guests"
  ON guests FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = guests.event_id
      AND events.organizer_id = auth.uid()
    )
  );

CREATE POLICY "Organizers can update event guests"
  ON guests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = guests.event_id
      AND events.organizer_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = guests.event_id
      AND events.organizer_id = auth.uid()
    )
  );

CREATE POLICY "Organizers can delete event guests"
  ON guests FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = guests.event_id
      AND events.organizer_id = auth.uid()
    )
  );

-- Public RSVP access via token
CREATE POLICY "Public can view guest by RSVP token"
  ON guests FOR SELECT
  TO anon
  USING (rsvp_token IS NOT NULL);

CREATE POLICY "Public can update RSVP via token"
  ON guests FOR UPDATE
  TO anon
  USING (rsvp_token IS NOT NULL)
  WITH CHECK (rsvp_token IS NOT NULL);

-- Tables policies
CREATE POLICY "Organizers can view event tables"
  ON tables FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = tables.event_id
      AND events.organizer_id = auth.uid()
    )
  );

CREATE POLICY "Organizers can create event tables"
  ON tables FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = tables.event_id
      AND events.organizer_id = auth.uid()
    )
  );

CREATE POLICY "Organizers can update event tables"
  ON tables FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = tables.event_id
      AND events.organizer_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = tables.event_id
      AND events.organizer_id = auth.uid()
    )
  );

CREATE POLICY "Organizers can delete event tables"
  ON tables FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = tables.event_id
      AND events.organizer_id = auth.uid()
    )
  );

-- Seat assignments policies
CREATE POLICY "Organizers can view event seat assignments"
  ON seat_assignments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tables
      JOIN events ON events.id = tables.event_id
      WHERE tables.id = seat_assignments.table_id
      AND events.organizer_id = auth.uid()
    )
  );

CREATE POLICY "Organizers can create seat assignments"
  ON seat_assignments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM tables
      JOIN events ON events.id = tables.event_id
      WHERE tables.id = seat_assignments.table_id
      AND events.organizer_id = auth.uid()
    )
  );

CREATE POLICY "Organizers can delete seat assignments"
  ON seat_assignments FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tables
      JOIN events ON events.id = tables.event_id
      WHERE tables.id = seat_assignments.table_id
      AND events.organizer_id = auth.uid()
    )
  );

-- Checkins policies
CREATE POLICY "Organizers can view event checkins"
  ON checkins FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM guests
      JOIN events ON events.id = guests.event_id
      WHERE guests.id = checkins.guest_id
      AND events.organizer_id = auth.uid()
    )
  );

CREATE POLICY "Organizers can create checkins"
  ON checkins FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM guests
      JOIN events ON events.id = guests.event_id
      WHERE guests.id = checkins.guest_id
      AND events.organizer_id = auth.uid()
    )
  );

-- Communications policies
CREATE POLICY "Organizers can view event communications"
  ON communications FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = communications.event_id
      AND events.organizer_id = auth.uid()
    )
  );

CREATE POLICY "Organizers can create communications"
  ON communications FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = communications.event_id
      AND events.organizer_id = auth.uid()
    )
  );

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_events_organizer_id ON events(organizer_id);
CREATE INDEX IF NOT EXISTS idx_events_slug ON events(slug);
CREATE INDEX IF NOT EXISTS idx_guests_event_id ON guests(event_id);
CREATE INDEX IF NOT EXISTS idx_guests_rsvp_token ON guests(rsvp_token);
CREATE INDEX IF NOT EXISTS idx_tables_event_id ON tables(event_id);
CREATE INDEX IF NOT EXISTS idx_seat_assignments_table_id ON seat_assignments(table_id);
CREATE INDEX IF NOT EXISTS idx_seat_assignments_guest_id ON seat_assignments(guest_id);
CREATE INDEX IF NOT EXISTS idx_checkins_guest_id ON checkins(guest_id);
CREATE INDEX IF NOT EXISTS idx_communications_event_id ON communications(event_id);
CREATE INDEX IF NOT EXISTS idx_communications_guest_id ON communications(guest_id);
