'use client'

import { ScatterChart } from '@mui/x-charts/ScatterChart'
import { useTypingAnimation } from '@/hooks/useTypingAnimation'

interface CompetitorPoint {
  name: string
  x: number
  y: number
}

interface GapZone {
  id: string
  label: string
  x: number
  y: number
  description: string
}

interface GapMapCardProps {
  title: string
  xLabel: string
  yLabel: string
  competitors: CompetitorPoint[]
  gaps: GapZone[]
  selectedGapId?: string | null
  onSelectGap: (gap: GapZone) => void
  isStreaming?: boolean
}

export default function GapMapCard({
  title,
  xLabel,
  yLabel,
  competitors,
  gaps,
  selectedGapId,
  onSelectGap,
  isStreaming = false,
}: GapMapCardProps) {
  const displayTitle = useTypingAnimation({ text: title, isActive: isStreaming })
  
  const competitorSeries = {
    label: 'Competitors',
    data: competitors.map((point, index) => ({ x: point.x, y: point.y, id: `competitor-${index}` })),
  }

  const gapSeries = {
    label: 'Messaging Gaps',
    data: gaps.map((gap, index) => ({ x: gap.x, y: gap.y, id: `gap-${index}` })),
  }

  return (
    <div
      style={{
        borderRadius: 10,
        border: '1px solid var(--border-bright)',
        background: 'var(--bg-card)',
        marginTop: 8,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '10px 14px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg-elevated)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <p style={{ fontSize: 11, fontFamily: 'var(--font-mono)', letterSpacing: '0.06em', color: 'var(--signal)' }}>
          COMPETITIVE INTELLIGENCE GAP MAP
        </p>
        <p style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          Click a messaging gap to generate outreach
        </p>
      </div>

      <div style={{ padding: 14 }}>
        <p style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 600, marginBottom: 10, fontFamily: 'var(--font-display)' }}>
          {displayTitle}
        </p>

        <div
          style={{
            position: 'relative',
            height: 300,
            borderRadius: 8,
            border: '1px solid var(--border)',
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.02) 0%, rgba(0,0,0,0.005) 100%)',
            overflow: 'hidden',
          }}
        >
          <ScatterChart
            height={300}
            xAxis={[{ min: 0, max: 100, label: xLabel }]}
            yAxis={[{ min: 0, max: 100, label: yLabel }]}
            series={[competitorSeries, gapSeries]}
            margin={{ left: 44, right: 20, top: 16, bottom: 32 }}
            grid={{ vertical: true, horizontal: true }}
          />

          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {competitors.map(point => (
              <span
                key={point.name}
                style={{
                  position: 'absolute',
                  left: `calc(${point.x}% - 20px)`,
                  bottom: `calc(${point.y}% + 2px)`,
                  fontSize: 10,
                  color: 'var(--text-secondary)',
                  background: 'rgba(255,255,255,0.75)',
                  padding: '1px 5px',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  whiteSpace: 'nowrap',
                }}
              >
                {point.name}
              </span>
            ))}

            {gaps.map(gap => {
              const isSelected = selectedGapId === gap.id
              return (
                <button
                  key={gap.id}
                  onClick={() => onSelectGap(gap)}
                  title={gap.description}
                  style={{
                    pointerEvents: 'auto',
                    position: 'absolute',
                    left: `calc(${gap.x}% - 46px)`,
                    bottom: `calc(${gap.y}% - 18px)`,
                    width: 92,
                    minHeight: 36,
                    borderRadius: 7,
                    border: isSelected ? '1px solid var(--signal)' : '1px dashed var(--border-bright)',
                    background: isSelected ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.78)',
                    color: isSelected ? 'var(--text-primary)' : 'var(--text-muted)',
                    fontSize: 10,
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '5px 7px',
                    textAlign: 'center',
                    lineHeight: 1.25,
                    transition: 'all 0.16s ease',
                    fontFamily: 'var(--font-sans)',
                  }}
                >
                  {gap.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
