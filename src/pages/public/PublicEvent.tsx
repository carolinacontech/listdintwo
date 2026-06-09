import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Calendar, MapPin, Clock, AlertCircle, Send } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { formatEventDate, formatEventTime, getDaysUntilEvent } from '../../utils/helpers';
import type { Event } from '../../types/database';

export function PublicEvent() {
  const { slug } = useParams();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [email, setEmail] = useState('');
  const [searching, setSearching] = useState(false);
  const [found, setFound] = useState(false);

  useEffect(() => {
    fetchEvent();
  }, [slug]);

  const fetchEvent = async () => {
    setLoading(true);

    const { data, error: fetchError } = await supabase
      .from('events')
      .select('*')
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle();

    if (fetchError || !data) {
      setError('Event not found or not published yet.');
      setLoading(false);
      return;
    }

    setEvent(data);
    setLoading(false);
  };

  const handleFindRSVP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event || !email) return;

    setSearching(true);

    const { data } = await supabase
      .from('guests')
      .select('id, rsvp_token')
      .eq('event_id', event.id)
      .eq('email', email)
      .maybeSingle();

    setSearching(false);

    if (data) {
      setFound(true);
      window.location.pathname = `/rsvp/${data.rsvp_token}`;
    } else {
      setError('No invitation found for this email. Please check your inbox for the invitation email.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="text-brand-cream">Loading...</div>
      </div>
    );
  }

  if (error && !event) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center px-4">
        <Card className="max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-serif text-brand-cream mb-2">Event Not Found</h2>
          <p className="text-brand-cream/60">{error}</p>
        </Card>
      </div>
    );
  }

  if (!event) return null;

  const daysUntil = getDaysUntilEvent(event.event_date);

  return (
    <div className="min-h-screen bg-brand-dark py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          {event.cover_url ? (
            <div className="w-full h-64 rounded-xl overflow-hidden mb-6">
              <img
                src={event.cover_url}
                alt={event.name}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="w-24 h-24 bg-brand-gold/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Calendar className="w-12 h-12 text-brand-gold" />
            </div>
          )}

          <h1 className="text-4xl md:text-5xl font-serif text-brand-cream mb-4">
            {event.name}
          </h1>
        </div>

        <Card className="mb-8 text-center">
          <div className="flex flex-wrap items-center justify-center gap-6 text-brand-cream/80 mb-4">
            {event.event_date && (
              <>
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-brand-gold" />
                  <span className="text-lg">{formatEventDate(event.event_date)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-brand-gold" />
                  <span className="text-lg">{formatEventTime(event.event_date)}</span>
                </div>
              </>
            )}
          </div>

          {event.location && (
            <div className="flex items-center justify-center gap-2 text-brand-cream/80">
              <MapPin className="w-5 h-5 text-brand-gold" />
              <span>{event.location}</span>
            </div>
          )}

          {daysUntil !== null && daysUntil > 0 && (
            <div className="mt-6">
              <div className="inline-block px-6 py-3 bg-brand-gold/20 rounded-full">
                <span className="text-brand-gold font-medium text-lg">
                  {daysUntil} days to go!
                </span>
              </div>
            </div>
          )}
        </Card>

        {event.description && (
          <Card className="mb-8">
            <h3 className="text-lg font-serif text-brand-cream mb-3">About This Event</h3>
            <p className="text-brand-cream/80 leading-relaxed">{event.description}</p>
          </Card>
        )}

        <Card>
          <h2 className="text-xl font-serif text-brand-cream mb-2 text-center">
            Respond to Your Invitation
          </h2>
          <p className="text-brand-cream/60 text-center mb-6">
            Enter the email address where you received your invitation
          </p>

          <form onSubmit={handleFindRSVP} className="space-y-4">
            <Input
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={<Send className="w-5 h-5" />}
              required
            />

            <Button type="submit" loading={searching} className="w-full">
              Find My RSVP
            </Button>
          </form>

          {error && event && (
            <div className="mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}
        </Card>

        <div className="text-center mt-8 text-brand-cream/40 text-sm">
          Powered by <span className="text-brand-gold">ListdIn</span>
        </div>
      </div>
    </div>
  );
}
