/**
 * Athlete Card Data & Tier Engine
 * Converts Member 2's rep analysis JSON into FIFA-style card stats,
 * tier colors, and a WhatsApp share link.
 */

export const CARD_TIERS = {
  gold: {
    label: 'GOLD',
    minEff: 85,
    border: '#b89428',
    bgGradient: 'linear-gradient(155deg, #fbf0a8 0%, #e5c654 45%, #c7a02c 100%)',
    text: '#2d2204',
    accent: '#22c55e', // Emerald/Green badge for valid/high efficiency
  },
  silver: {
    label: 'SILVER',
    minEff: 60,
    border: '#94a3b8',
    bgGradient: 'linear-gradient(155deg, #f1f5f9 0%, #cbd5e1 48%, #94a3b8 100%)',
    text: '#1e293b',
    accent: '#f59e0b', // Amber badge for moderate / noisy tracking
  },
  bronze: {
    label: 'BRONZE',
    minEff: 0,
    border: '#8c5a32',
    bgGradient: 'linear-gradient(155deg, #e7c097 0%, #c68b59 50%, #9c6234 100%)',
    text: '#2b1608',
    accent: '#94a3b8', // Slate badge for beginner / needs more clean reps
  },
};

const SPORT_MATCH_MAP = {
  squat: { code: 'LEG', sport: 'Kabaddi / Track' },
  pushup: { code: 'UPR', sport: 'Boxing / Gymnastics' },
  lunge: { code: 'AGI', sport: 'Football / Badminton' },
  plank: { code: 'COR', sport: 'Swimming / Wrestling' },
};

/**
 * Computes FIFA-style card stats and tier from Member 2's analysis array.
 * @param {object} params
 * @param {string} params.athleteName
 * @param {string} params.exercise - e.g. 'squat'
 * @param {Array} params.reps - Member 2's `rep_details` or `form_analysis` array
 * @param {string} [params.profileUrl] - URL encoded into the backside QR code
 */
export function buildAthleteCardData({
  athleteName = 'ATHLETE',
  exercise = 'squat',
  reps = [],
  profileUrl = 'https://thiranproject.vercel.app',
} = {}) {
  const totalReps = reps.length;
  const validReps = reps.filter((r) => r?.valid !== false).length;
  const reliableReps = reps.filter(
    (r) => r?.temporal_analysis?.reliable !== false
  ).length;

  const eff = totalReps > 0 ? Math.round((validReps / totalReps) * 100) : 0;
  const stb = totalReps > 0 ? Math.round((reliableReps / totalReps) * 100) : 0;
  const frm =
    totalReps > 0 ? Math.round(eff * 0.65 + stb * 0.35) : 0;
  const end = Math.min(99, validReps * 10);
  const ovr =
    totalReps > 0
      ? Math.round(eff * 0.35 + frm * 0.35 + stb * 0.2 + end * 0.1)
      : 0;

  let tierKey = 'bronze';
  if (eff >= CARD_TIERS.gold.minEff) tierKey = 'gold';
  else if (eff >= CARD_TIERS.silver.minEff) tierKey = 'silver';

  const sportInfo = SPORT_MATCH_MAP[exercise?.toLowerCase()] || {
    code: 'GEN',
    sport: 'Multi-Sport',
  };

  const shareText = `Check out ${athleteName}'s Athlete Card! OVR: ${ovr} | EFF: ${eff}% | FRM: ${frm} | STB: ${stb} (${sportInfo.sport}) - ${profileUrl}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
    profileUrl
  )}`;

  return {
    athleteName: athleteName.toUpperCase(),
    exercise: exercise.toUpperCase(),
    sportCode: sportInfo.code,
    sportMatch: sportInfo.sport,
    ovr,
    stats: {
      EFF: eff,
      FRM: frm,
      STB: stb,
      END: end,
      REP: validReps,
      TOT: totalReps,
    },
    tierKey,
    tier: CARD_TIERS[tierKey],
    profileUrl,
    whatsappUrl,
    qrImageUrl,
  };
}
export function getStatBarColor(score) {
  if (score >= 85) return '#22c55e'; // Green
  if (score >= 60) return '#eab308'; // Yellow
  if (score >= 40) return '#f97316'; // Orange
  return '#ef4444';                  // Red
}