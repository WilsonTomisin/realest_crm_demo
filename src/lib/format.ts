import { TODAY } from '../data/seed';

const naira = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

export function money(value: number): string {
  return naira.format(value);
}

/** ₦1.2B / ₦840M / ₦95K — for tiles and cards where the exact naira isn't the point. */
export function moneyCompact(value: number): string {
  if (Math.abs(value) >= 1_000_000_000) return `₦${(value / 1_000_000_000).toFixed(2)}B`;
  if (Math.abs(value) >= 1_000_000) return `₦${(value / 1_000_000).toFixed(0)}M`;
  if (Math.abs(value) >= 1_000) return `₦${Math.round(value / 1_000)}K`;
  return `₦${value}`;
}

export function number(value: number): string {
  return new Intl.NumberFormat('en-NG').format(value);
}

export function percent(value: number, digits = 0): string {
  return `${value.toFixed(digits)}%`;
}

export function shortDate(iso: string): string {
  return new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('en-NG', {
    month: 'short',
    day: 'numeric',
  });
}

/** "3d ago" / "in 5d" / "Today", measured against the demo's fixed TODAY. */
export function relativeDay(iso: string): string {
  const then = new Date(`${iso.slice(0, 10)}T09:00:00`);
  const days = Math.round((then.getTime() - TODAY.getTime()) / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  return days < 0 ? `${-days}d ago` : `in ${days}d`;
}

export function relativeTime(isoTimestamp: string): string {
  const hours = Math.round((TODAY.getTime() - new Date(isoTimestamp).getTime()) / 3_600_000);
  if (hours < 1) return 'just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? '1d ago' : `${days}d ago`;
}

export function isOverdue(iso: string): boolean {
  return new Date(`${iso.slice(0, 10)}T09:00:00`).getTime() < TODAY.getTime();
}

export function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}
