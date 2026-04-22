'use client'

import { useState } from 'react'
import { Check, User, MessageSquare, ArrowRight } from 'lucide-react'

interface LinkedInVariant {
  label: string
  angle: string
  linkedin_dm: string
}

interface LinkedInSequenceCardProps {
  variantA: LinkedInVariant
  variantB: LinkedInVariant
  onDeploy?: (variant: 'A' | 'B') => void
  isStreaming?: boolean
}

export default function LinkedInSequenceCard({
  variantA,
  variantB,
  onDeploy,
  isStreaming = false
}: LinkedInSequenceCardProps) {
  const [selected, setSelected] = useState<'A' | 'B' | null>(null)

  const handleSelect = (v: 'A' | 'B') => {
    setSelected(v)
  }

  const renderVariant = (variant: LinkedInVariant, key: 'A' | 'B') => {
    const isSelected = selected === key
    const color = key === 'A' ? '#0a66c2' : '#0077b5' // LinkedIn blue shades

    return (
      <div
        key={key}
        onClick={() => handleSelect(key)}
        style={{
          padding: '16px',
          borderRight: key === 'A' ? '1px solid var(--border)' : 'none',
          cursor: 'pointer',
          background: isSelected ? 'rgba(10, 102, 194, 0.04)' : 'transparent',
          transition: 'all 0.2s ease',
          position: 'relative',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <div
            style={{
              width: 22,
              height: 22,
              borderRadius: 4,
              background: isSelected ? color : 'var(--bg-elevated)',
              border: `1px solid ${isSelected ? color : 'var(--border-bright)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 10,
              fontFamily: 'var(--font-mono)',
              color: isSelected ? '#ffffff' : 'var(--text-muted)',
              fontWeight: 700,
            }}
          >
            {key}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              {variant.angle}
            </p>
          </div>
          {isSelected && <Check size={14} color={color} />}
        </div>

        {/* Message Preview */}
        <div 
          style={{ 
            background: 'var(--bg-elevated)', 
            borderRadius: 8, 
            padding: '12px',
            border: `1px solid ${isSelected ? 'rgba(10, 102, 194, 0.2)' : 'var(--border)'}`,
            position: 'relative'
          }}
        >
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={14} color="var(--text-muted)" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ height: 6, width: '40%', background: 'var(--border)', borderRadius: 3, marginBottom: 4 }} />
              <div style={{ height: 4, width: '25%', background: 'var(--border)', borderRadius: 2 }} />
            </div>
          </div>
          
          <p style={{ 
            fontSize: 12, 
            color: 'var(--text-primary)', 
            lineHeight: 1.5,
            whiteSpace: 'pre-wrap',
            fontFamily: 'var(--font-sans)'
          }}>
            {variant.linkedin_dm}
          </p>
          
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <MessageSquare size={12} color={color} />
            <span style={{ fontSize: 10, color: color, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
              LinkedIn DM Sequence
            </span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        borderRadius: 10,
        border: '1px solid var(--border-bright)',
        overflow: 'hidden',
        marginTop: 8,
        background: 'var(--bg-card)',
      }}
    >
      {/* Top Header */}
      <div
        style={{
          padding: '10px 14px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'var(--bg-elevated)',
        }}
      >
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#0a66c2' }} />
        <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: '#0a66c2', letterSpacing: '0.06em', fontWeight: 600 }}>
          LINKEDIN OUTREACH VARIANTS
        </span>
      </div>

      {/* Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
        {renderVariant(variantA, 'A')}
        {renderVariant(variantB, 'B')}
      </div>

      {/* Footer */}
      <div
        style={{
          padding: '10px 14px',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'var(--bg-elevated)',
        }}
      >
        {selected ? (
          <button
            onClick={() => onDeploy?.(selected)}
            style={{
              padding: '6px 14px',
              borderRadius: 6,
              border: 'none',
              background: '#0a66c2',
              color: '#ffffff',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            Deploy Variant {selected}
            <ArrowRight size={12} />
          </button>
        ) : (
          <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            Select a variant to initiate outreach
          </span>
        )}
        <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          2 Variants Generated
        </span>
      </div>
    </div>
  )
}
