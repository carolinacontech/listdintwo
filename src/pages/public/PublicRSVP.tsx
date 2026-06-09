import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Calendar, MapPin, CheckCircle2, XCircle, Clock, Send, AlertCircle, Users, Grid3X3
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { formatEventDate, formatEventTime, getDaysUntilEvent } from '../../utils/helpers';
import type { Guest, Event } from '../../types/database';

interface RSVPData {
  guest: Guest;
  event: Event;
  tableName: string | null;
}

export function PublicRSVP() {
  const { token } = useParams();

  const [data, setData] = useState<RSVPData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [editingRSVP, setEditingRSVP] = useState(false);

  const [response, setResponse] = useState<'confirmed' | 'declined' | null>(null);
  const [confirmedPlusOnes, setConfirmedPlusOnes] = useState(0);
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');

  useEffect(() => {
    fetchRSVPData();
  }, [token]);

  const fetchRSVPData = async () => {
    setLoading(true);

    if (!token) {
      setError('Link de RSVP inválido');
      setLoading(false);
      return;
    }

    const { data: guestData, error: fetchError } = await supabase
      .from('guests')
      .select('*, events!inner(*)')
      .eq('rsvp_token', token)
      .maybeSingle();

    if (fetchError || !guestData) {
      setError('Link de RSVP inválido. Por favor verifica tu invitación.');
      setLoading(false);
      return;
    }

    const event = guestData.events as unknown as Event;
    const guest = { ...guestData } as Guest;
    delete (guest as Record<string, unknown>).events;

    // Buscar mesa asignada
    let tableName: string | null = null;
    const { data: assignmentData } = await supabase
      .from('seat_assignments')
      .select('table_id')
      .eq('guest_id', guest.id)
      .maybeSingle();

    if (assignmentData?.table_id) {
      const { data: tableData } = await supabase
        .from('tables')
        .select('name')
        .eq('id', assignmentData.table_id)
        .maybeSingle();

      tableName = tableData?.name || null;
    }

    setData({ guest, event, tableName });
    setConfirmedPlusOnes(guest.confirmed_plus_ones || 0);
    setDietaryNotes(guest.dietary_notes || '');
    setAdditionalNotes(guest.notes || '');

    if (guest.rsvp_status !== 'pending') {
      setSubmitted(true);
      setResponse(guest.rsvp_status === 'confirmed' ? 'confirmed' : 'declined');
    }

    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !response) return;

    setSubmitting(true);

    const { error: updateError } = await supabase
      .from('guests')
      .update({
        rsvp_status: response,
        confirmed_plus_ones: response === 'confirmed' ? confirmedPlusOnes : 0,
        dietary_notes: dietaryNotes || null,
        notes: additionalNotes || null,
        rsvp_responded_at: new Date().toISOString(),
      })
      .eq('id', data.guest.id);

    if (updateError) {
      setError('Error al enviar RSVP. Por favor intenta de nuevo.');
      setSubmitting(false);
      return;
    }

    setData(prev => prev ? {
      ...prev,
      guest: {
        ...prev.guest,
        rsvp_status: response,
        confirmed_plus_ones: response === 'confirmed' ? confirmedPlusOnes : 0,
      }
    } : null);

    setSubmitted(true);
    setEditingRSVP(false);
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="text-brand-cream">Cargando...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center px-4">
        <Card className="max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-serif text-brand-cream mb-2">RSVP no encontrado</h2>
          <p className="text-brand-cream/60">{error}</p>
        </Card>
      </div>
    );
  }

  if (!data) return null;

  const { event, guest, tableName } = data;
  const daysUntil = getDaysUntilEvent(event.event_date);

  const rsvpForm = (
    <Card className="mt-6">
      <h2 className="text-xl font-serif text-brand-cream mb-6 text-center">
        ¿Asistirás?
      </h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setResponse('confirmed')}
            className={`p-6 rounded-lg border-2 transition-all text-center ${
              response === 'confirmed'
                ? 'border-green-500 bg-green-500/10'
                : 'border-brand-gold/20 hover:border-green-500/50'
            }`}
          >
            <CheckCircle2 className={`w-8 h-8 mx-auto mb-2 ${response === 'confirmed' ? 'text-green-400' : 'text-brand-cream/40'}`} />
            <span className={`font-medium ${response === 'confirmed' ? 'text-green-400' : 'text-brand-cream'}`}>
              Asistiré
            </span>
          </button>

          <button
            type="button"
            onClick={() => setResponse('declined')}
            className={`p-6 rounded-lg border-2 transition-all text-center ${
              response === 'declined'
                ? 'border-red-500 bg-red-500/10'
                : 'border-brand-gold/20 hover:border-red-500/50'
            }`}
          >
            <XCircle className={`w-8 h-8 mx-auto mb-2 ${response === 'declined' ? 'text-red-400' : 'text-brand-cream/40'}`} />
            <span className={`font-medium ${response === 'declined' ? 'text-red-400' : 'text-brand-cream'}`}>
              No podré asistir
            </span>
          </button>
        </div>

        {response === 'confirmed' && guest.plus_ones > 0 && (
          <div className="bg-brand-dark-lighter rounded-lg p-4">
            <label className="flex items-center gap-2 text-brand-cream mb-3">
              <Users className="w-5 h-5 text-brand-gold" />
              Acompañantes
            </label>
            <p className="text-brand-cream/60 text-sm mb-3">
              Puedes traer hasta {guest.plus_ones} acompañante{guest.plus_ones > 1 ? 's' : ''}.
            </p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setConfirmedPlusOnes(Math.max(0, confirmedPlusOnes - 1))}
                className="w-10 h-10 rounded-lg bg-brand-dark-light border border-brand-gold/20 flex items-center justify-center text-brand-cream hover:border-brand-gold transition-colors"
              >
                -
              </button>
              <span className="text-2xl font-medium text-brand-cream w-12 text-center">
                {confirmedPlusOnes}
              </span>
              <button
                type="button"
                onClick={() => setConfirmedPlusOnes(Math.min(guest.plus_ones, confirmedPlusOnes + 1))}
                className="w-10 h-10 rounded-lg bg-brand-dark-light border border-brand-gold/20 flex items-center justify-center text-brand-cream hover:border-brand-gold transition-colors"
              >
                +
              </button>
            </div>
          </div>
        )}

        {response === 'confirmed' && (
          <>
            <div>
              <label className="block text-sm font-medium text-brand-cream mb-1.5">
                Restricciones o alergias alimentarias
              </label>
              <textarea
                value={dietaryNotes}
                onChange={(e) => setDietaryNotes(e.target.value)}
                placeholder="Cuéntanos si tienes alguna restricción alimentaria..."
                rows={2}
                className="w-full px-4 py-3 bg-brand-dark-light border border-brand-gold/20 rounded-lg text-brand-cream placeholder:text-brand-cream/40 focus:outline-none focus:ring-2 focus:ring-brand-gold focus:border-transparent resize-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-cream mb-1.5">
                Notas adicionales
              </label>
              <textarea
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="¿Alguna otra información que quieras compartir?"
                rows={2}
                className="w-full px-4 py-3 bg-brand-dark-light border border-brand-gold/20 rounded-lg text-brand-cream placeholder:text-brand-cream/40 focus:outline-none focus:ring-2 focus:ring-brand-gold focus:border-transparent resize-none"
              />
            </div>
          </>
        )}

        <div className="flex gap-3">
          {editingRSVP && (
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={() => setEditingRSVP(false)}
            >
              Cancelar
            </Button>
          )}
          <Button
            type="submit"
            disabled={!response}
            loading={submitting}
            className="flex-1"
          >
            <Send className="w-4 h-4 mr-2" />
            Confirmar RSVP
          </Button>
        </div>
      </form>
    </Card>
  );

  return (
    <div className="min-h-screen bg-brand-dark py-8 px-4">
      <div className="max-w-2xl mx-auto">

        {/* Header del evento */}
        <div className="text-center mb-6">
          {event.cover_url ? (
            <div className="w-full h-48 rounded-xl overflow-hidden mb-6">
              <img src={event.cover_url} alt={event.name} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-20 h-20 bg-brand-gold/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Calendar className="w-10 h-10 text-brand-gold" />
            </div>
          )}
          <h1 className="text-3xl md:text-4xl font-serif text-brand-cream mb-2">{event.name}</h1>
          <p className="text-brand-gold text-lg">Hola, {guest.first_name}!</p>
        </div>

        {/* Detalles del evento */}
        <Card className="mb-4">
          <h3 className="text-sm font-medium text-brand-cream/60 mb-3 uppercase tracking-wide">Detalles del evento</h3>
          <div className="space-y-3">
            {event.event_date && (
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-brand-gold flex-shrink-0" />
                <div>
                  <div className="text-brand-cream">{formatEventDate(event.event_date)}</div>
                  <div className="text-brand-cream/60 text-sm">{formatEventTime(event.event_date)}</div>
                </div>
              </div>
            )}
            {event.location && (
              <div className="flex items-center gap-3">
                <MapPin className="w-5 h-5 text-brand-gold flex-shrink-0" />
                <div className="text-brand-cream">{event.location}</div>
              </div>
            )}
            {daysUntil !== null && daysUntil > 0 && (
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-brand-gold flex-shrink-0" />
                <div className="text-brand-gold font-medium">{daysUntil} días para el evento</div>
              </div>
            )}
          </div>
          {event.description && (
            <div className="mt-4 pt-4 border-t border-brand-gold/10">
              <p className="text-brand-cream/70 text-sm">{event.description}</p>
            </div>
          )}
        </Card>

        {/* Mesa asignada */}
        {guest.rsvp_status === 'confirmed' && tableName && (
          <Card className="mb-4 text-center">
            <h3 className="text-sm font-medium text-brand-cream/60 mb-3 uppercase tracking-wide">Tu mesa</h3>
            <div className="py-4">
              <div className="text-6xl font-serif text-brand-gold mb-2">{tableName}</div>
              <div className="flex items-center justify-center gap-2 text-brand-cream/60 text-sm">
                <Grid3X3 className="w-4 h-4" />
                <span>Mesa asignada por el organizador</span>
              </div>
            </div>
            {guest.confirmed_plus_ones > 0 && (
              <div className="mt-2 pt-3 border-t border-brand-gold/10">
                <span className="text-brand-cream/60 text-sm">
                  Incluye {guest.confirmed_plus_ones} acompañante{guest.confirmed_plus_ones > 1 ? 's' : ''}
                </span>
              </div>
            )}
          </Card>
        )}

        {/* Estado del RSVP */}
        {submitted && !editingRSVP ? (
          <Card className="text-center py-6">
            {response === 'confirmed' ? (
              <>
                <CheckCircle2 className="w-14 h-14 text-green-400 mx-auto mb-4" />
                <h2 className="text-2xl font-serif text-brand-cream mb-2">¡Confirmado!</h2>
                <p className="text-brand-cream/60 mb-4">
                  Nos alegra que puedas asistir a {event.name}.
                </p>
                {!tableName && (
                  <p className="text-brand-cream/40 text-sm mb-4">
                    Tu mesa será asignada próximamente. Vuelve a este link para consultarla.
                  </p>
                )}
              </>
            ) : (
              <>
                <XCircle className="w-14 h-14 text-red-400 mx-auto mb-4" />
                <h2 className="text-2xl font-serif text-brand-cream mb-2">Gracias por avisar</h2>
                <p className="text-brand-cream/60 mb-4">
                  Lamentamos que no puedas asistir.
                </p>
              </>
            )}
            <button
              onClick={() => setEditingRSVP(true)}
              className="text-brand-gold text-sm hover:text-brand-gold/80 transition-colors underline"
            >
              ¿Cambió algo? Actualiza tu respuesta
            </button>
          </Card>
        ) : (
          rsvpForm
        )}

      </div>
    </div>
  );
}