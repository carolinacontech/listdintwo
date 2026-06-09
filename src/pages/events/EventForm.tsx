import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, FileText, Upload, Globe, PartyPopper, Building2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { generateSlug, makeSlugUnique } from '../../utils/helpers';
import type { EventType, EventStatus } from '../../types/database';

export function EventForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEditing = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditing);
  const [formData, setFormData] = useState({
    name: '',
    type: '' as EventType | '',
    event_date: '',
    event_time: '',
    location: '',
    description: '',
    status: 'draft' as EventStatus,
    cover_url: '',
  });

  useEffect(() => {
    if (isEditing && id) {
      fetchEvent();
    }
  }, [id]);

  const fetchEvent = async () => {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error || !data) {
      navigate('/dashboard');
      return;
    }

    const eventDate = data.event_date ? new Date(data.event_date) : null;
    setFormData({
      name: data.name,
      type: data.type || '',
      event_date: eventDate ? eventDate.toISOString().split('T')[0] : '',
      event_time: eventDate ? eventDate.toTimeString().slice(0, 5) : '',
      location: data.location || '',
      description: data.description || '',
      status: data.status,
      cover_url: data.cover_url || '',
    });

    setFetching(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const combinedDatetime = formData.event_date
      ? new Date(`${formData.event_date}T${formData.event_time || '00:00:00'}`)
      : null;

    if (isEditing && id) {
      const { error } = await supabase
        .from('events')
        .update({
          name: formData.name,
          type: formData.type || null,
          event_date: combinedDatetime?.toISOString() || null,
          location: formData.location || null,
          description: formData.description || null,
          status: formData.status,
          cover_url: formData.cover_url || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) {
        console.error('Error updating event:', error);
        setLoading(false);
        return;
      }
    } else {
      const baseSlug = generateSlug(formData.name);
      const slug = makeSlugUnique(baseSlug);

      const { error } = await supabase
        .from('events')
        .insert({
          organizer_id: user!.id,
          name: formData.name,
          slug,
          type: formData.type || null,
          event_date: combinedDatetime?.toISOString() || null,
          location: formData.location || null,
          description: formData.description || null,
          status: formData.status,
          cover_url: formData.cover_url || null,
        });

      if (error) {
        console.error('Error creating event:', error);
        setLoading(false);
        return;
      }
    }

    navigate('/dashboard');
  };

  if (fetching) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="text-brand-cream">Loading...</div>
      </div>
    );
  }

  return (
    <div className="px-4 py-8 max-w-3xl mx-auto">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-brand-cream/60 hover:text-brand-cream transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="mb-8">
        <h1 className="text-3xl font-serif text-brand-cream">
          {isEditing ? 'Edit Event' : 'Create New Event'}
        </h1>
        <p className="text-brand-cream/60 mt-1">
          {isEditing ? 'Update your event details' : 'Fill in the details for your new event'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <div className="space-y-6">
            <Input
              label="Event Name *"
              placeholder="e.g., Sarah & John's Wedding"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              required
            />

            <div>
              <label className="block text-sm font-medium text-brand-cream mb-1.5">
                Event Type
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {(['wedding', 'conference', 'party', 'corporate'] as EventType[]).map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, type: prev.type === type ? '' : type }))}
                    className={`
                      flex flex-col items-center gap-2 p-3 rounded-lg border transition-all
                      ${formData.type === type
                        ? 'border-brand-gold bg-brand-gold/10 text-brand-gold'
                        : 'border-brand-gold/20 hover:border-brand-gold/40 text-brand-cream/60'
                      }
                    `}
                  >
                    {type === 'wedding' && <PartyPopper className="w-5 h-5" />}
                    {type === 'conference' && <Building2 className="w-5 h-5" />}
                    {type === 'party' && <PartyPopper className="w-5 h-5" />}
                    {type === 'corporate' && <Building2 className="w-5 h-5" />}
                    <span className="text-xs font-medium capitalize">{type}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Date"
                type="date"
                value={formData.event_date}
                onChange={(e) => setFormData(prev => ({ ...prev, event_date: e.target.value }))}
                icon={<Calendar className="w-5 h-5" />}
              />

              <Input
                label="Time"
                type="time"
                value={formData.event_time}
                onChange={(e) => setFormData(prev => ({ ...prev, event_time: e.target.value }))}
              />
            </div>

            <Input
              label="Location"
              placeholder="e.g., Grand Ballroom, Ritz Hotel"
              value={formData.location}
              onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
              icon={<MapPin className="w-5 h-5" />}
            />

            <div>
              <label className="block text-sm font-medium text-brand-cream mb-1.5">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Brief description of your event..."
                rows={4}
                className="w-full px-4 py-3 bg-brand-dark-light border border-brand-gold/20 rounded-lg text-brand-cream placeholder:text-brand-cream/40 focus:outline-none focus:ring-2 focus:ring-brand-gold focus:border-transparent resize-none"
              />
            </div>
          </div>
        </Card>

        <Card>
          <h3 className="text-lg font-serif text-brand-cream mb-4">_cover Image</h3>
          <div className="space-y-4">
            {formData.cover_url ? (
              <div className="relative">
                <img
                  src={formData.cover_url}
                  alt="Event cover"
                  className="w-full h-48 object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, cover_url: '' }))}
                  className="absolute top-2 right-2 px-3 py-1 bg-red-500 text-white rounded-md text-sm hover:bg-red-600 transition-colors"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-brand-gold/20 rounded-lg p-8 text-center">
                <Upload className="w-10 h-10 text-brand-gold/40 mx-auto mb-3" />
                <p className="text-brand-cream/60 mb-2">Add a cover image for your event</p>
                <Input
                  placeholder="https://images.unsplash.com/photo-..."
                  value={formData.cover_url}
                  onChange={(e) => setFormData(prev => ({ ...prev, cover_url: e.target.value }))}
                  icon={<Globe className="w-5 h-5" />}
                />
              </div>
            )}
          </div>
        </Card>

        <Card>
          <h3 className="text-lg font-serif text-brand-cream mb-4">Event Status</h3>
          <div className="grid grid-cols-3 gap-3">
            {(['draft', 'published', 'finished'] as EventStatus[]).map(status => (
              <button
                key={status}
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, status }))}
                className={`
                  px-4 py-3 rounded-lg border text-sm font-medium transition-all capitalize
                  ${formData.status === status
                    ? 'border-brand-gold bg-brand-gold/10 text-brand-gold'
                    : 'border-brand-gold/20 hover:border-brand-gold/40 text-brand-cream/60'
                  }
                `}
              >
                {status}
              </button>
            ))}
          </div>
        </Card>

        <div className="flex justify-end gap-4">
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {isEditing ? 'Save Changes' : 'Create Event'}
          </Button>
        </div>
      </form>
    </div>
  );
}
