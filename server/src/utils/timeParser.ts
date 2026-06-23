export function parseTimeString(timeStr: string): Date | null {
  const trimmed = timeStr.trim();
  if (!trimmed) return null;

  const now = new Date();

  // Try 12-hour format: 10:53:59 AM or 10:53 AM
  const amPmRegex = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i;
  const amPmMatch = trimmed.match(amPmRegex);
  if (amPmMatch) {
    let hours = parseInt(amPmMatch[1], 10);
    const minutes = parseInt(amPmMatch[2], 10);
    const seconds = amPmMatch[3] ? parseInt(amPmMatch[3], 10) : 0;
    const modifier = amPmMatch[4].toUpperCase();

    if (hours === 12) hours = 0;
    if (modifier === 'PM') hours += 12;

    const date = new Date(now);
    date.setHours(hours, minutes, seconds, 0);
    return date;
  }

  // Try 24-hour format: 22:15 or 22:15:30
  const militaryRegex = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;
  const militaryMatch = trimmed.match(militaryRegex);
  if (militaryMatch) {
    const hours = parseInt(militaryMatch[1], 10);
    const minutes = parseInt(militaryMatch[2], 10);
    const seconds = militaryMatch[3] ? parseInt(militaryMatch[3], 10) : 0;

    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59) {
      return null;
    }

    const date = new Date(now);
    date.setHours(hours, minutes, seconds, 0);
    return date;
  }

  return null;
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);

  return parts.join(' ');
}

export function formatDurationShort(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseTimestamps(raw: string): string[] {
  return raw
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0 && line !== 'MISSING');
}