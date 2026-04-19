'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Zap, Plus, Mic, Sparkles, FileText, Search, GitBranch, BarChart2 } from 'lucide-react'
import StageBadge, { Stage } from './StageBadge'
import ABCard from './ABCard'
import ClarifyCard from './ClarifyCard'
import IntelCard from './IntelCard'
import GapMapCard from './GapMapCard'
import ReachMapCard from './ReachMapCard'
import LinkedInPostCard from '@/components/LinkedInPostCard'
import LiveProspectQueue from './LiveProspectQueue'
import StreamResponseCard, { extractStreamDisplayText } from './StreamResponseCard'
import type { SidebarTab } from './ContextPanel'
import { HISTORY_RESEARCH_QUERY, HISTORY_RESEARCH_SOURCES } from '@/lib/historyResearch'
import { streamAnalyse, type AnalyseStreamChunk } from '@/lib/api'

type MessageRole = 'user' | 'agent'

interface BaseMessage {
  id: string
  role: MessageRole
  stage?: Stage
  timestamp: string
}

interface TextMessage extends BaseMessage {
  type: 'text'
  content: string
}

interface ABMessage extends BaseMessage {
  type: 'ab'
  intro: string
  variantA: any
  variantB: any
}

interface ClarifyMessage extends BaseMessage {
  type: 'clarify'
  question: string
  options: { label: string; value: string }[]
}

interface IntelMessage extends BaseMessage {
  type: 'intel'
  intro: string
  title: string
  summary: string
  signals: any[]
  sources: number
}

interface GapZone {
  id: string
  label: string
  x: number
  y: number
  description: string
}

interface GapMapMessage extends BaseMessage {
  type: 'gapmap'
  intro: string
  title: string
  xLabel: string
  yLabel: string
  competitors: { name: string; x: number; y: number }[]
  gaps: GapZone[]
}

interface ReachMapMessage extends BaseMessage {
  type: 'reachmap'
  intro: string
  title: string
  channels: { id: string; label: string; replyRate: number; x: number; y: number; color: string }[]
}

interface LinkedInPostMessage extends BaseMessage {
  type: 'linkedinpost'
  intro: string
  title: string
  description: string
  imageSeed: number
}

interface ProspectQueueMessage extends BaseMessage {
  type: 'prospectqueue'
  intro: string
}

type Message = TextMessage | ABMessage | ClarifyMessage | IntelMessage | GapMapMessage | ReachMapMessage | LinkedInPostMessage | ProspectQueueMessage

const QUICK_PROMPTS = [
  'Generate posts',
  'Do market research',
  'Build outreach sequence',
  'Run A/B variants',
  'Analyze feedback signals',
]

const DEMO_MESSAGES: Message[] = [
  {
    id: '1',
    role: 'user',
    type: 'text',
    content: "What's the current positioning gap in the AI SDR market?",
    timestamp: '09:42',
  },
  {
    id: '2',
    role: 'agent',
    type: 'intel',
    stage: 'research',
    intro: 'Scanning competitor messaging, job postings, and audience forums across 34 sources...',
    title: 'AI SDR Market: Significant Personalisation Gap Identified',
    summary:
      'The AI SDR market is converging on volume-first messaging — "10× your pipeline", "book more meetings automatically". Lilian\'s opportunity is authenticity at scale: personalised outreach grounded in real buyer signals, not spray-and-pray automation. VP Sales buyers are fatigued by generic AI SDRs.',
    signals: [
      { label: 'Competitor gap', sentiment: 'positive', detail: 'Apollo, Outreach, and Clay all lead with volume metrics. Zero messaging around reply quality or conversation depth.' },
      { label: 'Audience signal', sentiment: 'positive', detail: 'r/sales and LinkedIn: "AI SDRs feel robotic" — 3.2K engagements this week. Buyers want human-feeling outreach.' },
      { label: 'Pricing pressure', sentiment: 'negative', detail: 'Race-to-bottom on per-seat pricing emerging. Lilian should avoid competing here.' },
    ],
    sources: 34,
    timestamp: '09:42',
  },
  {
    id: '3',
    role: 'agent',
    type: 'gapmap',
    stage: 'research',
    intro: 'Mapped competitor positioning on Price vs Automation Level. Click an empty area to generate a segment-specific outreach sequence.',
    title: 'AI SDR Positioning Gap Map',
    xLabel: 'Price (low -> high)',
    yLabel: 'Automation Level (low -> high)',
    competitors: [
      { name: 'Apollo', x: 58, y: 74 },
      { name: 'Outreach', x: 81, y: 78 },
      { name: 'Clay', x: 69, y: 64 },
      { name: 'Lemlist', x: 46, y: 52 },
    ],
    gaps: [
      {
        id: 'high-auto-low-price',
        label: 'Gap A\nHigh Auto / Low Price',
        x: 20,
        y: 82,
        description: 'high-automation / low-price',
      },
      {
        id: 'mid-auto-mid-price',
        label: 'Gap B\nMid Auto / Mid Price',
        x: 38,
        y: 55,
        description: 'balanced automation / mid-price',
      },
    ],
    timestamp: '09:43',
  },
  {
    id: '4',
    role: 'user',
    type: 'text',
    content: 'Now write three outreach variants targeting VP Sales at Series B companies',
    timestamp: '09:44',
  },
  {
    id: '5',
    role: 'agent',
    type: 'ab',
    stage: 'ab',
    intro: "Generated two lead variants from the positioning gap signal. A leads with competitor contrast, B leads with buyer fatigue empathy.",
    variantA: {
      label: 'Variant A',
      angle: 'Competitor gap angle',
      subject: 'Your AI SDR is filling pipeline. Lilian fills conversations.',
      hook: "Most AI SDRs measure success in meetings booked. Lilian measures it in replies that actually go somewhere — because your VP Sales quota doesn't care about ghost meetings.",
      cta: "See Lilian's reply rate benchmarks",
      score: 18,
    },
    variantB: {
      label: 'Variant B',
      angle: 'Buyer empathy angle',
      subject: "You've probably ignored 3 AI SDR emails today.",
      hook: "So have your prospects. The problem isn't the volume — it's that they all sound the same. Lilian reads the room before she writes the email.",
      cta: 'Watch Lilian research a prospect live',
      score: 26,
    },
    timestamp: '09:44',
  },
  {
    id: '6',
    role: 'agent',
    type: 'clarify',
    stage: 'generate',
    question: 'Which channel should we deploy these on first?',
    options: [
      { label: 'LinkedIn', value: 'linkedin' },
      { label: 'Cold Email', value: 'email' },
      { label: 'Both simultaneously', value: 'both' },
    ],
    timestamp: '09:44',
  },
  {
    id: '7',
    role: 'agent',
    type: 'linkedinpost',
    stage: 'generate',
    intro: 'Drafted a LinkedIn post preview. You can edit the description, regenerate the image, or upload a custom image before publishing.',
    title: 'LinkedIn Post Draft: Signal-Aware Outreach Wins',
    description:
      'Most outreach fails because automation reads like automation. The next edge is signal-aware personalization that feels human, specific, and worth replying to.',
    imageSeed: 2,
    timestamp: '09:45',
  },
  {
    id: '8',
    role: 'agent',
    type: 'reachmap',
    stage: 'feedback',
    intro: 'Multi-channel reach map is ready. Bubble size tracks reply rate, so you can quickly reallocate effort to the strongest channel.',
    title: 'Campaign Attention Map: LinkedIn vs Email vs Twitter',
    channels: [
      { id: 'linkedin', label: 'LinkedIn', replyRate: 17, x: 67, y: 58, color: '#111111' },
      { id: 'email', label: 'Email', replyRate: 3, x: 30, y: 32, color: '#555555' },
      { id: 'twitter', label: 'Twitter', replyRate: 7, x: 78, y: 24, color: '#777777' },
    ],
    timestamp: '09:46',
  },
]

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center', padding: '12px 0' }}>
      <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--signal-glow)', border: '1px solid var(--border-bright)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Zap size={13} color="var(--signal)" strokeWidth={2.5} />
      </div>
      <div style={{ display: 'flex', gap: 4, padding: '8px 12px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, alignItems: 'center' }}>
        <div className="typing-dot" style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--text-muted)' }} />
        <div className="typing-dot" style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--text-muted)' }} />
        <div className="typing-dot" style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--text-muted)' }} />
      </div>
    </div>
  )
}

function EmptyLandingState({
  input,
  onInputChange,
  onSubmit,
  onQuickPrompt,
}: {
  input: string
  onInputChange: (value: string) => void
  onSubmit: () => void
  onQuickPrompt: (prompt: string) => void
}) {
  const landingInputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = landingInputRef.current
    if (!el) return

    const maxHeight = 170
    el.style.height = 'auto'
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 52), maxHeight)}px`
    el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden'
  }, [input])

  return (
    <div
      style={{
        minHeight: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 24px 32px',
        background: 'var(--bg-primary)',
      }}
    >
      <div style={{ width: 'min(780px, 100%)', fontFamily: 'var(--font-sans)' }}>
        <div style={{ marginBottom: 28 }}>
          <p style={{ fontSize: 18, color: 'var(--text-secondary)', marginBottom: 4, letterSpacing: '-0.02em' }}>
            Hi Chavi
          </p>
          <h1
            style={{
              fontSize: 'clamp(34px, 5vw, 56px)',
              lineHeight: 1.02,
              letterSpacing: '-0.05em',
              color: 'var(--text-primary)',
              fontWeight: 500,
              margin: 0,
              fontFamily: 'var(--font-display)',
            }}
          >
            Where should we start?
          </h1>
        </div>

        <div
          style={{
            borderRadius: 32,
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            boxShadow: '0 24px 80px rgba(0, 0, 0, 0.08)',
            padding: '18px 20px 16px',
            marginBottom: 24,
          }}
        >
          <textarea
            ref={landingInputRef}
            value={input}
            onChange={e => onInputChange(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                onSubmit()
              }
            }}
            placeholder="Ask Veracity"
            rows={1}
            style={{
              width: '100%',
              minHeight: 52,
              maxHeight: 170,
              resize: 'none',
              overflowY: 'hidden',
              border: 'none',
              background: 'transparent',
              color: 'var(--text-primary)',
              fontSize: 16,
              lineHeight: 1.5,
              fontFamily: 'var(--font-sans)',
              caretColor: 'var(--text-primary)',
            }}
          />

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              marginTop: 18,
              color: '#d9d9d9',
            }}
          >
            <button
              type="button"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                border: 'none',
                background: 'transparent',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                fontSize: 14,
                fontFamily: 'var(--font-sans)',
              }}
            >
              <Plus size={18} strokeWidth={2} />
            </button>

              <button
                type="button"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 999,
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
                onClick={onSubmit}
              >
                <Mic size={16} strokeWidth={2} />
              </button>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          {QUICK_PROMPTS.map(prompt => {
            const Icon =
              prompt === 'Generate posts'
                ? FileText
                : prompt === 'Do market research'
                  ? Search
                  : prompt === 'Build outreach sequence'
                    ? Sparkles
                    : prompt === 'Run A/B variants'
                      ? GitBranch
                      : prompt === 'Analyze feedback signals'
                        ? BarChart2
                        : Sparkles

            return (
              <button
                key={prompt}
                type="button"
                onClick={() => onQuickPrompt(prompt)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  borderRadius: 999,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-card)',
                    color: 'var(--text-secondary)',
                  padding: '13px 18px',
                  cursor: 'pointer',
                  fontSize: 16,
                  lineHeight: 1,
                    boxShadow: '0 8px 30px rgba(0, 0, 0, 0.06)',
                }}
              >
                <Icon size={16} strokeWidth={2} />
                <span>{prompt}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function MessageBubble({
  msg,
  selectedGapId,
  onSelectGap,
  contentChannelId,
  onMoveContent,
  isStreaming,
}: {
  msg: Message
  selectedGapId: string | null
  onSelectGap: (gap: GapZone) => void
  contentChannelId: string
  onMoveContent: (fromChannelId: string, toChannelId: string) => void
  isStreaming: boolean
}) {
  const isUser = msg.role === 'user'

  if (isUser && msg.type === 'text') {
    const textMsg = msg as TextMessage
    return (
      <div className="msg-in" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <div
          style={{
            maxWidth: '70%',
            padding: '10px 14px',
            borderRadius: '10px 10px 2px 10px',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-bright)',
            fontSize: 13,
            color: 'var(--text-primary)',
            lineHeight: 1.6,
          }}
        >
          {textMsg.content}
          <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4, textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
            {textMsg.timestamp}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="msg-in" style={{ display: 'flex', gap: 10, marginBottom: 20, alignItems: 'flex-start' }}>
      {/* Agent avatar */}
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: 6,
          background: 'var(--signal-glow)',
          border: '1px solid var(--border-bright)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          marginTop: 2,
        }}
      >
        <Zap size={13} color="var(--signal)" strokeWidth={2.5} />
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Stage badge */}
        {msg.stage && msg.stage !== 'idle' && (
          <StageBadge stage={msg.stage} pulse={false} />
        )}

        {/* Content */}
        {msg.type === 'text' && (
          <StreamResponseCard text={msg.content} isStreaming={isStreaming} />
        )}

        {msg.type === 'intel' && (
          <>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 6 }}>
              {msg.intro}
            </p>
            <IntelCard
              title={msg.title}
              summary={msg.summary}
              signals={msg.signals}
              sources={msg.sources}
            />
          </>
        )}

        {msg.type === 'ab' && (
          <>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 6 }}>
              {msg.intro}
            </p>
            <ABCard variantA={msg.variantA} variantB={msg.variantB} />
          </>
        )}

        {msg.type === 'gapmap' && (
          <>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 6 }}>
              {msg.intro}
            </p>
            <GapMapCard
              title={msg.title}
              xLabel={msg.xLabel}
              yLabel={msg.yLabel}
              competitors={msg.competitors}
              gaps={msg.gaps}
              selectedGapId={selectedGapId}
              onSelectGap={onSelectGap}
            />
          </>
        )}

        {msg.type === 'reachmap' && (
          <>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 6 }}>
              {msg.intro}
            </p>
            <ReachMapCard
              title={msg.title}
              channels={msg.channels}
              contentChannelId={contentChannelId}
              onMoveContent={onMoveContent}
            />
          </>
        )}

        {msg.type === 'linkedinpost' && (
          <>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 6 }}>
              {msg.intro}
            </p>
            <LinkedInPostCard
              title={msg.title}
              initialDescription={msg.description}
              initialSeed={msg.imageSeed}
            />
          </>
        )}

        {msg.type === 'clarify' && (
          <ClarifyCard
            question={msg.question}
            options={msg.options}
          />
        )}

        {msg.type === 'prospectqueue' && (
          <>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 6 }}>
              {msg.intro}
            </p>
            <LiveProspectQueue />
          </>
        )}

        <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 6, fontFamily: 'var(--font-mono)' }}>
          {msg.timestamp}
        </p>
      </div>
    </div>
  )
}

interface ChatWorkspaceProps {
  activeTab: SidebarTab
  workspaceSessionId: number
  showNewChatLanding: boolean
  selectedHistorySourceId: string
  onHistorySourceSelect: (sourceId: string) => void
}

function PerplexityResearchDemo({
  selectedHistorySourceId,
  onHistorySourceSelect,
}: {
  selectedHistorySourceId: string
  onHistorySourceSelect: (sourceId: string) => void
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="msg-in" style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <div
          style={{
            maxWidth: '74%',
            padding: '10px 14px',
            borderRadius: '10px 10px 2px 10px',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-bright)',
            fontSize: 13,
            color: 'var(--text-primary)',
            lineHeight: 1.6,
          }}
        >
          {HISTORY_RESEARCH_QUERY}
          <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4, textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
            09:42
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 6,
            background: 'var(--signal-glow)',
            border: '1px solid var(--border-bright)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            marginTop: 2,
          }}
        >
          <Zap size={13} color="var(--signal)" strokeWidth={2.5} />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <StageBadge stage="research" pulse={false} />
          <div style={{ borderRadius: 12, border: '1px solid var(--border-bright)', background: 'var(--bg-card)', marginTop: 8, overflow: 'hidden' }}>
            <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elevated)', display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
              <p style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--signal)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Perplexity-Style Research Response
              </p>
              <p style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                4 sources analyzed
              </p>
            </div>

            <div style={{ padding: '14px' }}>
              <p style={{ fontSize: 15, color: 'var(--text-primary)', fontWeight: 600, lineHeight: 1.4, marginBottom: 10 }}>
                The biggest open gap is high-trust personalization at scale, not more automation volume.
              </p>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 12 }}>
                Leading AI SDR products still anchor their narrative to sends, sequences, and booked-meeting volume. Across operator communities and buyer-trend reports,
                VP Sales teams are asking for signal-aware outreach that sounds human, references real account context, and avoids commodity automation patterns.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                {[
                  'Category leaders cluster on automation breadth, leaving personalization quality under-positioned.',
                  'Mid-market buyers respond better when first-touch messages cite concrete trigger events.',
                  'Pricing compression is increasing in seat-based automation tiers, reducing defensibility.',
                ].map(point => (
                  <p key={point} style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    • {point}
                  </p>
                ))}
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                  Sources
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {HISTORY_RESEARCH_SOURCES.map((source, index) => {
                    const isSelected = selectedHistorySourceId === source.id
                    return (
                      <button
                        key={source.id}
                        onClick={() => onHistorySourceSelect(source.id)}
                        style={{
                          borderRadius: 999,
                          border: isSelected ? '1px solid var(--signal)' : '1px solid var(--border-bright)',
                          background: isSelected ? 'var(--signal-glow)' : 'var(--bg-elevated)',
                          color: isSelected ? 'var(--signal)' : 'var(--text-secondary)',
                          fontSize: 11,
                          fontFamily: 'var(--font-mono)',
                          padding: '5px 10px',
                          cursor: 'pointer',
                        }}
                        title={`Show ${source.domain} in right sidebar`}
                      >
                        [{index + 1}] {source.domain}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
          <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 6, fontFamily: 'var(--font-mono)' }}>
            09:42
          </p>
        </div>
      </div>
    </div>
  )
}

function EmptyWorkspaceState({
  activeTab,
  selectedGapId,
  onSelectGap,
  contentChannelId,
  onMoveContent,
  selectedHistorySourceId,
  onHistorySourceSelect,
}: {
  activeTab: SidebarTab
  selectedGapId: string | null
  onSelectGap: (gap: GapZone) => void
  contentChannelId: string
  onMoveContent: (fromChannelId: string, toChannelId: string) => void
  selectedHistorySourceId: string
  onHistorySourceSelect: (sourceId: string) => void
}) {
  const tabWorkspaceStyle: React.CSSProperties = {
    width: '100%',
    minHeight: '100%',
    padding: '24px 24px 32px',
    boxSizing: 'border-box',
  }

  if (activeTab === 'intelligence') {
    return (
      <div style={tabWorkspaceStyle}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <IntelCard
            title="AI SDR Market: Significant Personalisation Gap Identified"
            summary="The AI SDR market is converging on volume-first messaging. The opening here is authenticity at scale: personalised outreach grounded in real buyer signals, not spray-and-pray automation."
            signals={[
              { label: 'Competitor gap', sentiment: 'positive', detail: 'Apollo, Outreach, and Clay all lead with volume metrics. Zero messaging around reply quality or conversation depth.' },
              { label: 'Audience signal', sentiment: 'positive', detail: 'r/sales and LinkedIn: "AI SDRs feel robotic" - buyers want human-feeling outreach.' },
              { label: 'Pricing pressure', sentiment: 'negative', detail: 'Race-to-bottom on per-seat pricing is emerging. Avoid competing here.' },
            ]}
            sources={34}
          />

          <GapMapCard
            title="AI SDR Positioning Gap Map"
            xLabel="Price (low -> high)"
            yLabel="Automation Level (low -> high)"
            competitors={[
              { name: 'Apollo', x: 58, y: 74 },
              { name: 'Outreach', x: 81, y: 78 },
              { name: 'Clay', x: 69, y: 64 },
              { name: 'Lemlist', x: 46, y: 52 },
            ]}
            gaps={[
              { id: 'high-auto-low-price', label: 'Gap A\nHigh Auto / Low Price', x: 20, y: 82, description: 'high-automation / low-price' },
              { id: 'mid-auto-mid-price', label: 'Gap B\nMid Auto / Mid Price', x: 38, y: 55, description: 'balanced automation / mid-price' },
            ]}
            selectedGapId={selectedGapId}
            onSelectGap={onSelectGap}
          />
        </div>
      </div>
    )
  }

  if (activeTab === 'outreach') {
    return (
      <div style={tabWorkspaceStyle}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <LiveProspectQueue />
        </div>
      </div>
    )
  }

  if (activeTab === 'content') {
    return (
      <div style={tabWorkspaceStyle}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <LinkedInPostCard
            title="LinkedIn Post Draft: Signal-Aware Outreach Wins"
            initialDescription="Most outreach fails because automation reads like automation. The next edge is signal-aware personalization that feels human, specific, and worth replying to."
            initialSeed={2}
          />
        </div>
      </div>
    )
  }

  if (activeTab === 'signals') {
    return (
      <div style={tabWorkspaceStyle}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ReachMapCard
            title="Campaign Attention Map: LinkedIn vs Email vs Twitter"
            channels={[
              { id: 'linkedin', label: 'LinkedIn', replyRate: 17, x: 67, y: 58, color: '#111111' },
              { id: 'email', label: 'Email', replyRate: 3, x: 30, y: 32, color: '#555555' },
              { id: 'twitter', label: 'Twitter', replyRate: 7, x: 78, y: 24, color: '#777777' },
            ]}
            contentChannelId={contentChannelId}
            onMoveContent={onMoveContent}
          />
        </div>
      </div>
    )
  }

  if (activeTab === 'ab') {
    return (
      <div style={tabWorkspaceStyle}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ABCard
            variantA={{
              label: 'Variant A',
              angle: 'Competitor gap angle',
              subject: 'Your AI SDR is filling pipeline. Lilian fills conversations.',
              hook: "Most AI SDRs measure success in meetings booked. Lilian measures it in replies that actually go somewhere - because your VP Sales quota doesn't care about ghost meetings.",
              cta: "See Lilian's reply rate benchmarks",
              score: 18,
            }}
            variantB={{
              label: 'Variant B',
              angle: 'Buyer empathy angle',
              subject: "You've probably ignored 3 AI SDR emails today.",
              hook: "So have your prospects. The problem isn't the volume - it's that they all sound the same. Lilian reads the room before she writes the email.",
              cta: 'Watch Lilian research a prospect live',
              score: 26,
            }}
          />
        </div>
      </div>
    )
  }

  return (
    <div style={tabWorkspaceStyle}>
      <PerplexityResearchDemo selectedHistorySourceId={selectedHistorySourceId} onHistorySourceSelect={onHistorySourceSelect} />
    </div>
  )
}

export default function ChatWorkspace({
  activeTab,
  workspaceSessionId,
  showNewChatLanding,
  selectedHistorySourceId,
  onHistorySourceSelect,
}: ChatWorkspaceProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [selectedGapId, setSelectedGapId] = useState<string | null>(null)
  const [contentChannelId, setContentChannelId] = useState('email')
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const resolveStage = (action?: string): Stage | undefined => {
    if (!action) return undefined
    const lower = action.toLowerCase()
    if (lower.includes('research') || lower.includes('scan') || lower.includes('intel')) return 'research'
    if (lower.includes('ab') || lower.includes('variant')) return 'ab'
    if (lower.includes('feedback') || lower.includes('signal')) return 'feedback'
    if (lower.includes('refine')) return 'refined'
    if (lower.includes('generate') || lower.includes('draft') || lower.includes('write') || lower.includes('create')) return 'generate'
    return undefined
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing])

  useEffect(() => {
    setMessages([])
    setInput('')
    setTyping(false)
    setSelectedGapId(null)
    setContentChannelId('email')
  }, [activeTab, workspaceSessionId])

  const sendMessage = async () => {
    const trimmedInput = input.trim()
    if (!trimmedInput) return

    const userMsg: TextMessage = {
      id: Date.now().toString(),
      role: 'user',
      type: 'text',
      content: trimmedInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setTyping(true)

    const streamMessageId = `${Date.now()}-stream`
    let hasStreamedText = false
    let streamDone = false

    const getDisplayText = (chunk: AnalyseStreamChunk): string => {
      if (typeof chunk.text !== 'string') return ''
      return extractStreamDisplayText(chunk.text)
    }

    const upsertStreamMessage = (chunk: AnalyseStreamChunk) => {
      const chunkText = getDisplayText(chunk)
      if (!chunkText) return

      const stage = resolveStage(chunk.action)
      const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

      setMessages(prev => {
        const index = prev.findIndex(msg => msg.id === streamMessageId)
        if (index === -1) {
          hasStreamedText = true
          return [
            ...prev,
            {
              id: streamMessageId,
              role: 'agent',
              type: 'text',
              stage,
              content: chunkText,
              timestamp,
            },
          ]
        }

        const next = [...prev]
        const existing = next[index] as TextMessage
        next[index] = {
          ...existing,
          content: chunkText,
          stage: stage ?? existing.stage,
          timestamp,
        }
        return next
      })
    }

    try {
      await streamAnalyse(
        {
          query: trimmedInput,
          session_id: `workspace-${workspaceSessionId}-${activeTab}`,
          use_mock: false,
        },
        {
          onChunk: chunk => {
            if (chunk.error) {
              throw new Error(chunk.detail || chunk.error)
            }

            if (chunk.done) {
              streamDone = true
              return
            }

            upsertStreamMessage(chunk)
          },
        }
      )

      // Do not add noisy fallback messages for valid non-text/done-only stream completions.
      if (!hasStreamedText && !streamDone) return
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to connect to analysis stream.'
      setMessages(prev => [
        ...prev,
        {
          id: `${Date.now()}-stream-error`,
          role: 'agent',
          type: 'text',
          stage: 'feedback',
          content: `Connection error: ${message}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ])
    } finally {
      setTyping(false)
    }
  }

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const handleGapSelect = (gap: GapZone) => {
    setSelectedGapId(gap.id)

    const agentMsg: TextMessage = {
      id: `${Date.now()}-gap`,
      role: 'agent',
      type: 'text',
      stage: 'generate',
      content: `I'll generate an outreach sequence specifically for this untapped ${gap.description} segment.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    setMessages(prev => [...prev, agentMsg])
  }

  const handleMoveContent = (fromChannelId: string, toChannelId: string) => {
    setContentChannelId(toChannelId)

    const channelName = (id: string) => {
      if (id === 'linkedin') return 'LinkedIn'
      if (id === 'email') return 'Email'
      if (id === 'twitter') return 'Twitter'
      return id
    }

    const fromName = channelName(fromChannelId)
    const toName = channelName(toChannelId)

    const content =
      fromChannelId === 'email' && toChannelId === 'linkedin'
        ? 'Stop emailing; moving all content resources to LinkedIn. I\'ll rebuild the sequence for LinkedIn-first execution.'
        : `Reallocating content from ${fromName} to ${toName}. I\'ll shift the campaign plan to prioritize ${toName}.`

    const agentMsg: TextMessage = {
      id: `${Date.now()}-reach`,
      role: 'agent',
      type: 'text',
      stage: 'feedback',
      content,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    setMessages(prev => [...prev, agentMsg])
  }

  const handleGenerateLinkedInPost = () => {
    const postMsg: LinkedInPostMessage = {
      id: `${Date.now()}-linkedinpost`,
      role: 'agent',
      type: 'linkedinpost',
      stage: 'generate',
      intro: 'Drafted a LinkedIn post preview. You can edit the description, regenerate the image, or upload a custom image before publishing.',
      title: 'LinkedIn Post Draft: Signal-Aware Outreach Wins',
      description:
        'Most outreach fails because automation reads like automation. The next edge is signal-aware personalization that feels human, specific, and worth replying to.',
      imageSeed: 2,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    setMessages(prev => [...prev, postMsg])
  }

  const quickActions = activeTab === 'intelligence'
    ? [
        'Generate positioning gap map',
        'Generate competitor language map',
        'Generate audience pain map',
        'Generate channel attention map',
      ]
    : [
        'Scan competitor messaging',
        'Generate LinkedIn post',
        'Run A/B on last variant',
        'Show feedback signals',
      ]

  const showEmptyWorkspace = messages.length === 0 && !typing
  const handleQuickPrompt = (prompt: string) => {
    setInput(prompt)
  }

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        background: 'var(--bg-primary)',
      }}
    >
      {/* Top bar */}
      <div
        style={{
          height: 52,
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 20px',
          gap: 12,
          background: 'var(--bg-secondary)',
          flexShrink: 0,
        }}
      >
        <div>
          <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
            Veracity
          </p>
          <p style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            Signal → Intelligence → Action
          </p>
        </div>

        
      </div>

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: showEmptyWorkspace ? '0' : '24px 24px 8px',
        }}
      >
        {showEmptyWorkspace ? (
          showNewChatLanding ? (
            <EmptyLandingState
              input={input}
              onInputChange={setInput}
              onSubmit={sendMessage}
              onQuickPrompt={handleQuickPrompt}
            />
          ) : (
            <EmptyWorkspaceState
              activeTab={activeTab}
              selectedGapId={selectedGapId}
              onSelectGap={handleGapSelect}
              contentChannelId={contentChannelId}
              onMoveContent={handleMoveContent}
              selectedHistorySourceId={selectedHistorySourceId}
              onHistorySourceSelect={onHistorySourceSelect}
            />
          )
        ) : (
          messages.map((msg, index) => (
            <MessageBubble
              key={msg.id}
              msg={msg}
              selectedGapId={selectedGapId}
              onSelectGap={handleGapSelect}
              contentChannelId={contentChannelId}
              onMoveContent={handleMoveContent}
              isStreaming={
                typing &&
                index === messages.length - 1 &&
                msg.role === 'agent' &&
                msg.type === 'text'
              }
            />
          ))
        )}
        {typing && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      {!showEmptyWorkspace && (
        <div
          style={{
            padding: '12px 20px 16px',
            borderTop: '1px solid var(--border)',
            background: 'var(--bg-secondary)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
            {quickActions.map(action => (
              <button
                key={action}
                onClick={() => {
                  if (action === 'Generate LinkedIn post') {
                    handleGenerateLinkedInPost()
                    return
                  }
                  setInput(action)
                }}
                style={{
                  padding: '4px 10px',
                  borderRadius: 4,
                  border: '1px solid var(--border-bright)',
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-muted)',
                  fontSize: 11,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-sans)',
                  transition: 'all 0.15s',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-secondary)'
                  ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--signal-dim)'
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)'
                  ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-bright)'
                }}
              >
                {action}
              </button>
            ))}
          </div>

          {/* Text input */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
          </div>

          <div
            style={{
              display: 'flex',
              gap: 10,
              alignItems: 'flex-end',
              padding: '10px 12px',
              borderRadius: 10,
              border: '1px solid var(--border-bright)',
              background: 'var(--bg-card)',
              transition: 'border-color 0.2s',
            }}
            onFocusCapture={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--signal-dim)' }}
            onBlurCapture={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border-bright)' }}
          >
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Describe what you need — research a market, write outreach, compare variants, or close the loop..."
              rows={1}
              style={{
                flex: 1,
                resize: 'none',
                border: 'none',
                background: 'transparent',
                fontSize: 13,
                color: 'var(--text-primary)',
                lineHeight: 1.6,
                fontFamily: 'var(--font-sans)',
                maxHeight: 120,
                overflow: 'auto',
              }}
            />
            <button
              onClick={sendMessage}
              style={{
                width: 32,
                height: 32,
                borderRadius: 6,
                border: 'none',
                background: input.trim() ? 'var(--signal)' : 'var(--bg-elevated)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: input.trim() ? 'pointer' : 'default',
                flexShrink: 0,
                transition: 'all 0.2s',
              }}
            >
              <Send size={14} color={input.trim() ? '#ffffff' : 'var(--text-muted)'} strokeWidth={2} />
            </button>
          </div>

          <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 8, textAlign: 'center', fontFamily: 'var(--font-mono)' }}>
            Veracity · vectoragents.ai · Signal-to-Action Agent
          </p>
        </div>
      )}

    </div>
  )
}
