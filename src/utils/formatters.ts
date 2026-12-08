export const formatDuration = (totalSeconds: number): string => {
  if (totalSeconds < 0) totalSeconds = 0;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

export const formatTimerDisplay = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const formatDate = (isoDate: string): string => {
  try {
    const d = new Date(isoDate);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return isoDate;
  }
};

export const formatShortDate = (isoDate: string): string => {
  try {
    const d = new Date(isoDate);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return isoDate;
  }
};

export const formatRelativeTime = (isoDate: string): string => {
  try {
    const now = new Date();
    const d = new Date(isoDate);
    const diffHours = Math.round((now.getTime() - d.getTime()) / (1000 * 60 * 60));

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.round(diffHours / 24);
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return formatDate(isoDate);
  } catch {
    return isoDate;
  }
};

export const formatWeight = (
  weightKg: number,
  unit: 'metric' | 'imperial' = 'metric'
): string => {
  if (unit === 'imperial') {
    const lbs = Math.round(weightKg * 2.20462 * 10) / 10;
    return `${lbs} lbs`;
  }
  return `${(Math.round(weightKg * 10) / 10).toFixed(1)} kg`;
};

export const formatVolume = (
  volumeKg: number,
  unit: 'metric' | 'imperial' = 'metric'
): string => {
  if (unit === 'imperial') {
    const lbs = Math.round(volumeKg * 2.20462);
    return `${lbs.toLocaleString()} lbs`;
  }
  return `${volumeKg.toLocaleString()} kg`;
};

