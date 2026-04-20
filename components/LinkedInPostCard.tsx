'use client'

import { useMemo, useRef, useState } from 'react'
import { CircleDot, Image as ImageIcon, RefreshCw, SendHorizontal } from 'lucide-react'
import { useTypingAnimation } from '@/hooks/useTypingAnimation'

interface LinkedInPostCardProps {
  title: string
  initialDescription: string
  initialSeed: number
  isStreaming?: boolean
  generatedPosts?: LinkedInGeneratedPost[]
}

interface LinkedInGeneratedPost {
  id?: string
  angle?: string
  hook?: string
  body?: string
  cta?: string
  hashtags?: string[]
  image_url?: string
}

type Channel = 'linkedin' | 'email'
type RewriteMode = 'shorter' | 'punchier' | 'formal' | 'regenerate'

const HASHTAGS = ['#AISales', '#SDR', '#B2BSales', '#SalesSignals']
const IMG_STYLES = [
  'Abstract geometric · navy + amber',
  'Bold typography · dark bg',
  'Clean product mockup',
  'Isometric diagram · teal',
  'Minimalist split screen',
]

function buildMockImage(seed: number, title: string) {
  const palette = [
    ['#111111', '#363636', '#d7d7d7'],
    ['#1b1b1b', '#565656', '#eeeeee'],
    ['#141414', '#404040', '#dcdcdc'],
    ['#171717', '#4b4b4b', '#efefef'],
  ][seed % 4]

  const heading = title.length > 40 ? `${title.slice(0, 37)}...` : title

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="628" viewBox="0 0 1200 628">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${palette[0]}" />
          <stop offset="100%" stop-color="${palette[1]}" />
        </linearGradient>
      </defs>
      <rect width="1200" height="628" fill="url(#bg)" />
      <rect x="60" y="60" width="1080" height="508" rx="26" fill="#ffffff" fill-opacity="0.08" />
      <rect x="130" y="140" width="460" height="22" rx="11" fill="#ffffff" fill-opacity="0.38" />
      <rect x="130" y="176" width="390" height="22" rx="11" fill="#ffffff" fill-opacity="0.24" />
      <rect x="130" y="230" width="760" height="18" rx="9" fill="#ffffff" fill-opacity="0.20" />
      <rect x="130" y="262" width="680" height="18" rx="9" fill="#ffffff" fill-opacity="0.16" />
      <text x="130" y="364" font-family="Arial, Helvetica, sans-serif" font-size="42" font-weight="700" fill="#ffffff">${heading
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')}</text>
    </svg>
  `

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

const DEFAULT_EMAIL_TEXT = `Subject: Your AI SDR is filling pipeline. Lilian fills conversations.

Hi [First name],

Most AI SDRs measure success in meetings booked. Lilian measures it in replies that actually go somewhere.

Your VP Sales quota does not care about ghost meetings - it cares about deals.

Worth 15 minutes to see the difference?`

export default function LinkedInPostCard({ title, initialDescription, initialSeed, isStreaming = false, generatedPosts }: LinkedInPostCardProps) {
  const [channel, setChannel] = useState<Channel>('linkedin')
  const displayTitle = useTypingAnimation({ text: title, isActive: isStreaming })
  const [activePostIndex, setActivePostIndex] = useState(0)
  const activePost = generatedPosts?.[activePostIndex]
  const generatedPostText = [activePost?.hook, activePost?.body, activePost?.cta]
    .filter(Boolean)
    .join('\n\n')
    .trim()
  const initialLinkedInText = generatedPostText || initialDescription
  const [textByChannel, setTextByChannel] = useState<Record<Channel, string>>({
    linkedin: initialLinkedInText,
    email: DEFAULT_EMAIL_TEXT,
  })
  const [seed, setSeed] = useState(initialSeed)
  const [imgStyleIndex, setImgStyleIndex] = useState(0)
  const [imgPrompt, setImgPrompt] = useState('')
  const [textPrompt, setTextPrompt] = useState('')
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [imageGenerated, setImageGenerated] = useState(false)
  const [statusText, setStatusText] = useState('Ready to publish')
  const [statusColor, setStatusColor] = useState('#639922')
  const [footerText, setFooterText] = useState('Generated from competitor gap signal · 3 sources')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const currentText = textByChannel[channel]
  const displayHashtags = activePost?.hashtags?.length ? activePost.hashtags : HASHTAGS
  const charLimit = channel === 'linkedin' ? 3000 : 999999
  const countWarn = currentText.length > charLimit * 0.9

  const imageSrc = useMemo(
    () => uploadedImage ?? activePost?.image_url ?? buildMockImage(seed, displayTitle),
    [uploadedImage, activePost?.image_url, seed, displayTitle]
  )
  const showImage = Boolean(uploadedImage || activePost?.image_url || imageGenerated)

  const handleSelectPost = (index: number) => {
    setActivePostIndex(index)
    const selected = generatedPosts?.[index]
    if (!selected) return

    const nextLinkedInText = [selected.hook, selected.body, selected.cta]
      .filter(Boolean)
      .join('\n\n')
      .trim()

    if (!nextLinkedInText) return

    setTextByChannel(prev => ({ ...prev, linkedin: nextLinkedInText }))
    setUploadedImage(null)
    setImageGenerated(Boolean(selected.image_url))
    setStatus('Loaded generated post', '#639922')
    setFooterText(`Loaded variant ${selected.id || index + 1}`)
  }

  const setCurrentText = (value: string) => {
    setTextByChannel(prev => ({ ...prev, [channel]: value }))
  }

  const setStatus = (label: string, color: string) => {
    setStatusText(label)
    setStatusColor(color)
  }

  const rewriteText = (mode: RewriteMode) => {
    setStatus('Rewriting...', '#EF9F27')
    let next = currentText

    if (mode === 'shorter') {
      next = currentText
        .split(/\s+/)
        .slice(0, 28)
        .join(' ')
      if (!next.endsWith('.') && !next.endsWith('!')) next = `${next}.`
    }

    if (mode === 'punchier') {
      next = currentText
        .replace(/really/gi, '')
        .replace(/very/gi, '')
        .replace(/\s{2,}/g, ' ')
        .trim()
      if (!next.endsWith('!')) next = `${next}!`
    }

    if (mode === 'formal') {
      next = currentText
        .replace(/doesn't/gi, 'does not')
        .replace(/can't/gi, 'cannot')
        .replace(/you're/gi, 'you are')
        .replace(/it's/gi, 'it is')
    }

    if (mode === 'regenerate') {
      next = channel === 'linkedin'
        ? 'Everyone promises 10x pipeline.\n\nMost deliver 10x noise.\n\nLilian skips the noise with signal-aware outreach that sounds human and converts like your best rep.'
        : 'Subject: The SDR tool that reads the room\n\nHi [First name],\n\nYour prospects are flooded with AI-generated outreach.\n\nLilian researches each account signal before writing a single line. That is why reply rates improve without increasing send volume.'
    }

    setCurrentText(next)
    setStatus(mode === 'regenerate' ? 'Rewritten · regenerate' : `Rewritten · ${mode}`, '#639922')
    setFooterText(mode === 'regenerate' ? 'Rewritten · regenerate · via AI' : `Rewritten · ${mode} · via AI`)
  }

  const applyTextPrompt = () => {
    const prompt = textPrompt.trim()
    if (!prompt) return

    setStatus('Applying prompt...', '#EF9F27')
    const p = prompt.toLowerCase()

    let next = currentText
    if (p.includes('stat') || p.includes('number') || p.includes('data')) {
      next = channel === 'linkedin'
        ? '340% - that is how fast AI SDR adoption is growing.\n\nReply rates are still dropping.\n\nMore volume without signal is noise. Lilian flips that equation.'
        : 'Subject: 340% market growth. Falling reply rates.\n\nHi [First name],\n\nAI SDR adoption is up 340% YoY while reply rates are down.\n\nLilian improves outcomes by grounding outreach in live buyer signals.'
    } else if (p.includes('question') || p.includes('hook')) {
      next = channel === 'linkedin'
        ? 'What if your AI SDR read the room before sending?\n\nNot just CRM fields - real signals: job changes, funding rounds, and competitor switches.'
        : 'Subject: What if your AI SDR actually read the room?\n\nHi [First name],\n\nDoes your current tool know your prospect just switched from a competitor?\n\nLilian does, and writes accordingly.'
    } else {
      next = channel === 'linkedin'
        ? 'Everyone is automating outreach. Few are personalizing it with intent signals.\n\nThat is where the next reply-rate lift comes from.'
        : 'Subject: A better way to scale outbound\n\nHi [First name],\n\nAutomation without context is easy to ignore.\n\nLilian pairs automation with account-level signal intelligence.'
    }

    setCurrentText(next)
    setTextPrompt('')
    setStatus('Updated from prompt', '#639922')
    setFooterText(`Updated · "${prompt}"`)
  }

  const generateImage = (type: 'restyle' | 'new') => {
    setStatus(type === 'restyle' ? 'Restyling visual...' : 'Generating visual...', '#EF9F27')
    setSeed(prev => prev + 1)
    setUploadedImage(null)
    setImageGenerated(true)
    setImgStyleIndex(prev => (prev + 1) % IMG_STYLES.length)
    setStatus('Visual ready', '#639922')
    setFooterText(`Visual generated · ${IMG_STYLES[(imgStyleIndex + 1) % IMG_STYLES.length]}`)
  }

  const applyImagePrompt = () => {
    if (!imgPrompt.trim()) return
    setImageGenerated(true)
    setSeed(prev => prev + 1)
    setUploadedImage(null)
    setStatus('Visual ready', '#639922')
    setFooterText(`Visual generated · ${imgPrompt.trim()}`)
    setImgPrompt('')
  }

  const onUploadClick = () => fileInputRef.current?.click()

  const onFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedImage(reader.result)
        setImageGenerated(true)
        setStatus('Visual ready', '#639922')
        setFooterText('Visual uploaded · custom image')
      }
    }
    reader.readAsDataURL(file)
  }

  const emailLines = currentText.split('\n')
  const emailSubject = emailLines[0]?.replace(/^Subject:\s*/i, '') || 'AI outreach draft'
  const emailBody = emailLines.slice(2).join('\n')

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
          gap: 8,
          padding: '11px 14px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg-elevated)',
        }}
      >
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            onClick={() => setChannel('linkedin')}
            style={{
              padding: '4px 12px',
              borderRadius: 6,
              border: '1px solid var(--border-bright)',
              background: channel === 'linkedin' ? 'var(--bg-card)' : 'transparent',
              color: channel === 'linkedin' ? 'var(--text-primary)' : 'var(--text-muted)',
              cursor: 'pointer',
              fontSize: 12,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#0C447C' }} />
            LinkedIn
          </button>
          <button
            onClick={() => setChannel('email')}
            style={{
              padding: '4px 12px',
              borderRadius: 6,
              border: '1px solid var(--border-bright)',
              background: channel === 'email' ? 'var(--bg-card)' : 'transparent',
              color: channel === 'email' ? 'var(--text-primary)' : 'var(--text-muted)',
              cursor: 'pointer',
              fontSize: 12,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#854F0B' }} />
            Email
          </button>
        </div>

        <div style={{ flex: 1 }} />

        <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: statusColor }} />
          {statusText}
        </span>
      </div>

      {generatedPosts && generatedPosts.length > 0 && (
        <div
          style={{
            padding: '10px 14px',
            borderBottom: '1px solid var(--border)',
            background: 'var(--bg-card)',
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
          }}
        >
          {generatedPosts.map((post, index) => {
            const isActive = index === activePostIndex
            const label = post.id || `Post ${index + 1}`
            return (
              <button
                key={`${label}-${index}`}
                type="button"
                onClick={() => handleSelectPost(index)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: isActive ? '1px solid #0C447C' : '1px solid var(--border-bright)',
                  background: isActive ? '#E6F1FB' : 'transparent',
                  color: isActive ? '#0C447C' : 'var(--text-secondary)',
                  fontSize: 11,
                  cursor: 'pointer',
                }}
                title={post.angle || `LinkedIn post variant ${index + 1}`}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', minHeight: 340 }}>
        <div
          style={{
            padding: 14,
            borderRight: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div>
            <p style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 4 }}>Post copy</p>
            <div style={{ position: 'relative' }}>
              <textarea
                rows={5}
                value={currentText}
                onChange={e => setCurrentText(e.target.value)}
                style={{
                  width: '100%',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '9px 10px',
                  fontSize: 12,
                  color: 'var(--text-primary)',
                  resize: 'none',
                  background: 'var(--bg-card)',
                  fontFamily: 'var(--font-sans)',
                  lineHeight: 1.6,
                }}
              />
              <span style={{ position: 'absolute', bottom: 6, right: 8, fontSize: 10, color: countWarn ? '#854F0B' : 'var(--text-muted)' }}>
                {currentText.length}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            <button onClick={() => rewriteText('shorter')} style={editorButtonStyle}>Shorter</button>
            <button onClick={() => rewriteText('punchier')} style={editorButtonStyle}>Punchier</button>
            <button onClick={() => rewriteText('formal')} style={editorButtonStyle}>More formal</button>
            <button onClick={() => rewriteText('regenerate')} style={primaryButtonStyle}>
              <RefreshCw size={12} />
              Regenerate
            </button>
          </div>

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <input
              value={textPrompt}
              onChange={e => setTextPrompt(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') applyTextPrompt()
              }}
              placeholder='e.g. "Lead with a stat instead"'
              style={promptInputStyle}
            />
            <button onClick={applyTextPrompt} style={sendButtonStyle}>
              <SendHorizontal size={14} />
            </button>
          </div>

          <div>
            <p style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 4 }}>Visual</p>
            <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', background: 'var(--bg-secondary)' }}>
              {showImage ? (
                <img src={imageSrc} alt="Generated visual" style={{ width: '100%', height: 130, objectFit: 'cover', display: 'block' }} />
              ) : (
                <div onClick={() => generateImage('new')} style={{ height: 130, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, cursor: 'pointer' }}>
                  <ImageIcon size={24} style={{ opacity: 0.3 }} />
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>AI visual · click to generate</span>
                </div>
              )}

              <div style={{ padding: '7px 10px', borderTop: '1px solid var(--border)', display: 'flex', gap: 5, alignItems: 'center' }}>
                <button onClick={() => generateImage('restyle')} style={editorButtonStyle}>Restyle</button>
                <button onClick={() => generateImage('new')} style={editorButtonStyle}>New image</button>
                <button onClick={onUploadClick} style={editorButtonStyle}>Upload</button>
                <div style={{ flex: 1 }} />
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                  {uploadedImage ? 'Uploaded' : activePost?.image_url ? 'Generated' : imageGenerated ? IMG_STYLES[imgStyleIndex] : ''}
                </span>
              </div>
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={onFileChange} style={{ display: 'none' }} />
          </div>

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <input
              value={imgPrompt}
              onChange={e => setImgPrompt(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') applyImagePrompt()
              }}
              placeholder='e.g. "Dark background, bold typography"'
              style={promptInputStyle}
            />
            <button onClick={applyImagePrompt} style={sendButtonStyle}>
              <SendHorizontal size={14} />
            </button>
          </div>

          <div>
            <p style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 4 }}>Hashtags</p>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {displayHashtags.map(tag => (
                <span key={tag} style={{ padding: '2px 7px', borderRadius: 20, fontSize: 11, background: '#E6F1FB', color: '#0C447C' }}>
                  {tag}
                </span>
              ))}
              <span style={{ padding: '2px 7px', borderRadius: 20, fontSize: 11, background: '#E6F1FB', color: '#0C447C' }}>+ add</span>
            </div>
          </div>
        </div>

        <div
          style={{
            padding: 14,
            background: 'var(--bg-elevated)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <p style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
            {channel === 'linkedin' ? 'LinkedIn preview' : 'Email preview'}
          </p>

          {channel === 'linkedin' ? (
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px 6px' }}>
                <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#E6F1FB', color: '#0C447C', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 500 }}>
                  JD
                </div>
                <div>
                  <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>James Doe</p>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: 0 }}>AI-powered SDR at Lilian · 2nd</p>
                  <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: 0 }}>Just now · Public</p>
                </div>
              </div>

              <p style={{ padding: '0 12px 10px', fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.6, whiteSpace: 'pre-wrap', margin: 0 }}>
                {currentText.split('\n').slice(0, 3).join('\n')}
                {'\n'}
                <span style={{ color: '#185FA5' }}>{displayHashtags.slice(0, 3).join(' ')}</span>
              </p>

              {showImage ? (
                <img src={imageSrc} alt="LinkedIn visual" style={{ width: '100%', height: 130, objectFit: 'cover', display: 'block', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }} />
              ) : (
                <div style={{ width: '100%', height: 130, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
                  Visual not yet generated
                </div>
              )}

              <div style={{ display: 'flex', borderTop: '1px solid var(--border)' }}>
                {['Like', 'Comment', 'Repost', 'Send'].map(action => (
                  <button
                    key={action}
                    style={{
                      flex: 1,
                      padding: '7px 4px',
                      fontSize: 10,
                      color: 'var(--text-secondary)',
                      border: 'none',
                      borderRight: action === 'Send' ? 'none' : '1px solid var(--border)',
                      background: 'transparent',
                      cursor: 'pointer',
                    }}
                  >
                    {action}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
              <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 3 }}>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', width: 28 }}>From</span>
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>james@lilian.ai</span>
                </div>
                <div style={{ display: 'flex', gap: 8, marginBottom: 3 }}>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', width: 28 }}>To</span>
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>tom.chen@acmeinc.com</span>
                </div>
                <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', marginTop: 6, marginBottom: 0 }}>{emailSubject}</p>
              </div>

              {showImage ? (
                <img src={imageSrc} alt="Email visual" style={{ width: '100%', height: 90, objectFit: 'cover', display: 'block', borderBottom: '1px solid var(--border)' }} />
              ) : (
                <div style={{ width: '100%', height: 90, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                  Visual not yet generated
                </div>
              )}

              <p style={{ padding: '10px 12px', fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-wrap', margin: 0 }}>
                {emailBody}
              </p>

              <div style={{ padding: '0 12px 12px' }}>
                <span style={{ display: 'inline-block', padding: '6px 16px', borderRadius: 4, background: '#0C447C', color: '#E6F1FB', fontSize: 11, fontWeight: 500 }}>
                  {'See Lilian in action ->'}
                </span>
              </div>
            </div>
          )}

          <div style={{ marginTop: 'auto', paddingTop: 10, borderTop: '1px solid var(--border)', display: 'flex', gap: 6 }}>
            <button style={{ ...primaryButtonStyle, flex: 1, justifyContent: 'center' }}>{'Schedule ->'}</button>
            <button style={editorButtonStyle}>{'More variants ->'}</button>
          </div>
        </div>
      </div>

      <div style={{ padding: '10px 14px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-elevated)' }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: statusColor }} />
        <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{footerText}</span>
        <div style={{ flex: 1 }} />
        <button style={editorButtonStyle}>{'Add to queue ->'}</button>
      </div>
    </div>
  )
}

const editorButtonStyle: React.CSSProperties = {
  padding: '4px 10px',
  borderRadius: 6,
  border: '1px solid var(--border-bright)',
  background: 'transparent',
  fontSize: 11,
  color: 'var(--text-secondary)',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
}

const primaryButtonStyle: React.CSSProperties = {
  ...editorButtonStyle,
  background: '#E6F1FB',
  color: '#0C447C',
  borderColor: '#B5D4F4',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
}

const promptInputStyle: React.CSSProperties = {
  flex: 1,
  border: '1px solid var(--border)',
  borderRadius: 8,
  padding: '6px 10px',
  fontSize: 11,
  color: 'var(--text-primary)',
  background: 'var(--bg-card)',
  fontFamily: 'var(--font-sans)',
}

const sendButtonStyle: React.CSSProperties = {
  width: 28,
  height: 28,
  borderRadius: 8,
  border: '1px solid var(--border-bright)',
  background: 'transparent',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'var(--text-secondary)',
}
