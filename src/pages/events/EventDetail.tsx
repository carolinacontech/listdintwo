import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Calendar, MapPin, Users, Mail, Table, CheckCircle2,
  Clock, UserCheck, Settings, Share2, ExternalLink, ArrowLeft
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { formatEventDate, formatEventTime, getDaysUntilEvent, capitalizeFirst } from '../../utils/helpers';
import type { Event, EventStats, Guest, Communication } from '../../types/database';

interface EventDetails extends Event {
  stats: EventStats;
  recentGuests: Guest[];
  recentCommunications: Communication[];
}

export function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) fetchEventDetails();
  }, [id]);

  const fetchEventDetails = async () => {
    setLoading(true);

    const { data: eventData, error } = await supabase
      .from('events')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error || !eventData) {
      navigate('/dashboard');
      return;
    }

    const { data: guestsData } = await supabase
      .from('guests')
      .select('*')
      .eq('event_id', id)
      .order('created_at', { ascending: false });

    const { data: commsData } = await supabase
      .from('communications')
      .select('*')
      .eq('event_id', id)
      .order('sent_at', { ascending: false })
      .limit(10);

    const stats: EventStats = {
      totalGuests: guestsData?.length || 0,
      confirmed: guestsData?.filter(g => g.rsvp_status === 'confirmed').length || 0,
      declined: guestsData?.filter(g => g.rsvp_status === 'declined').length || 0,
      pending: guestsData?.filter(g => g.rsvp_status === 'pending').length || 0,
      waitlist: guestsData?.filter(g => g.rsvp_status === 'waitlist').length || 0,
      checkedIn: 0,
      totalPlusOnes: guestsData?.reduce((sum, g) => sum + (g.rsvp_status === 'confirmed' ? g.confirmed_plus_ones : 0), 0) || 0,
    };

    if (guestsData && guestsData.length > 0) {
      const guestIds = guestsData.map(g => g.id);
      const { data: checkinsData } = await supabase
        .from('checkins')
        .select('guest_id')
        .in('guest_id', guestIds);
      stats.checkedIn = checkinsData?.length || 0;
    }

    setEvent({
      ...eventData,
      stats,
      recentGuests: guestsData?.slice(0, 5) || [],
      recentCommunications: commsData || [],
    });

    setLoading(false);
  };

  const calculateRSVPRate = () => {
    if (!event || event.stats.totalGuests === 0) return 0;
    const responded = event.stats.confirmed + event.stats.declined;
    return Math.round((responded / event.stats.totalGuests) * 100);
  };

  if (loading || !event) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="text-brand-cream">Loading...</div>
      </div>
    );
  }

  const daysUntil = getDaysUntilEvent(event.event_date);

  return (
    <div className="px-4 py-8 max-w-7xl mx-auto">
      <button
        onClick={() => navigate('/dashboard')}
        className="flex items-center gap-2 text-brand-cream/60 hover:text-brand-cream transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Events
      </button>

      <div className="relative mb-8">
        {event.cover_url ? (
          <div className="h-48 md:h-64 rounded-xl overflow-hidden">
            <img
              src={event.cover_url}
              alt={event.name}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="h-48 md:h-64 rounded-xl bg-gradient-to-br from-brand-gold/20 to-brand-dark-lighter flex items-center justify-center">
            <Calendar className="w-16 h-16 text-brand-gold/40" />
          </div>
        )}

        <div className="absolute bottom-4 left-4 right-4 md:left-8 md:right-8">
          <h1 className="text-3xl md:text-4xl font-serif text-brand-cream drop-shadow-lg">
            {event.name}
          </h1>
        </div>

        <span className={`
          absolute top-4 right-4 px-3 py-1 rounded-full text-sm font-medium
          ${event.status === 'published' ? 'bg-green-500/20 text-green-400' :
            event.status === 'draft' ? 'bg-gray-500/20 text-gray-400' :
            'bg-brand-gold/20 text-brand-gold'}
        `}>
          {capitalizeFirst(event.status)}
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <span className="text-brand-cream/60 text-sm">Total Guests</span>
              <Users className="w-4 h-4 text-brand-gold" />
            </div>
            <div className="text-3xl font-medium text-brand-cream">{event.stats.totalGuests}</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <span className="text-brand-cream/60 text-sm">Confirmed</span>
              <CheckCircle2 className="w-4 h-4 text-green-400" />
            </div>
            <div className="text-3xl font-medium text-green-400">{event.stats.confirmed}</div>
            <div className="text-xs text-brand-cream/40 mt-1">
              +{event.stats.totalPlusOnes} plus ones
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <span className="text-brand-cream/60 text-sm">RSVP Rate</span>
              <Clock className="w-4 h-4 text-brand-gold" />
            </div>
            <div className="text-3xl font-medium text-brand-gold">{calculateRSVPRate()}%</div>
            <div className="text-xs text-brand-cream/40 mt-1">
              {event.stats.pending} pending
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <span className="text-brand-cream/60 text-sm">Checked In</span>
              <UserCheck className="w-4 h-4 text-brand-gold" />
            </div>
            <div className="text-3xl font-medium text-brand-cream">{event.stats.checkedIn}</div>
            {daysUntil !== null && daysUntil <= 0 && (
              <div className="text-xs text-brand-cream/40 mt-1">
                of {event.stats.confirmed} confirmed
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-brand-gold" />
              Event Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {event.event_date && (
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-brand-cream/40 mt-0.5" />
                <div>
                  <div className="text-brand-cream">{formatEventDate(event.event_date)}</div>
                  <div className="text-brand-cream/60 text-sm">{formatEventTime(event.event_date)}</div>
                  {daysUntil !== null && (
                    <div className="text-brand-gold text-sm mt-1">
                      {daysUntil > 0 ? `${daysUntil} days away` : daysUntil === 0 ? 'Today!' : 'Past event'}
                    </div>
                  )}
                </div>
              </div>
            )}

            {event.location && (
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-brand-cream/40 mt-0.5" />
                <div className="text-brand-cream">{event.location}</div>
              </div>
            )}

            {event.description && (
              <div className="flex items-start gap-3">
                <div className="text-brand-cream/60 text-sm">{event.description}</div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Share2 className="w-5 h-5 text-brand-gold" />
              Share Event
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              label="Public Event Page"
              value={`listdin.app/e/${event.slug}`}
              readOnly
            />
            <Button variant="secondary" className="w-full">
              <ExternalLink className="w-4 h-4 mr-2" />
              Preview Event Page
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link to={`/events/${id}/guests`} className="block">
              <Button variant="secondary" className="w-full justify-start">
                <Users className="w-4 h-4 mr-2" />
                Manage Guests
              </Button>
            </Link>
            <Link to={`/events/${id}/tables`} className="block">
              <Button variant="secondary" className="w-full justify-start">
                <Table className="w-4 h-4 mr-2" />
                Seating Arrangement
              </Button>
            </Link>
            <Link to={`/events/${id}/communications`} className="block">
              <Button variant="secondary" className="w-full justify-start">
                <Mail className="w-4 h-4 mr-2" />
                Send Invitations
              </Button>
            </Link>
            <Link to={`/events/${id}/checkin`} className="block">
              <Button variant="secondary" className="w-full justify-start">
                <UserCheck className="w-4 h-4 mr-2" />
                Check-in Mode
              </Button>
            </Link>
            <Link to={`/events/${id}/edit`} className="block">
              <Button variant="secondary" className="w-full justify-start">
                <Settings className="w-4 h-4 mr-2" />
                Edit Event
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {event.recentGuests.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Guests</CardTitle>
              <Link to={`/events/${id}/guests`}>
                <Button variant="ghost" size="sm">
                  View All
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {event.recentGuests.map(guest => (
                <div key={guest.id} className="flex items-center justify-between py-2 border-b border-brand-gold/10 last:border-0">
                  <div>
                    <div className="text-brand-cream">
                      {guest.first_name} {guest.last_name}
                    </div>
                    {guest.email && (
                      <div className="text-brand-cream/60 text-sm">{guest.email}</div>
                    )}
                  </div>
                  <span className={`
                    px-2 py-1 rounded text-xs font-medium capitalize
                    ${guest.rsvp_status === 'confirmed' ? 'bg-green-500/20 text-green-400' :
                      guest.rsvp_status === 'declined' ? 'bg-red-500/20 text-red-400' :
                      guest.rsvp_status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-brand-gold/20 text-brand-gold'}
                  `}>
                    {guest.rsvp_status}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}