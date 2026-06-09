import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Mail, Send, Users, Clock, CheckCircle, XCircle, Filter
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { sendEmail, buildRSVPInvitationEmail, buildRSVPReminderEmail } from '../../lib/email';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { formatEventDate, getDaysUntilEvent, getRelativeTime } from '../../utils/helpers';
import type { Guest, Event, Communication } from '../../types/database';

export function Communications() {
  const { id: eventId } = useParams();
  const [event, setEvent] = useState<Event | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [communications, setCommunications] = useState<Communication[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed'>('pending');
  const [subject, setSubject] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [useCustomMessage, setUseCustomMessage] = useState(false);
  const [selectedGuests, setSelectedGuests] = useState<string[]>([]);
  const [sendResult, setSendResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    if (eventId) fetchData();
  }, [eventId]);

  const fetchData = async () => {
    setLoading(true);

    const { data: eventData } = await supabase
      .from('events')
      .select('*')
      .eq('id', eventId)
      .maybeSingle();

    if (eventData) {
      setEvent(eventData);
      setSubject(`You're invited to ${eventData.name}!`);
    }

    const { data: guestsData } = await supabase
      .from('guests')
      .select('*')
      .eq('event_id', eventId);

    if (guestsData) {
      setGuests(guestsData.filter(g => g.email));
    }

    const { data: commsData } = await supabase
      .from('communications')
      .select('*')
      .eq('event_id', eventId)
      .order('sent_at', { ascending: false });

    if (commsData) setCommunications(commsData);
    setLoading(false);
  };

  const filteredGuests = guests.filter(g => {
    if (filter === 'all') return true;
    return g.rsvp_status === filter;
  });

  const toggleGuest = (guestId: string) => {
    setSelectedGuests(prev =>
      prev.includes(guestId)
        ? prev.filter(id => id !== guestId)
        : [...prev, guestId]
    );
  };

  const toggleAll = () => {
    if (selectedGuests.length === filteredGuests.length) {
      setSelectedGuests([]);
    } else {
      setSelectedGuests(filteredGuests.map(g => g.id));
    }
  };

  const handleSendBatch = async () => {
    if (!event || selectedGuests.length === 0) return;

    setSending(true);
    setSendResult(null);

    const selectedGuestsData = guests.filter(g => selectedGuests.includes(g.id));
    const rsvpBaseUrl = `${window.location.origin}/rsvp`;

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const guest of selectedGuestsData) {
        if (!guest.email) continue;

        const rsvpUrl = `${rsvpBaseUrl}/${guest.rsvp_token}`;

        let html: string;
        let emailSubject: string;

        if (useCustomMessage) {
          html = customMessage.replace(/\{guest_name\}/g, `${guest.first_name} ${guest.last_name || ''}`);
          emailSubject = subject;
        } else if (guest.rsvp_status === 'pending') {
          html = buildRSVPInvitationEmail({
            guestName: `${guest.first_name} ${guest.last_name || ''}`,
            eventName: event.name,
            eventDate: event.event_date,
            eventLocation: event.location,
            rsvpUrl,
          });
          emailSubject = `You're invited to ${event.name}!`;
        } else {
          const daysUntil = getDaysUntilEvent(event.event_date) || 0;
          html = buildRSVPReminderEmail({
            guestName: `${guest.first_name} ${guest.last_name || ''}`,
            eventName: event.name,
            eventDate: event.event_date,
            rsvpUrl,
            daysRemaining: daysUntil,
          });
          emailSubject = `Reminder: ${event.name}`;
        }

        try {
          await sendEmail({
            to: guest.email,
            subject: emailSubject,
            html,
            guestId: guest.id,
            eventId: event.id,
          });
          successCount++;
        } catch (error) {
          console.error('Failed to send email to:', guest.email, error);
          errorCount++;
        }
      }

      setSendResult({
        success: errorCount === 0,
        message: `Sent ${successCount} email(s)${errorCount > 0 ? `, failed: ${errorCount}` : ''}`,
      });

      setSelectedGuests([]);
      fetchData();
    } catch (error) {
      setSendResult({
        success: false,
        message: 'Failed to send emails. Please try again.',
      });
    }

    setSending(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="text-brand-cream">Loading...</div>
      </div>
    );
  }

  return (
    <div className="px-4 py-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <Link to={`/events/${eventId}`} className="text-brand-cream/60 hover:text-brand-cream text-sm">
            ← Back to Event
          </Link>
          <h1 className="text-3xl font-serif text-brand-cream mt-2">Communications</h1>
          <p className="text-brand-cream/60 mt-1">{event?.name}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="mb-6">
            <div className="flex items-center gap-4 mb-6">
              <div className="flex gap-2 flex-1">
                <Button
                  variant={filter === 'pending' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => { setFilter('pending'); setSelectedGuests([]); }}
                >
                  <Clock className="w-4 h-4 mr-2" />
                  Pending Only
                </Button>
                <Button
                  variant={filter === 'confirmed' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => { setFilter('confirmed'); setSelectedGuests([]); }}
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirmed Only
                </Button>
                <Button
                  variant={filter === 'all' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => { setFilter('all'); setSelectedGuests([]); }}
                >
                  <Users className="w-4 h-4 mr-2" />
                  All Guests
                </Button>
              </div>
            </div>

            {sendResult && (
              <div className={`p-4 rounded-lg mb-4 ${sendResult.success ? 'bg-green-500/10 border border-green-500/30 text-green-400' : 'bg-red-500/10 border border-red-500/30 text-red-400'}`}>
                {sendResult.message}
              </div>
            )}

            {selectedGuests.length > 0 && (
              <Card className="bg-brand-dark-lighter mb-4 p-4">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-brand-cream">
                    {selectedGuests.length} guest(s) selected
                  </span>
                  <Button onClick={handleSendBatch} loading={sending}>
                    <Send className="w-4 h-4 mr-2" />
                    Send Emails
                  </Button>
                </div>

                <div className="space-y-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={useCustomMessage}
                      onChange={(e) => setUseCustomMessage(e.target.checked)}
                      className="w-4 h-4 rounded border-brand-gold/30 text-brand-gold focus:ring-brand-gold"
                    />
                    <span className="text-brand-cream text-sm">Use custom message</span>
                  </label>

                  {useCustomMessage && (
                    <>
                      <Input
                        label="Subject"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Email subject..."
                      />
                      <div>
                        <label className="block text-sm font-medium text-brand-cream mb-1.5">
                          Message
                        </label>
                        <textarea
                          value={customMessage}
                          onChange={(e) => setCustomMessage(e.target.value)}
                          placeholder="Type your message here. Use {guest_name} to personalize."
                          rows={6}
                          className="w-full px-4 py-3 bg-brand-dark-light border border-brand-gold/20 rounded-lg text-brand-cream placeholder:text-brand-cream/40 focus:outline-none focus:ring-2 focus:ring-brand-gold focus:border-transparent resize-none"
                        />
                      </div>
                    </>
                  )}
                </div>
              </Card>
            )}

            <div className="mb-4 flex items-center gap-3 border-b border-brand-gold/10 pb-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedGuests.length === filteredGuests.length && filteredGuests.length > 0}
                  onChange={toggleAll}
                  className="w-4 h-4 rounded border-brand-gold/30 text-brand-gold focus:ring-brand-gold"
                />
                <span className="text-brand-cream/60 text-sm">Select All ({filteredGuests.length})</span>
              </label>
            </div>

            <div className="space-y-2 max-h-[400px] overflow-y-auto custom-scrollbar">
              {filteredGuests.map(guest => (
                <label
                  key={guest.id}
                  className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                    selectedGuests.includes(guest.id)
                      ? 'bg-brand-gold/10 border border-brand-gold/30'
                      : 'hover:bg-brand-dark-lighter'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedGuests.includes(guest.id)}
                    onChange={() => toggleGuest(guest.id)}
                    className="w-4 h-4 rounded border-brand-gold/30 text-brand-gold focus:ring-brand-gold"
                  />
                  <div className="flex-1">
                    <div className="text-brand-cream">
                      {guest.first_name} {guest.last_name}
                    </div>
                    <div className="text-brand-cream/60 text-sm">{guest.email}</div>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium capitalize ${
                    guest.rsvp_status === 'confirmed' ? 'bg-green-500/20 text-green-400' :
                    guest.rsvp_status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {guest.rsvp_status}
                  </span>
                </label>
              ))}

              {filteredGuests.length === 0 && (
                <div className="text-center py-8 text-brand-cream/40">
                  No guests match the current filter
                </div>
              )}
            </div>
          </Card>
        </div>

        <div>
          <Card>
            <h3 className="text-lg font-serif text-brand-cream mb-4">Recent Communications</h3>
            {communications.length === 0 ? (
              <div className="text-center py-6 text-brand-cream/40">
                No communications sent yet
              </div>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar">
                {communications.map(comm => (
                  <div key={comm.id} className="text-sm border-b border-brand-gold/10 pb-3 last:border-0">
                    <div className="flex items-center gap-2 text-brand-cream mb-1">
                      <Mail className="w-3 h-3 text-brand-gold" />
                      <span>{comm.subject || 'Invitation'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-brand-cream/60 text-xs">
                      <span>{comm.type}</span>
                      <span>•</span>
                      <span>{getRelativeTime(comm.sent_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
