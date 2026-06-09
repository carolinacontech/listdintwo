import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Search, UserCheck, Users, CheckCircle2, Clock, XCircle, QrCode, Camera
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import type { Guest, Checkin } from '../../types/database';

interface GuestWithCheckin extends Guest {
  checkin: Checkin | null;
}

export function CheckIn() {
  const { id: eventId } = useParams();
  const [event, setEvent] = useState<{ name: string } | null>(null);
  const [guests, setGuests] = useState<GuestWithCheckin[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stats, setStats] = useState({ confirmed: 0, checkedIn: 0 });

  useEffect(() => {
    if (eventId) {
      fetchEvent();
      fetchGuests();
      const interval = setInterval(fetchGuests, 30000);
      return () => clearInterval(interval);
    }
  }, [eventId]);

  const fetchEvent = async () => {
    const { data } = await supabase
      .from('events')
      .select('name')
      .eq('id', eventId)
      .maybeSingle();

    if (data) setEvent(data);
  };

  const fetchGuests = async () => {
    const { data: guestsData } = await supabase
      .from('guests')
      .select('*')
      .eq('event_id', eventId)
      .eq('rsvp_status', 'confirmed')
      .order('first_name');

    const { data: checkinsData } = await supabase
      .from('checkins')
      .select('*')
      .eq('guest_id', guestsData?.map(g => g.id) || []);

    const checkinsMap = new Map<string, Checkin>();
    checkinsData?.forEach(c => checkinsMap.set(c.guest_id, c));

    const guestsWithCheckin = guestsData?.map(g => ({
      ...g,
      checkin: checkinsMap.get(g.id) || null,
    })) || [];

    setGuests(guestsWithCheckin);
    setStats({
      confirmed: guestsWithCheckin.length,
      checkedIn: guestsWithCheckin.filter(g => g.checkin).length,
    });

    setLoading(false);
  };

  const handleCheckIn = async (guestId: string) => {
    const { error } = await supabase
      .from('checkins')
      .insert({
        guest_id: guestId,
        checked_in_by: 'staff',
      });

    if (!error) {
      fetchGuests();
    }
  };

  const handleUndoCheckIn = async (guestId: string) => {
    const { error } = await supabase
      .from('checkins')
      .delete()
      .eq('guest_id', guestId);

    if (!error) {
      fetchGuests();
    }
  };

  const filteredGuests = guests.filter(g => {
    const fullName = `${g.first_name} ${g.last_name || ''}`.toLowerCase();
    return fullName.includes(search.toLowerCase());
  });

  const checkedInGuests = filteredGuests.filter(g => g.checkin);
  const notCheckedInGuests = filteredGuests.filter(g => !g.checkin);

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="text-brand-cream">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-dark py-4 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <Link to={`/events/${eventId}`} className="text-brand-cream/60 hover:text-brand-cream text-sm">
              ← Back to Event
            </Link>
            <h1 className="text-2xl font-serif text-brand-cream mt-1">Check-In</h1>
            <p className="text-brand-cream/60 text-sm">{event?.name}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <Card className="p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <CheckCircle2 className="w-5 h-5 text-green-400" />
              <span className="text-brand-cream/60 text-sm">Checked In</span>
            </div>
            <div className="text-3xl font-medium text-green-400">
              {stats.checkedIn} / {stats.confirmed}
            </div>
          </Card>

          <Card className="p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Clock className="w-5 h-5 text-yellow-400" />
              <span className="text-brand-cream/60 text-sm">Remaining</span>
            </div>
            <div className="text-3xl font-medium text-yellow-400">
              {stats.confirmed - stats.checkedIn}
            </div>
          </Card>
        </div>

        <Card className="mb-6 p-4">
          <Input
            placeholder="Search by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            icon={<Search className="w-5 h-5" />}
          />
        </Card>

        {filteredGuests.length === 0 ? (
          <Card className="text-center py-12">
            <Users className="w-12 h-12 text-brand-gold/40 mx-auto mb-4" />
            <h3 className="text-xl font-serif text-brand-cream mb-2">No confirmed guests yet</h3>
            <p className="text-brand-cream/60">
              There are no confirmed guests to check in
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {search === '' ? (
              <>
                <div>
                  <h3 className="text-sm font-medium text-brand-cream/60 mb-2">
                    Awaiting Check-In ({notCheckedInGuests.length})
                  </h3>
                  <div className="space-y-2">
                    {notCheckedInGuests.map(guest => (
                      <Card key={guest.id} className="flex items-center justify-between p-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-brand-gold/20 flex items-center justify-center text-brand-gold font-medium text-sm">
                            {guest.first_name[0]}{guest.last_name?.[0] || ''}
                          </div>
                          <div>
                            <div className="text-brand-cream font-medium">
                              {guest.first_name} {guest.last_name}
                            </div>
                            {guest.confirmed_plus_ones > 0 && (
                              <div className="text-brand-cream/60 text-sm">
                                +{guest.confirmed_plus_ones} guest(s)
                              </div>
                            )}
                          </div>
                        </div>
                        <Button onClick={() => handleCheckIn(guest.id)}>
                          <UserCheck className="w-4 h-4 mr-2" />
                          Check In
                        </Button>
                      </Card>
                    ))}
                  </div>
                </div>

                {checkedInGuests.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-green-400/80 mb-2">
                      Already Checked In ({checkedInGuests.length})
                    </h3>
                    <div className="space-y-2">
                      {checkedInGuests.map(guest => (
                        <Card key={guest.id} className="flex items-center justify-between p-3 bg-green-500/5 border-green-500/20">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center text-green-400 font-medium text-sm">
                              {guest.first_name[0]}{guest.last_name?.[0] || ''}
                            </div>
                            <div>
                              <div className="text-brand-cream font-medium">
                                {guest.first_name} {guest.last_name}
                              </div>
                              <div className="text-green-400 text-sm">
                                Checked in at {new Date(guest.checkin!.checked_in_at).toLocaleTimeString()}
                              </div>
                            </div>
                          </div>
                          <Button variant="ghost" onClick={() => handleUndoCheckIn(guest.id)}>
                            Undo
                          </Button>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-2">
                {filteredGuests.map(guest => (
                  <Card
                    key={guest.id}
                    className={`flex items-center justify-between p-3 ${
                      guest.checkin ? 'bg-green-500/5 border-green-500/20' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-medium text-sm ${
                        guest.checkin ? 'bg-green-500/20 text-green-400' : 'bg-brand-gold/20 text-brand-gold'
                      }`}>
                        {guest.first_name[0]}{guest.last_name?.[0] || ''}
                      </div>
                      <div>
                        <div className="text-brand-cream font-medium">
                          {guest.first_name} {guest.last_name}
                        </div>
                        {guest.confirmed_plus_ones > 0 && (
                          <div className="text-brand-cream/60 text-sm">
                            +{guest.confirmed_plus_ones} guest(s)
                          </div>
                        )}
                        {guest.checkin && (
                          <div className="text-green-400 text-sm">
                            <CheckCircle2 className="w-3 h-3 inline mr-1" />
                            Checked in
                          </div>
                        )}
                      </div>
                    </div>
                    {guest.checkin ? (
                      <Button variant="ghost" onClick={() => handleUndoCheckIn(guest.id)}>
                        Undo
                      </Button>
                    ) : (
                      <Button onClick={() => handleCheckIn(guest.id)}>
                        <UserCheck className="w-4 h-4 mr-2" />
                        Check In
                      </Button>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
