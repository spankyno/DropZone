const ADJECTIVES = [
  'Cosmic', 'Neon', 'Cyber', 'Quantum', 'Swift', 'Solar', 'Lunar', 'Astral',
  'Hyper', 'Echo', 'Vortex', 'Pulse', 'Stellar', 'Zenith', 'Titan', 'Apex',
];

const NOUNS = [
  'Falcon', 'Panther', 'Dolphin', 'Phoenix', 'Tiger', 'Eagle', 'Wolf', 'Dragon',
  'Nexus', 'Matrix', 'Vector', 'Spark', 'Comet', 'Puma', 'Raven', 'Nova',
];

const COLORS = [
  'from-blue-500 to-indigo-600',
  'from-purple-500 to-pink-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-red-600',
  'from-cyan-500 to-blue-600',
  'from-violet-500 to-purple-600',
];

export function generateRandomDeviceName(rng: () => number = Math.random): string {
  const adj = ADJECTIVES[Math.floor(rng() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(rng() * NOUNS.length)];
  const num = Math.floor(rng() * 899) + 100;
  return `${adj} ${noun} ${num}`;
}

export function getRandomColor(rng: () => number = Math.random): string {
  return COLORS[Math.floor(rng() * COLORS.length)];
}

export function detectDeviceType(userAgent?: string): 'desktop' | 'mobile' | 'tablet' | 'laptop' {
  const ua = userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
    return 'tablet';
  }
  if (/Mobile|iP(hone|od)|Android|BlackBerry|IEMobile|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

export function formatBytes(bytes: number, decimals = 2): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 Bytes';
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
