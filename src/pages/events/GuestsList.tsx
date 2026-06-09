import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Users, Search, Plus, Upload, Download,
  Mail, Phone, Edit, Trash2, CheckCircle2, XCircle, Clock, Copy, Check
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import type { Guest, RSVPStatus } from '../../types/database';

export function GuestsList() {
  const { id: eventId } = useParams();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [guests, setGuests] = useState<Guest[]>([]);
  const [event, setEvent] = useState<{ name: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<RSVPStatus | ''>('');
  const [filterGroup, setFilterGroup] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [newGuest, setNewGuest] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    group_label: '',
    plus_ones: 0,
    dietary_notes: '',
    notes: '',
  });

  useEffect(() => {
    if (eventId) {
      fetchEvent();
      fetchGuests();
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
    setLoading(true);

    const { data, error } = await supabase
      .from('guests')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setGuests(data);
    }

    setLoading(false);
  };

  const handleCopyRSVPLink = (guest: Guest) => {
    const link = `${window.location.origin}/rsvp/${guest.rsvp_token}`;
    navigator.clipboard.writeText(link);
    setCopiedId(guest.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();

    const { error } = await supabase
      .from('guests')
      .insert({
        event_id: eventId,
        ...newGuest,
        last_name: newGuest.last_name || null,
        email: newGuest.email || null,
        phone: newGuest.phone || null,
        group_label: newGuest.group_label || null,
        dietary_notes: newGuest.dietary_notes || null,
        notes: newGuest.notes || null,
      });

    if (!error) {
      setShowAddModal(false);
      setNewGuest({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        group_label: '',
        plus_ones: 0,
        dietary_notes: '',
        notes: '',
      });
      fetchGuests();
    }
  };

  const handleUpdateGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGuest) return;

    const { error } = await supabase
      .from('guests')
      .update({
        ...editingGuest,
        last_name: editingGuest.last_name || null,
        email: editingGuest.email || null,
        phone: editingGuest.phone || null,
        group_label: editingGuest.group_label || null,
        dietary_notes: editingGuest.dietary_notes || null,
        notes: editingGuest.notes || null,
      })
      .eq('id', editingGuest.id);

    if (!error) {
      setEditingGuest(null);
      fetchGuests();
    }
  };

  const handleDeleteGuest = async (guestId: string) => {
    if (!confirm('Are you sure you want to delete this guest?')) return;

    const { error } = await supabase
      .from('guests')
      .delete()
      .eq('id', guestId);

    if (!error) {
      fetchGuests();
    }
  };

  const handleUpdateRSVPStatus = async (guestId: string, status: RSVPStatus) => {
    const { error } = await supabase
      .from('guests')
      .update({
        rsvp_status: status,
        rsvp_responded_at: new Date().toISOString(),
      })
      .eq('id', guestId);

    if (!error) {
      fetchGuests();
    }
  };

  const handleCSVImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    const lines = text.split('\n').filter(line => line.trim());
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());

    const guestsToAdd = lines.slice(1).map(line => {
      const values = line.split(',').map(v => v.trim());
      const guest: Record<string, string | number> = {
        event_id: eventId!,
        rsvp_status: 'pending',
      };

      headers.forEach((header, index) => {
        if (header === 'first_name' || header === 'nombre') {
          guest.first_name = values[index] || '';
        } else if (header === 'last_name' || header === 'apellido') {
          guest.last_name = values[index] || null;
        } else if (header === 'email' || header === 'correo') {
          guest.email = values[index] || null;
        } else if (header === 'phone' || header === 'telefono' || header === 'teléfono') {
          guest.phone = values[index] || null;
        } else if (header === 'group' || header === 'grupo') {
          guest.group_label = values[index] || null;
        } else if (header === 'plus_ones' || header === 'acompañantes') {
          guest.plus_ones = parseInt(values[index]) || 0;
        }
      });

      return guest;
    }).filter(g => g.first_name);

    if (guestsToAdd.length > 0) {
      const { error } = await supabase
        .from('guests')
        .insert(guestsToAdd);

      if (!error) {
        fetchGuests();
      }
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCSVExport = () => {
    const headers = ['first_name', 'last_name', 'email', 'phone', 'group', 'rsvp_status', 'plus_ones', 'dietary_notes'];
    const csvContent = [
      headers.join(','),
      ...guests.map(g => [
        g.first_name,
        g.last_name || '',
        g.email || '',
        g.phone || '',
        g.group_label || '',
        g.rsvp_status,
        g.plus_ones,
        (g.dietary_notes || '').replace(/,/g, ';'),
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${event?.name || 'guests'}_guests.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const filteredGuests = guests.filter(g => {
    const matchesSearch = !search ||
      `${g.first_name} ${g.last_name || ''}`.toLowerCase().includes(search.toLowerCase()) ||
      g.email?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = !filterStatus || g.rsvp_status === filterStatus;
    const matchesGroup = !filterGroup || g.group_label === filterGroup;

    return matchesSearch && matchesStatus && matchesGroup;
  });

  const groups = [...new Set(guests.map(g => g.group_label).filter(Boolean))];

  const rsvpStats = {
    total: guests.length,
    confirmed: guests.filter(g => g.rsvp_status === 'confirmed').length,
    pending: guests.filter(g => g.rsvp_status === 'pending').length,
    declined: guests.filter(g => g.rsvp_status === 'declined').length,
    waitlist: guests.filter(g => g.rsvp_status === 'waitlist').length,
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
          <Link to={`/events/${eventId}`} className="text-brand-cream/60 hover:text-brand-cream text-sm">
            ← Back to Event
          </Link>
          <h1 className="text-3xl font-serif text-brand-cream mt-2">Guest List</h1>
          <p className="text-brand-cream/60 mt-1">{event?.name}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={handleCSVExport}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Button onClick={() => fileInputRef.current?.click()}>
            <Upload className="w-4 h-4 mr-2" />
            Import CSV
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleCSVImport}
            className="hidden"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card className="p-4">
          <div className="text-brand-cream/60 text-sm">Total</div>
          <div className="text-2xl font-medium text-brand-cream">{rsvpStats.total}</div>
        </Card>
        <Card className="p-4">
          <div className="text-brand-cream/60 text-sm flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-green-400" /> Confirmed
          </div>
          <div className="text-2xl font-medium text-green-400">{rsvpStats.confirmed}</div>
        </Card>
        <Card className="p-4">
          <div className="text-brand-cream/60 text-sm flex items-center gap-1">
            <Clock className="w-3 h-3 text-yellow-400" /> Pending
          </div>
          <div className="text-2xl font-medium text-yellow-400">{rsvpStats.pending}</div>
        </Card>
        <Card className="p-4">
          <div className="text-brand-cream/60 text-sm flex items-center gap-1">
            <XCircle className="w-3 h-3 text-red-400" /> Declined
          </div>
          <div className="text-2xl font-medium text-red-400">{rsvpStats.declined}</div>
        </Card>
      </div>

      <Card className="mb-6">
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div className="flex-1 flex flex-col md:flex-row gap-3 w-full">
            <div className="flex-1">
              <Input
                placeholder="Search guests..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                icon={<Search className="w-5 h-5" />}
              />
            </div>
            <div className="flex gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as RSVPStatus | '')}
                className="px-3 py-2 bg-brand-dark-light border border-brand-gold/20 rounded-lg text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-gold"
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="declined">Declined</option>
                <option value="waitlist">Waitlist</option>
              </select>

              {groups.length > 0 && (
                <select
                  value={filterGroup}
                  onChange={(e) => setFilterGroup(e.target.value)}
                  className="px-3 py-2 bg-brand-dark-light border border-brand-gold/20 rounded-lg text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-gold"
                >
                  <option value="">All Groups</option>
                  {groups.map(group => (
                    <option key={group} value={group}>{group}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <Button onClick={() => setShowAddModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Guest
          </Button>
        </div>
      </Card>

      {filteredGuests.length === 0 ? (
        <Card className="text-center py-12">
          <Users className="w-12 h-12 text-brand-gold/40 mx-auto mb-4" />
          <h3 className="text-xl font-serif text-brand-cream mb-2">No guests found</h3>
          <p className="text-brand-cream/60 mb-6">
            {guests.length === 0
              ? 'Add your first guest or import a CSV file'
              : 'Try adjusting your search or filters'}
          </p>
          {guests.length === 0 && (
            <Button onClick={() => setShowAddModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add First Guest
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredGuests.map(guest => (
            <Card key={guest.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-brand-gold/20 flex items-center justify-center text-brand-gold font-medium">
                  {guest.first_name[0]}{guest.last_name?.[0] || ''}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-brand-cream font-medium">
                      {guest.first_name} {guest.last_name}
                    </span>
                    <span className={`
                      px-2 py-0.5 rounded text-xs font-medium capitalize
                      ${guest.rsvp_status === 'confirmed' ? 'bg-green-500/20 text-green-400' :
                        guest.rsvp_status === 'declined' ? 'bg-red-500/20 text-red-400' :
                        guest.rsvp_status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-brand-gold/20 text-brand-gold'}
                    `}>
                      {guest.rsvp_status}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 mt-1 text-sm text-brand-cream/60">
                    {guest.email && (
                      <span className="flex items-center gap-1">
                        <Mail className="w-3 h-3" /> {guest.email}
                      </span>
                    )}
                    {guest.phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {guest.phone}
                      </span>
                    )}
                    {guest.group_label && (
                      <span className="px-2 py-0.5 bg-brand-dark-lighter rounded text-xs">
                        {guest.group_label}
                      </span>
                    )}
                    {guest.plus_ones > 0 && (
                      <span className="text-brand-gold">+{guest.plus_ones}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopyRSVPLink(guest)}
                  className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-brand-dark-lighter border border-brand-gold/20 rounded-lg transition-colors"
                >
                  {copiedId === guest.id ? (
                    <>
                      <Check className="w-4 h-4 text-green-400" />
                      <span className="text-xs text-green-400">¡Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-brand-cream/60" />
                      <span className="text-xs text-brand-cream/60">Link RSVP</span>
                    </>
                  )}
                </button>

                <select
                  value={guest.rsvp_status}
                  onChange={(e) => handleUpdateRSVPStatus(guest.id, e.target.value as RSVPStatus)}
                  className="px-3 py-1.5 bg-brand-dark-light border border-brand-gold/20 rounded-lg text-brand-cream text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="declined">Declined</option>
                  <option value="waitlist">Waitlist</option>
                </select>

                <button
                  onClick={() => setEditingGuest(guest)}
                  className="p-2 hover:bg-brand-dark-lighter rounded-lg transition-colors"
                >
                  <Edit className="w-4 h-4 text-brand-cream/60" />
                </button>

                <button
                  onClick={() => handleDeleteGuest(guest.id)}
                  className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-red-400" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {(showAddModal || editingGuest) && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-serif text-brand-cream mb-6">
              {editingGuest ? 'Edit Guest' : 'Add New Guest'}
            </h2>

            <form onSubmit={editingGuest ? handleUpdateGuest : handleAddGuest} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="First Name *"
                  value={editingGuest ? editingGuest.first_name : newGuest.first_name}
                  onChange={(e) => editingGuest
                    ? setEditingGuest(prev => prev ? { ...prev, first_name: e.target.value } : null)
                    : setNewGuest(prev => ({ ...prev, first_name: e.target.value }))}
                  required
                />
                <Input
                  label="Last Name"
                  value={editingGuest ? editingGuest.last_name || '' : newGuest.last_name}
                  onChange={(e) => editingGuest
                    ? setEditingGuest(prev => prev ? { ...prev, last_name: e.target.value || null } : null)
                    : setNewGuest(prev => ({ ...prev, last_name: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Email"
                  type="email"
                  value={editingGuest ? editingGuest.email || '' : newGuest.email}
                  onChange={(e) => editingGuest
                    ? setEditingGuest(prev => prev ? { ...prev, email: e.target.value || null } : null)
                    : setNewGuest(prev => ({ ...prev, email: e.target.value }))}
                />
                <Input
                  label="Phone"
                  value={editingGuest ? editingGuest.phone || '' : newGuest.phone}
                  onChange={(e) => editingGuest
                    ? setEditingGuest(prev => prev ? { ...prev, phone: e.target.value || null } : null)
                    : setNewGuest(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Group"
                  placeholder="e.g., Family, Friends, VIP"
                  value={editingGuest ? editingGuest.group_label || '' : newGuest.group_label}
                  onChange={(e) => editingGuest
                    ? setEditingGuest(prev => prev ? { ...prev, group_label: e.target.value || null } : null)
                    : setNewGuest(prev => ({ ...prev, group_label: e.target.value }))}
                />
                <Input
                  label="Plus Ones"
                  type="number"
                  min="0"
                  value={editingGuest ? editingGuest.plus_ones : newGuest.plus_ones}
                  onChange={(e) => editingGuest
                    ? setEditingGuest(prev => prev ? { ...prev, plus_ones: parseInt(e.target.value) || 0 } : null)
                    : setNewGuest(prev => ({ ...prev, plus_ones: parseInt(e.target.value) || 0 }))}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-brand-cream mb-1.5">
                  Dietary Notes
                </label>
                <textarea
                  value={editingGuest ? editingGuest.dietary_notes || '' : newGuest.dietary_notes}
                  onChange={(e) => editingGuest
                    ? setEditingGuest(prev => prev ? { ...prev, dietary_notes: e.target.value || null } : null)
                    : setNewGuest(prev => ({ ...prev, dietary_notes: e.target.value }))}
                  placeholder="Allergies, restrictions, preferences..."
                  rows={2}
                  className="w-full px-4 py-3 bg-brand-dark-light border border-brand-gold/20 rounded-lg text-brand-cream placeholder:text-brand-cream/40 focus:outline-none focus:ring-2 focus:ring-brand-gold focus:border-transparent resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-brand-cream mb-1.5">
                  Notes
                </label>
                <textarea
                  value={editingGuest ? editingGuest.notes || '' : newGuest.notes}
                  onChange={(e) => editingGuest
                    ? setEditingGuest(prev => prev ? { ...prev, notes: e.target.value || null } : null)
                    : setNewGuest(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional notes..."
                  rows={2}
                  className="w-full px-4 py-3 bg-brand-dark-light border border-brand-gold/20 rounded-lg text-brand-cream placeholder:text-brand-cream/40 focus:outline-none focus:ring-2 focus:ring-brand-gold focus:border-transparent resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingGuest(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingGuest ? 'Save Changes' : 'Add Guest'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}