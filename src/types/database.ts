export type EventType = 'wedding' | 'conference' | 'party' | 'corporate' | 'other';
export type EventStatus = 'draft' | 'published' | 'finished';
export type RSVPStatus = 'pending' | 'confirmed' | 'declined' | 'waitlist';
export type TableShape = 'round' | 'rectangular';

export interface Event {
  id: string;
  organizer_id: string;
  name: string;
  slug: string;
  type: EventType | null;
  event_date: string | null;
  location: string | null;
  description: string | null;
  cover_url: string | null;
  status: EventStatus;
  created_at: string;
  updated_at: string;
}

export interface Guest {
  id: string;
  event_id: string;
  first_name: string;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  group_label: string | null;
  rsvp_status: RSVPStatus;
  plus_ones: number;
  confirmed_plus_ones: number;
  dietary_notes: string | null;
  notes: string | null;
  rsvp_token: string;
  rsvp_responded_at: string | null;
  created_at: string;
}

export interface Table {
  id: string;
  event_id: string;
  name: string;
  capacity: number;
  shape: TableShape;
  position_x: number;
  position_y: number;
  created_at: string;
}

export interface SeatAssignment {
  id: string;
  table_id: string;
  guest_id: string;
}

export interface Checkin {
  id: string;
  guest_id: string;
  checked_in_at: string;
  checked_in_by: string | null;
}

export interface Communication {
  id: string;
  guest_id: string | null;
  event_id: string;
  type: 'email' | 'sms';
  subject: string | null;
  message: string | null;
  status: 'sent' | 'failed' | 'pending';
  sent_at: string;
}

export interface EventStats {
  totalGuests: number;
  confirmed: number;
  declined: number;
  pending: number;
  waitlist: number;
  checkedIn: number;
  totalPlusOnes: number;
}

export interface EventWithStats extends Event {
  stats: EventStats;
}
