import { supabase } from './supabase';

interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  guestId?: string;
  eventId: string;
}

export async function sendEmail({ to, subject, html, guestId, eventId }: SendEmailParams) {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    throw new Error('Not authenticated');
  }

  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-email`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        to,
        subject,
        html,
        guest_id: guestId,
        event_id: eventId,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to send email');
  }

  return response.json();
}

export function buildRSVPInvitationEmail(params: {
  guestName: string;
  eventName: string;
  eventDate: string | null;
  eventLocation: string | null;
  rsvpUrl: string;
}): string {
  const { guestName, eventName, eventDate, eventLocation, rsvpUrl } = params;

  const dateStr = eventDate
    ? new Date(eventDate).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'TBA';

  const timeStr = eventDate
    ? new Date(eventDate).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  return `
    <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; background-color: #1A1A18;">
      <div style="text-align: center; margin-bottom: 40px;">
        <h1 style="font-family: Georgia, serif; color: #C9A97A; font-size: 32px; margin: 0;">${eventName}</h1>
      </div>

      <div style="background-color: #252520; border-radius: 12px; padding: 30px; margin-bottom: 30px; border: 1px solid rgba(201, 169, 122, 0.2);">
        <p style="color: #F5F0E8; font-size: 18px; margin: 0 0 20px 0;">
          Dear ${guestName},
        </p>

        <p style="color: rgba(245, 240, 232, 0.8); font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
          You are cordially invited to ${eventName}. We would be honored to have you join us for this special occasion.
        </p>

        <div style="background-color: #1A1A18; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
          <div style="margin-bottom: 12px;">
            <div style="color: #C9A97A; font-size: 14px; margin-bottom: 4px;">DATE</div>
            <div style="color: #F5F0E8; font-size: 18px;">${dateStr}${timeStr ? ' at ' + timeStr : ''}</div>
          </div>
          ${eventLocation ? `
          <div>
            <div style="color: #C9A97A; font-size: 14px; margin-bottom: 4px;">LOCATION</div>
            <div style="color: #F5F0E8; font-size: 18px;">${eventLocation}</div>
          </div>
          ` : ''}
        </div>

        <div style="text-align: center; margin-top: 30px;">
          <a href="${rsvpUrl}"
             style="display: inline-block; background-color: #C9A97A; color: #1A1A18; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
            Respond to Invitation
          </a>
        </div>
      </div>

      <div style="text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid rgba(201, 169, 122, 0.2);">
        <p style="color: rgba(245, 240, 232, 0.5); font-size: 12px; margin: 0;">
          This invitation was sent via ListdIn – Guest Management Platform
        </p>
      </div>
    </div>
  `;
}

export function buildRSVPReminderEmail(params: {
  guestName: string;
  eventName: string;
  eventDate: string | null;
  rsvpUrl: string;
  daysRemaining: number;
}): string {
  const { guestName, eventName, eventDate, rsvpUrl, daysRemaining } = params;

  return `
    <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; background-color: #1A1A18;">
      <div style="text-align: center; margin-bottom: 40px;">
        <h1 style="font-family: Georgia, serif; color: #C9A97A; font-size: 28px; margin: 0;">RSVP Reminder</h1>
      </div>

      <div style="background-color: #252520; border-radius: 12px; padding: 30px; margin-bottom: 30px; border: 1px solid rgba(201, 169, 122, 0.2);">
        <p style="color: #F5F0E8; font-size: 18px; margin: 0 0 20px 0;">
          Dear ${guestName},
        </p>

        <p style="color: rgba(245, 240, 232, 0.8); font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
          This is a friendly reminder that we haven't received your RSVP for ${eventName}. The event is just ${daysRemaining} days away!
        </p>

        <div style="background-color: #C9A97A20; border-left: 4px solid #C9A97A; padding: 16px; margin: 20px 0; border-radius: 0 8px 8px 0;">
          <p style="color: #C9A97A; font-size: 14px; margin: 0; font-weight: 600;">
            Please respond as soon as possible so we can finalize our arrangements.
          </p>
        </div>

        <div style="text-align: center; margin-top: 30px;">
          <a href="${rsvpUrl}"
             style="display: inline-block; background-color: #C9A97A; color: #1A1A18; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
            Respond Now
          </a>
        </div>
      </div>

      <div style="text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid rgba(201, 169, 122, 0.2);">
        <p style="color: rgba(245, 240, 232, 0.5); font-size: 12px; margin: 0;">
          This reminder was sent via ListdIn – Guest Management Platform
        </p>
      </div>
    </div>
  `;
}
