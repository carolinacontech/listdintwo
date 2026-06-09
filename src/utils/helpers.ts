import { format, formatDistanceToNow, isAfter, isBefore, parseISO } from 'date-fns';

export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function makeSlugUnique(slug: string): string {
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  return `${slug}-${randomSuffix}`;
}

export function formatEventDate(date: string | Date | null): string {
  if (!date) return 'Date TBA';
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, 'MMMM d, yyyy');
  } catch {
    return 'Date TBA';
  }
}

export function formatEventTime(date: string | Date | null): string {
  if (!date) return '';
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, 'h:mm a');
  } catch {
    return '';
  }
}

export function formatDateTime(date: string | Date | null): string {
  if (!date) return '';
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, 'MMM d, yyyy h:mm a');
  } catch {
    return '';
  }
}

export function getRelativeTime(date: string | Date): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return formatDistanceToNow(dateObj, { addSuffix: true });
}

export function isEventPast(eventDate: string | Date | null): boolean {
  if (!eventDate) return false;
  const dateObj = typeof eventDate === 'string' ? parseISO(eventDate) : eventDate;
  return isBefore(dateObj, new Date());
}

export function isEventFuture(eventDate: string | Date | null): boolean {
  if (!eventDate) return true;
  const dateObj = typeof eventDate === 'string' ? parseISO(eventDate) : eventDate;
  return isAfter(dateObj, new Date());
}

export function getDaysUntilEvent(eventDate: string | Date | null): number | null {
  if (!eventDate) return null;
  const dateObj = typeof eventDate === 'string' ? parseISO(eventDate) : eventDate;
  const now = new Date();
  const diff = dateObj.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + '...';
}
