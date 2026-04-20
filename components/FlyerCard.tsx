'use client'

import { useMemo, useState } from 'react'
import { Image as ImageIcon, Sparkles } from 'lucide-react'
import { useTypingAnimation } from '@/hooks/useTypingAnimation'

export interface FlyerVariant {
  id?: string
  title?: string
  signal_reference?: string
  headline?: string
  subheadline?: string
  body?: string
  bullet_points?: string[]
  social_proof?: string
  cta?: string
  image_url?: string
  image_prompt?: string
  format?: string
}

interface FlyerCardProps {
  title: string
  intro?: string
  flyers?: FlyerVariant[]
  isStreaming?: boolean
}

function buildPlaceholderImage(title: string, headline: string) {
  const safeTitle = (title || 'Campaign Flyer').replace(/[&<>]/g, '')
  const safeHeadline = (headline || 'Signal-aware creative').replace(/[&<>]/g, '')

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="628" viewBox="0 0 1200 628">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0f172a" />
          <stop offset="100%" stop-color="#334155" />
        </linearGradient>
      </defs>
      <rect width="1200" height="628" fill="url(#bg)" />
      <rect x="60" y="60" width="1080" height="508" rx="24" fill="#ffffff" fill-opacity="0.08"/>
      <text x="120" y="180" font-family="Arial, Helvetica, sans-serif" font-size="36" font-weight="700" fill="#ffffff">${safeTitle}</text>
      <text x="120" y="250" font-family="Arial, Helvetica, sans-serif" font-size="52" font-weight="700" fill="#e2e8f0">${safeHeadline}</text>
      <rect x="120" y="316" width="520" height="12" rx="6" fill="#cbd5e1" fill-opacity="0.5"/>
      <rect x="120" y="340" width="470" height="12" rx="6" fill="#cbd5e1" fill-opacity="0.35"/>
      <rect x="120" y="402" width="210" height="54" rx="27" fill="#22c55e"/>
      <text x="158" y="437" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700" fill="#06240f">Learn more</text>
    </svg>
  `

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

export default function FlyerCard({ title, intro, flyers = [], isStreaming = false }: FlyerCardProps) {
  const safeFlyers = flyers.length > 0 ? flyers : [{ title, headline: 'Flyer generated', body: intro || '' }]
  const [activeIndex, setActiveIndex] = useState(0)
  const activeFlyer = safeFlyers[activeIndex]
  const displayTitle = useTypingAnimation({ text: title, isActive: isStreaming })
  const displayHeadline = useTypingAnimation({ text: activeFlyer.headline || title, isActive: isStreaming })

  const imageSrc = useMemo(
    () => activeFlyer.image_url || buildPlaceholderImage(activeFlyer.title || displayTitle, activeFlyer.headline || ''),
    [activeFlyer.image_url, activeFlyer.title, activeFlyer.headline, displayTitle]
  )

  return (
    <div
      style={{
        borderRadius: 10,
        border: '1px solid var(--border-bright)',
        overflow: 'hidden',
        background: 'var(--bg-card)',
        marginTop: 8,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '10px 14px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg-elevated)',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Sparkles size={14} />
          <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>Flyer Preview</span>
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{safeFlyers.length} variant{safeFlyers.length > 1 ? 's' : ''}</span>
      </div>

      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
            {activeFlyer.title || displayTitle}
          </p>
          {activeFlyer.signal_reference && (
            <p style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 4 }}>
              {activeFlyer.signal_reference}
            </p>
          )}
          {activeFlyer.headline && (
            <p style={{ fontSize: 22, color: 'var(--text-primary)', fontWeight: 700, lineHeight: 1.15, letterSpacing: '-0.02em' }}>
              {displayHeadline}
            </p>
          )}
          {activeFlyer.subheadline && (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginTop: 4 }}>
              {activeFlyer.subheadline}
            </p>
          )}
        </div>

        {safeFlyers.length > 1 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {safeFlyers.map((flyer, index) => (
              <button
                key={`${flyer.id || 'flyer'}-${index}`}
                onClick={() => setActiveIndex(index)}
                style={{
                  borderRadius: 999,
                  border: index === activeIndex ? '1px solid var(--signal-dim)' : '1px solid var(--border-bright)',
                  background: index === activeIndex ? 'var(--signal-glow)' : 'transparent',
                  color: index === activeIndex ? 'var(--signal)' : 'var(--text-muted)',
                  padding: '4px 10px',
                  cursor: 'pointer',
                  fontSize: 11,
                }}
              >
                {flyer.id || `Variant ${index + 1}`}
              </button>
            ))}
          </div>
        )}

        <div
          style={{
            borderRadius: 10,
            border: '1px solid var(--border)',
            overflow: 'hidden',
            background: 'var(--bg-primary)',
          }}
        >
          <div style={{ aspectRatio: '1200 / 628', background: 'var(--bg-elevated)' }}>
            {imageSrc ? (
              <img src={imageSrc} alt="Generated flyer" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                <ImageIcon size={24} />
              </div>
            )}
          </div>
        </div>

        {activeFlyer.body && (
          <p style={{ fontSize: 12, lineHeight: 1.6, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
            {activeFlyer.body}
          </p>
        )}

        {Array.isArray(activeFlyer.bullet_points) && activeFlyer.bullet_points.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 10,
            }}
          >
            {activeFlyer.bullet_points.map((point, index) => (
              <div
                key={`${point}-${index}`}
                style={{
                  display: 'flex',
                  gap: 10,
                  alignItems: 'flex-start',
                  fontSize: 12,
                  lineHeight: 1.5,
                  color: 'var(--text-secondary)',
                  borderRadius: 10,
                  border: '1px solid var(--border-bright)',
                  background: 'var(--bg-elevated)',
                  padding: '10px 12px',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 18,
                    height: 18,
                    borderRadius: 999,
                    background: 'var(--signal-glow)',
                    color: 'var(--signal)',
                    fontSize: 11,
                    fontWeight: 700,
                    flexShrink: 0,
                    marginTop: 1,
                  }}
                >
                  {index + 1}
                </span>
                <span style={{ flex: 1 }}>{point}</span>
              </div>
            ))}
          </div>
        )}

        {activeFlyer.social_proof && (
          <div
            style={{
              borderRadius: 12,
              border: '1px solid var(--signal-dim)',
              background: 'linear-gradient(180deg, rgba(82, 138, 255, 0.10), rgba(82, 138, 255, 0.04))',
              padding: '12px 14px',
              fontSize: 11,
              lineHeight: 1.55,
              color: 'var(--text-secondary)',
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--signal)', marginBottom: 4 }}>
              Social proof
            </div>
            {activeFlyer.social_proof}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{activeFlyer.format || 'Feed / Story'}</span>
          {activeFlyer.cta && (
            <button
              type="button"
              style={{
                borderRadius: 6,
                border: '1px solid var(--signal-dim)',
                background: 'var(--signal-glow)',
                color: 'var(--signal)',
                fontSize: 11,
                padding: '4px 10px',
                cursor: 'pointer',
              }}
            >
              {activeFlyer.cta}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
