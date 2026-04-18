'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

type Channel = 'Email' | 'LinkedIn'
type Status = 'ready' | 'sending' | 'paused'
type FilterType = 'all' | 'email' | 'linkedin' | 'sending' | 'paused'

interface SignalType {
  label: string
  bg: string
  color: string
}

interface AvatarStyle {
  bg: string
  color: string
}

interface Prospect {
  id: number
  name: string
  company: string
  role: string
  initials: string
  channel: Channel
  signalIndex: number
  status: Status
  initialDelay: number
}

const AVATAR_COLORS: AvatarStyle[] = [
  { bg: '#E6F1FB', color: '#0C447C' },
  { bg: '#EEEDFE', color: '#3C3489' },
  { bg: '#E1F5EE', color: '#085041' },
  { bg: '#FAEEDA', color: '#633806' },
  { bg: '#FAECE7', color: '#712B13' },
  { bg: '#EAF3DE', color: '#27500A' },
  { bg: '#FBEAF0', color: '#72243E' },
  { bg: '#F1EFE8', color: '#444441' },
]

const SIGNAL_TYPES: SignalType[] = [
  { label: 'job change',        bg: '#EEEDFE', color: '#3C3489' },
  { label: 'funding round',     bg: '#EAF3DE', color: '#27500A' },
  { label: 'viewed profile',    bg: '#E6F1FB', color: '#0C447C' },
  { label: 'competitor switch', bg: '#FAECE7', color: '#712B13' },
  { label: 'hiring SDRs',       bg: '#FAEEDA', color: '#633806' },
  { label: 'product launch',    bg: '#E1F5EE', color: '#085041' },
]

const CHANNEL_STYLES: Record<Channel, { bg: string; color: string }> = {
  Email:    { bg: '#FAEEDA', color: '#633806' },
  LinkedIn: { bg: '#E6F1FB', color: '#0C447C' },
}

const INITIAL_PROSPECTS: Prospect[] = [
  { id: 1, name: 'Tom Chen',       company: 'Acme Inc', role: 'VP Sales',            initials: 'TC', channel: 'Email',    signalIndex: 0, status: 'ready',   initialDelay: 240  },
  { id: 2, name: 'Amy Li',         company: 'Stripe',   role: 'Head of Growth',      initials: 'AL', channel: 'LinkedIn', signalIndex: 2, status: 'sending', initialDelay: 0    },
  { id: 3, name: 'Ravi Patel',     company: 'Notion',   role: 'Director of Revenue', initials: 'RP', channel: 'Email',    signalIndex: 1, status: 'ready',   initialDelay: 720  },
  { id: 4, name: 'Sara Okonkwo',   company: 'Linear',   role: 'VP Marketing',        initials: 'SO', channel: 'LinkedIn', signalIndex: 3, status: 'ready',   initialDelay: 1080 },
  { id: 5, name: 'James Wu',       company: 'Vercel',   role: 'Head of Sales',       initials: 'JW', channel: 'Email',    signalIndex: 4, status: 'paused',  initialDelay: 0    },
  { id: 6, name: 'Priya Mehta',    company: 'Figma',    role: 'CRO',                 initials: 'PM', channel: 'LinkedIn', signalIndex: 5, status: 'ready',   initialDelay: 1440 },
  { id: 7, name: 'Lucas Ferreira', company: 'Loom',     role: 'VP Revenue',          initials: 'LF', channel: 'Email',    signalIndex: 0, status: 'ready',   initialDelay: 1800 },
  { id: 8, name: 'Elena Vasquez',  company: 'Retool',   role: 'Director of Sales',   initials: 'EV', channel: 'LinkedIn', signalIndex: 1, status: 'ready',   initialDelay: 2160 },
]

function fmtTime(seconds: number): string {
  if (seconds <= 0) return 'now'
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  if (m === 0) return `${s}s`
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}

const FILTERS: { label: string; value: FilterType }[] = [
  { label: 'All',         value: 'all'      },
  { label: 'Email',       value: 'email'    },
  { label: 'LinkedIn',    value: 'linkedin' },
  { label: 'Sending now', value: 'sending'  },
  { label: 'Paused',      value: 'paused'   },
]

export default function LiveProspectQueue() {
  const [prospects, setProspects] = useState<Prospect[]>(INITIAL_PROSPECTS)
  const [timers, setTimers] = useState<Record<number, number>>(() => {
    const t: Record<number, number> = {}
    INITIAL_PROSPECTS.forEach(p => {
      if (p.status === 'ready') t[p.id] = p.initialDelay
    })
    return t
  })
  const [filter, setFilter] = useState<FilterType>('all')
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Single stable interval — reads latest state via functional updaters
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setTimers(prev => {
        const next = { ...prev }
        Object.keys(next).forEach(key => {
          const id = Number(key)
          if (next[id] > 0) next[id]--
        })
        // Flip any ready prospects whose timer just hit 0
        setProspects(pp =>
          pp.map(p =>
            p.status === 'ready' && next[p.id] === 0
              ? { ...p, status: 'sending' }
              : p
          )
        )
        return next
      })
    }, 1000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, []) // empty deps — runs once, never resets

  const togglePause = useCallback((id: number) => {
    setProspects(prev =>
      prev.map(p => {
        if (p.id !== id) return p
        if (p.status === 'ready')  return { ...p, status: 'paused' }
        if (p.status === 'paused') return { ...p, status: 'ready' }
        return p
      })
    )
    setTimers(prev => ({ ...prev, [id]: prev[id] ?? 300 }))
  }, [])

  const skipProspect = useCallback((id: number) => {
    setProspects(prev => prev.filter(p => p.id !== id))
    setTimers(prev => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  }, [])

  const filtered = prospects.filter(p => {
    if (filter === 'all')      return true
    if (filter === 'email')    return p.channel === 'Email'
    if (filter === 'linkedin') return p.channel === 'LinkedIn'
    if (filter === 'sending')  return p.status === 'sending'
    if (filter === 'paused')   return p.status === 'paused'
    return true
  })

  return (
    <div style={{ borderRadius: 10, border: '1px solid var(--border-bright)', overflow: 'hidden', background: 'var(--bg-card)', marginTop: 8 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 16px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elevated)' }}>
        <LiveDot />
        <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: '#000000', letterSpacing: '0.05em', flex: 1 }}>
          LIVE PROSPECT QUEUE
        </span>
        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          {prospects.length} queued
        </span>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 6, padding: '9px 16px', borderBottom: '1px solid var(--border)', overflowX: 'auto' }}>
        {FILTERS.map(f => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            style={{
              padding: '3px 10px',
              borderRadius: 20,
              border: filter === f.value ? '1px solid var(--signal-dim)' : '1px solid var(--border-bright)',
              background: filter === f.value ? 'var(--signal-glow)' : 'transparent',
              color: filter === f.value ? 'var(--signal)' : 'var(--text-muted)',
              fontSize: 11,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              fontFamily: 'var(--font-sans)',
              transition: 'all 0.15s',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Rows */}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {filtered.length === 0 && (
          <div style={{ padding: '24px 16px', textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            No prospects match this filter
          </div>
        )}
        {filtered.map((p, i) => (
          <ProspectRow
            key={p.id}
            prospect={p}
            avatarStyle={AVATAR_COLORS[p.id % AVATAR_COLORS.length]}
            signal={SIGNAL_TYPES[p.signalIndex]}
            channelStyle={CHANNEL_STYLES[p.channel]}
            timeLeft={timers[p.id] ?? 0}
            isLast={i === filtered.length - 1}
            onTogglePause={togglePause}
            onSkip={skipProspect}
          />
        ))}
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderTop: '1px solid var(--border)', background: 'var(--bg-elevated)', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', gap: 16 }}>
          <FooterStat label="Sent today" value="12" />
          <FooterStat label="Daily limit" value="80" />
          <FooterStat label="Reply rate" value="24%" />
        </div>
        <button style={{ padding: '5px 12px', borderRadius: 6, border: '1px solid var(--border-bright)', background: 'transparent', color: 'var(--text-muted)', fontSize: 11, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
          + Add prospects
        </button>
      </div>
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────

function LiveDot() {
  return (
    <div style={{ position: 'relative', width: 8, height: 8, flexShrink: 0 }}>
      <style>{`@keyframes lpq-pulse{0%,100%{transform:scale(1);opacity:.35}50%{transform:scale(1.9);opacity:0}}`}</style>
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#000000', opacity: 0.35, animation: 'lpq-pulse 1.8s ease-in-out infinite' }} />
      <div style={{ position: 'absolute', inset: 1, borderRadius: '50%', background: '#000000' }} />
    </div>
  )
}

function FooterStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label} </span>
      <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>{value}</span>
    </div>
  )
}

interface ProspectRowProps {
  prospect: Prospect
  avatarStyle: AvatarStyle
  signal: SignalType
  channelStyle: { bg: string; color: string }
  timeLeft: number
  isLast: boolean
  onTogglePause: (id: number) => void
  onSkip: (id: number) => void
}

function ProspectRow({ prospect, avatarStyle, signal, channelStyle, timeLeft, isLast, onTogglePause, onSkip }: ProspectRowProps) {
  const [hovered, setHovered] = useState(false)
  const isSending = prospect.status === 'sending'
  const isPaused  = prospect.status === 'paused'

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 16px',
        borderBottom: isLast ? 'none' : '1px solid var(--border)',
        background: isSending ? 'rgba(96,192,128,0.06)' : hovered ? 'var(--bg-elevated)' : 'transparent',
        transition: 'background 0.12s',
      }}
    >
      {/* Avatar */}
      <div style={{ width: 32, height: 32, borderRadius: '50%', background: avatarStyle.bg, color: avatarStyle.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, flexShrink: 0, fontFamily: 'var(--font-mono)' }}>
        {prospect.initials}
      </div>

      {/* Name + meta */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {prospect.name}
          <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}> · {prospect.company}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 140 }}>
            {prospect.role}
          </span>
          <span style={{ display: 'inline-block', padding: '1px 6px', borderRadius: 4, fontSize: 10, fontWeight: 500, background: signal.bg, color: signal.color, whiteSpace: 'nowrap', flexShrink: 0 }}>
            {signal.label}
          </span>
        </div>
      </div>

      {/* Channel */}
      <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 4, fontSize: 10, fontWeight: 500, background: channelStyle.bg, color: channelStyle.color, flexShrink: 0, width: 70, textAlign: 'center' }}>
        {prospect.channel}
      </span>

      {/* Timer / status */}
      <div style={{ width: 82, flexShrink: 0, display: 'flex', justifyContent: 'flex-end' }}>
        {isSending ? (
          <SendingBadge />
        ) : isPaused ? (
          <span style={{ fontSize: 10, fontWeight: 500, color: '#633806', background: '#FAEEDA', padding: '2px 8px', borderRadius: 4, flexShrink: 0 }}>
            Paused
          </span>
        ) : (
          <div style={{ textAlign: 'right', minWidth: 60 }}>
            <div style={{ fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-mono)', color: timeLeft < 60 ? '#60c080' : 'var(--text-primary)' }}>
              {fmtTime(timeLeft)}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>until send</div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div style={{ width: 118, display: 'flex', justifyContent: 'flex-end', gap: 5, flexShrink: 0 }}>
        {!isSending && (
          <ActionButton onClick={() => onTogglePause(prospect.id)}>
            {isPaused ? 'Resume' : 'Pause'}
          </ActionButton>
        )}
        <ActionButton onClick={() => onSkip(prospect.id)} danger>
          Skip
        </ActionButton>
      </div>
    </div>
  )
}

function SendingBadge() {
  const [dim, setDim] = useState(false)
  useEffect(() => {
    const t = setInterval(() => setDim(d => !d), 900)
    return () => clearInterval(t)
  }, [])
  return (
    <span style={{ fontSize: 10, fontWeight: 500, color: '#27500A', background: '#EAF3DE', padding: '2px 8px', borderRadius: 4, flexShrink: 0, opacity: dim ? 0.5 : 1, transition: 'opacity 0.4s ease' }}>
      Sending...
    </span>
  )
}

function ActionButton({ onClick, danger, children }: { onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  const [hovered, setHovered] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: '3px 9px',
        borderRadius: 5,
        border: '1px solid var(--border-bright)',
        background: hovered ? 'var(--bg-elevated)' : 'transparent',
        color: danger ? (hovered ? '#e06040' : 'var(--text-muted)') : (hovered ? 'var(--text-primary)' : 'var(--text-muted)'),
        fontSize: 11,
        cursor: 'pointer',
        fontFamily: 'var(--font-sans)',
        transition: 'all 0.12s',
      }}
    >
      {children}
    </button>
  )
}
