// Avatar helper utilities for RoomieMatch profiles

export const NAMED_AVATARS = {
  ruchi: '/images/avatars/ruchi.jpg',
  ananya: '/images/avatars/ananya.jpg',
  avantika: '/images/avatars/avantika.jpg',
  prashant: '/images/avatars/prashant.jpg',
  shivansh: '/images/avatars/shivansh.jpg',
  apurwa: '/images/avatars/apurwa.jpg',
  prachi: '/images/avatars/prachi.jpg',
  sandeep: '/images/avatars/sandeep.jpg'
};

// Separate generic presets/fallbacks so dedicated profile photos are never repeated on other users
export const PRESET_AVATARS = [
  'https://randomuser.me/api/portraits/women/8.jpg',
  'https://randomuser.me/api/portraits/men/1.jpg',
  'https://randomuser.me/api/portraits/women/34.jpg',
  'https://randomuser.me/api/portraits/men/75.jpg',
  'https://randomuser.me/api/portraits/women/75.jpg',
  'https://randomuser.me/api/portraits/men/83.jpg'
];

/**
 * Deterministic hash of a string to pick a consistent default portrait
 */
const hashSeed = (seed = '') => {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

/**
 * Returns a profile image URL for a candidate/user.
 * Uses saved photoURL if present; otherwise matches specific named profiles
 * or deterministically assigns a person portrait.
 */
export const getProfileAvatar = (profile) => {
  if (profile?.photoURL && typeof profile.photoURL === 'string') {
    return profile.photoURL;
  }

  const normalizedName = String(profile?.name || '').trim().toLowerCase();
  if (normalizedName) {
    const firstName = normalizedName.split(/\s+/)[0];
    if (NAMED_AVATARS[firstName]) {
      return NAMED_AVATARS[firstName];
    }
    const matchedKey = Object.keys(NAMED_AVATARS).find((key) =>
      normalizedName.includes(key)
    );
    if (matchedKey) {
      return NAMED_AVATARS[matchedKey];
    }
  }

  const seed = String(profile?.id || profile?.uid || profile?.name || 'roomiematch');
  const index = hashSeed(seed) % PRESET_AVATARS.length;
  return PRESET_AVATARS[index];
};

/**
 * Generates an inline SVG fallback avatar with the person's initials
 */
export const getInitialsAvatar = (name = 'R') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : (parts[0]?.[0] || 'R').toUpperCase();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <rect width="128" height="128" rx="64" fill="#14453d"/>
    <text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" fill="#fde047" font-family="Inter, Arial, sans-serif" font-size="48" font-weight="700">${initials}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

/**
 * Handles broken image loads cleanly without infinite loops
 */
export const handleAvatarError = (event, profile) => {
  const img = event.currentTarget;
  if (img.dataset.fallbackApplied === 'true') return;
  img.dataset.fallbackApplied = 'true';
  img.src = getInitialsAvatar(profile?.name);
};

/**
 * Center-crops and compresses an uploaded image file into a compact JPEG data URL
 */
export const resizeImageToDataUrl = (file, size = 240, quality = 0.82) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not initialize image canvas.'));
          return;
        }

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
