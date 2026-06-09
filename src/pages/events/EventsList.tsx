import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Calendar, MapPin, Users, MoreVertical, Trash2, Edit } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { formatEventDate, getDaysUntilEvent, capitalizeFirst } from '../../utils/helpers';
import type { Event, EventStats } from '../../types/database';

interface EventWithStats extends Event {
  stats: EventStats;
}

export function EventsList() {
  const { organizer } = useAuth();
  const [events, setEvents] = useState<EventWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);

    const { data: eventsData, error } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching events:', error);
      setLoading(false);
      return;
    }

    if (!eventsData || eventsData.length === 0) {
      setEvents([]);
      setLoading(false);
      return;
    }

    const eventIds = eventsData.map(e => e.id);

    const { data: guestsData } = await supabase
      .from('guests')
      .select('event_id, rsvp_status')
      .in('event_id', eventIds);

    const statsMap: Record<string, EventStats> = {};

    eventIds.forEach(id => {
      statsMap[id] = {
        totalGuests: 0,
        confirmed: 0,
        declined: 0,
        pending: 0,
        waitlist: 0,
        checkedIn: 0,
        totalPlusOnes: 0,
      };
    });

    guestsData?.forEach(guest => {
      const stats = statsMap[guest.event_id];
      if (stats) {
        stats.totalGuests++;
        if (guest.rsvp_status === 'confirmed') stats.confirmed++;
        else if (guest.rsvp_status === 'declined') stats.declined++;
        else if (guest.rsvp_status === 'pending') stats.pending++;
        else if (guest.rsvp_status === 'waitlist') stats.waitlist++;
      }
    });

    const eventsWithStats = eventsData.map(event => ({
      ...event,
      stats: statsMap[event.id] || {
        totalGuests: 0,
        confirmed: 0,
        declined: 0,
        pending: 0,
        waitlist: 0,
        checkedIn: 0,
        totalPlusOnes: 0,
      },
    }));

    setEvents(eventsWithStats);
    setLoading(false);
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm('Are you sure you want to delete this event? This action cannot be undone.')) {
      return;
    }

    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', eventId);

    if (error) {
      console.error('Error deleting event:', error);
      return;
    }

    setEvents(events.filter(e => e.id !== eventId));
    setMenuOpen(null);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'text-gray-400 bg-gray-400/10';
      case 'published':
        return 'text-green-400 bg-green-400/10';
      case 'finished':
        return 'text-brand-gold bg-brand-gold/10';
      default:
        return 'text-gray-400 bg-gray-400/10';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="text-brand-cream">Loading...</div>
      </div>
    );
  }

  return (
    <div className="px-4 py-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-serif text-brand-cream">Welcome, {organizer?.full_name}</h1>
          <p className="text-brand-cream/60 mt-1">Manage your events</p>
        </div>
        <Link to="/events/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            New Event
          </Button>
        </Link>
      </div>

      {events.length === 0 ? (
        <Card className="text-center py-16">
          <div className="w-16 h-16 bg-brand-gold/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Calendar className="w-8 h-8 text-brand-gold" />
          </div>
          <h2 className="text-xl font-serif text-brand-cream mb-2">No events yet</h2>
          <p className="text-brand-cream/60 mb-6">
            Create your first event to start managing your guest list
          </p>
          <Link to="/events/new">
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Create Event
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map(event => {
            const daysUntil = getDaysUntilEvent(event.event_date);

            return (
              <Link key={event.id} to={`/events/${event.id}`}>
                <Card hover className="relative group">
                  {event.cover_url ? (
                    <div className="h-32 -mx-6 -mt-6 mb-4 rounded-t-xl overflow-hidden">
                      <img
                        src={event.cover_url}
                        alt={event.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="h-32 -mx-6 -mt-6 mb-4 rounded-t-xl bg-gradient-to-br from-brand-gold/20 to-brand-dark-lighter flex items-center justify-center">
                      <Calendar className="w-12 h-12 text-brand-gold/40" />
                    </div>
                  )}

                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        setMenuOpen(menuOpen === event.id ? null : event.id);
                      }}
                      className="p-2 bg-brand-dark/80 rounded-lg hover:bg-brand-dark-light transition-colors"
                    >
                      <MoreVertical className="w-4 h-4 text-brand-cream/60" />
                    </button>

                    {menuOpen === event.id && (
                      <div className="absolute top-full right-0 mt-1 w-40 bg-brand-dark-light border border-brand-gold/20 rounded-lg shadow-xl z-10">
                        <Link
                          to={`/events/${event.id}/edit`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-2 px-4 py-2 text-brand-cream/80 hover:text-brand-cream hover:bg-brand-dark-lighter transition-colors rounded-t-lg"
                        >
                          <Edit className="w-4 h-4" />
                          Edit Event
                        </Link>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleDeleteEvent(event.id);
                          }}
                          className="flex items-center gap-2 px-4 py-2 text-red-400 hover:text-red-300 hover:bg-brand-dark-lighter transition-colors w-full rounded-b-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete Event
                        </button>
                      </div>
                    )}
                  </div>

                  <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(event.status)}`}>
                    {capitalizeFirst(event.status)}
                  </span>

                  <h3 className="text-lg font-serif text-brand-cream mt-2 line-clamp-1">
                    {event.name}
                  </h3>

                  <div className="mt-3 space-y-2">
                    {event.event_date && (
                      <div className="flex items-center gap-2 text-sm text-brand-cream/60">
                        <Calendar className="w-4 h-4" />
                        <span>{formatEventDate(event.event_date)}</span>
                        {daysUntil !== null && daysUntil > 0 && (
                          <span className="text-brand-gold text-xs">
                            ({daysUntil} days)
                          </span>
                        )}
                      </div>
                    )}

                    {event.location && (
                      <div className="flex items-center gap-2 text-sm text-brand-cream/60">
                        <MapPin className="w-4 h-4" />
                        <span className="line-clamp-1">{event.location}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-sm text-brand-cream/60">
                      <Users className="w-4 h-4" />
                      <span>
                        {event.stats.confirmed} confirmed / {event.stats.totalGuests} guests
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 mt-4 pt-4 border-t border-brand-gold/10">
                    <div className="text-center">
                      <div className="text-lg font-medium text-brand-cream">
                        {event.stats.confirmed}
                      </div>
                      <div className="text-xs text-brand-cream/40">Confirmed</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-medium text-yellow-400">
                        {event.stats.pending}
                      </div>
                      <div className="text-xs text-brand-cream/40">Pending</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-medium text-red-400">
                        {event.stats.declined}
                      </div>
                      <div className="text-xs text-brand-cream/40">Declined</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-medium text-brand-cream/60">
                        {event.stats.waitlist}
                      </div>
                      <div className="text-xs text-brand-cream/40">Waitlist</div>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
