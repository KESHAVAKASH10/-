import React, { useState } from 'react';
import { buildAthleteCardData, getStatBarColor } from './athleteCardData.js';
const DEFAULT_AVATAR_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <rect width="128" height="128" fill="#1e293b"/>
    <circle cx="64" cy="48" r="24" fill="#cbd5e1"/>
    <path d="M22 114c4-24 22-36 42-36s38 12 42 36" fill="#cbd5e1"/>
  </svg>
`)}`;
const SHIELD_CLIP =
  'polygon(50% 0%, 88% 6%, 100% 10%, 100% 82%, 85% 91%, 50% 100%, 15% 91%, 0% 82%, 0% 10%, 12% 6%)';

/**
 * 3D FIFA-style Athlete Card (Front: Stats & Tier | Back: QR + WhatsApp Share)
 */
export default function AthleteCard3D({
  athleteName = 'JEYAMURUGAN',
  exercise = 'squat',
  reps = [],
  avatarUrl = '',
  profileUrl = 'https://thiranproject.vercel.app',
}) {
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const card = buildAthleteCardData({
    athleteName,
    exercise,
    reps,
    profileUrl,
  });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -py * 16, y: px * 16 });
  };

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  const faceStyle = {
    position: 'absolute',
    inset: 0,
    clipPath: SHIELD_CLIP,
    WebkitClipPath: SHIELD_CLIP,
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
    background: card.tier.bgGradient,
    color: card.tier.text,
    boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
    border: `3px solid ${card.tier.border}`,
    display: 'flex',
    flexDirection: 'column',
    padding: '22px 18px 28px',
    userSelect: 'none',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  };

  return (
    <div
      style={{
        perspective: '1000px',
        width: '280px',
        height: '410px',
        cursor: 'pointer',
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      onClick={() => setFlipped((prev) => !prev)}
      title="Click to flip card"
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          transformStyle: 'preserve-3d',
          transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
          transform: `rotateX(${tilt.x}deg) rotateY(${
            (flipped ? 180 : 0) + tilt.y
          }deg)`,
        }}
      >
        {/* FRONT FACE */}
        <div style={faceStyle}>
          {/* Subtle diagonal sheen matching reference card */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background:
                'repeating-linear-gradient(135deg, rgba(255,255,255,0.12) 0px, rgba(255,255,255,0.12) 10px, transparent 10px, transparent 22px)',
            }}
          />

          {/* Top Section: OVR + Avatar */}
          <div
            style={{
              position: 'relative',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginTop: '14px',
            }}
          >
            <div style={{ textAlign: 'center', minWidth: '68px' }}>
              <div style={{ fontSize: '46px', fontWeight: 900, lineHeight: 0.95 }}>
                {card.ovr}
              </div>
              <div
                style={{
                  fontSize: '15px',
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  marginTop: '4px',
                }}
              >
                {card.sportCode}
              </div>
              <div
                style={{
                  marginTop: '8px',
                  fontSize: '10px',
                  fontWeight: 800,
                  padding: '2px 6px',
                  borderRadius: '4px',
                  background: card.tier.accent,
                  color: '#0f172a',
                  display: 'inline-block',
                }}
              >
                {card.tier.label}
              </div>
            </div>

            <div
              style={{
                width: '145px',
                height: '145px',
                borderRadius: '50%',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(15,23,42,0.12)',
                border: `2px solid ${card.tier.border}`,
              }}
            >
              {avatarUrl ? (
                <img
                src={avatarUrl || DEFAULT_AVATAR_SVG}
                alt={card.athleteName}
                onError={(e) => {
                  e.currentTarget.src = DEFAULT_AVATAR_SVG;
                }}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              )}
            </div>
          </div>

          {/* Nameplate Banner */}
          <div
            style={{
              position: 'relative',
              marginTop: '10px',
              padding: '6px 4px',
              textAlign: 'center',
              borderTop: `2px solid ${card.tier.border}`,
              borderBottom: `2px solid ${card.tier.border}`,
              background: 'rgba(255,255,255,0.28)',
            }}
          >
            <div
              style={{
                fontSize: '20px',
                fontWeight: 900,
                letterSpacing: '0.05em',
              }}
            >
              {card.athleteName}
            </div>
            <div style={{ fontSize: '11px', fontWeight: 700, opacity: 0.85 }}>
              {card.sportMatch}
            </div>
          </div>

          {/* 2-Column Stat Grid */}
          <div
            style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '8px 18px',
              marginTop: '14px',
              padding: '0 8px',
              fontSize: '19px',
              fontWeight: 800,
            }}
          >
            <div>
              {card.stats.EFF}% <span style={{ fontSize: '13px', fontWeight: 700 }}>EFF</span>
            </div>
            <div>
              {card.stats.STB} <span style={{ fontSize: '13px', fontWeight: 700 }}>STB</span>
            </div>
            <div>
              {card.stats.FRM} <span style={{ fontSize: '13px', fontWeight: 700 }}>FRM</span>
            </div>
            <div>
              {card.stats.END} <span style={{ fontSize: '13px', fontWeight: 700 }}>END</span>
            </div>
            <div>
              {card.stats.REP} <span style={{ fontSize: '13px', fontWeight: 700 }}>VAL</span>
            </div>
            <div>
              {card.stats.TOT} <span style={{ fontSize: '13px', fontWeight: 700 }}>TOT</span>
            </div>
          </div>

          <div
            style={{
              position: 'relative',
              marginTop: 'auto',
              textAlign: 'center',
              fontSize: '11px',
              fontWeight: 800,
              letterSpacing: '0.08em',
              opacity: 0.75,
            }}
          >
            {card.exercise} • TAP TO FLIP ↻
          </div>
        </div>

        {/* BACK FACE (Friend's QR Scanner + WhatsApp Link) */}
        <div
          style={{
            ...faceStyle,
            transform: 'rotateY(180deg)',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '14px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '16px', fontWeight: 900, letterSpacing: '0.06em' }}>
            {card.athleteName}
          </div>
          <div
            style={{
              background: '#ffffff',
              padding: '10px',
              borderRadius: '12px',
              border: `2px solid ${card.tier.border}`,
            }}
          >
            <img
              src={card.qrImageUrl}
              alt="Scan Athlete Profile QR"
              style={{ width: '150px', height: '150px', display: 'block' }}
            />
          <div style={{ fontSize: '12px', fontWeight: 700, opacity: 0.85 }}>
            Scan QR to view full 3D posture report
          </div>

          {/* Score-colored progress bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', textAlign: 'left' }}>
            {[
              { label: 'Efficiency (EFF)', value: card.stats.EFF },
              { label: 'Form Quality (FRM)', value: card.stats.FRM },
              { label: 'Stability (STB)', value: card.stats.STB },
              { label: 'Endurance (END)', value: card.stats.END },
            ].map((stat) => (
              <div key={stat.label} style={{ width: '100%' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '11px',
                    fontWeight: 800,
                    marginBottom: '3px',
                  }}
                >
                  <span>{stat.label}</span>
                  <span>{stat.value}</span>
                </div>
                <div
                  style={{
                    width: '100%',
                    height: '7px',
                    borderRadius: '999px',
                    background: 'rgba(15, 23, 42, 0.16)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(0, Math.min(100, stat.value))}%`,
                      height: '100%',
                      borderRadius: '999px',
                      backgroundColor: getStatBarColor(stat.value),
                      transition: 'width 0.4s ease, background-color 0.3s ease',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <a
            href={card.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#22c55e',
              color: '#052e16',
              padding: '10px 18px',
              borderRadius: '999px',
              fontSize: '13px',
              fontWeight: 800,
              textDecoration: 'none',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            }}
          >
            Share on WhatsApp
          </a>
          <div style={{ fontSize: '10px', fontWeight: 700, opacity: 0.7 }}>
            TAP CARD TO FLIP BACK ↺
          </div>
        </div>
      </div>
    </div>
  );
}