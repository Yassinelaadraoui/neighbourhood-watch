import type { Timestamp } from 'firebase/firestore';

export function timeAgo(ts: Timestamp | null | undefined, now = Date.now()) {
  if (!ts) return 'just now';
  const seconds = Math.max(0, Math.round((now - ts.toMillis()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return ts.toDate().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function formatDistance(meters: number) {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  return `${(meters / 1000).toFixed(meters < 10000 ? 1 : 0)} km`;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}
