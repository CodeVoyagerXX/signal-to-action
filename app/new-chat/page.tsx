'use client'

import { useState } from 'react'
import { PanelRightOpen } from 'lucide-react'
import Sidebar from '@/components/Sidebar'
import ChatWorkspace from '@/components/ChatWorkspace'
import ContextPanel, { type SidebarTab } from '@/components/ContextPanel'
import type { HistoryItem } from '@/components/HistoryPanel'
import { HISTORY_RESEARCH_SOURCES } from '@/lib/historyResearch'

const HISTORY_ITEMS: HistoryItem[] = [
  {
    id: '1',
    title: 'AI SDR positioning gap',
    subtitle: 'Market intelligence · 34 sources',
    stage: 'research',
    timestamp: 'Today, 09:42',
  },
  {
    id: '2',
    title: 'VP Sales outreach — 2 variants',
    subtitle: 'Competitor gap + empathy angles',
    stage: 'ab',
    timestamp: 'Today, 09:44',
  },
  {
    id: '3',
    title: 'LinkedIn Series B campaign',
    subtitle: '3 posts · 2 hook angles',
    stage: 'generate',
    timestamp: 'Yesterday, 14:30',
  },
  {
    id: '4',
    title: 'Reply rate analysis — Week 1',
    subtitle: 'ROI angle 3× competitor angle',
    stage: 'feedback',
    timestamp: 'Yesterday, 11:00',
  },
  {
    id: '5',
    title: 'Competitor messaging scan',
    subtitle: 'Apollo, Outreach, Clay',
    stage: 'research',
    timestamp: '2 days ago',
  },
  {
    id: '6',
    title: 'Cold email sequences — v2',
    subtitle: 'Refined from feedback loop',
    stage: 'generate',
    timestamp: '3 days ago',
  },
]

export default function NewChatPage() {
  const [activeTab, setActiveTab] = useState<SidebarTab>('content')
  const [workspaceSessionId, setWorkspaceSessionId] = useState(0)
  const [selectedHistorySourceId, setSelectedHistorySourceId] = useState(HISTORY_RESEARCH_SOURCES[0].id)
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(false)
  const [showNewChatLanding, setShowNewChatLanding] = useState(true)

  const handleNavigate = (tab: SidebarTab) => {
    setActiveTab(tab)
    setWorkspaceSessionId(prev => prev + 1)
    setShowNewChatLanding(false)
    if (tab === 'history') {
      setSelectedHistorySourceId(HISTORY_RESEARCH_SOURCES[0].id)
    }
  }

  const handleNewChat = () => {
    setActiveTab('content')
    setWorkspaceSessionId(prev => prev + 1)
    setShowNewChatLanding(true)
  }

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        overflow: 'hidden',
        background: 'var(--bg-primary)',
        position: 'relative',
      }}
    >
      <Sidebar
        activeTab={activeTab}
        onNavigate={handleNavigate}
        onNewChat={handleNewChat}
        historyItems={HISTORY_ITEMS}
      />
      <ChatWorkspace
        activeTab={activeTab}
        workspaceSessionId={workspaceSessionId}
        showNewChatLanding={showNewChatLanding}
        selectedHistorySourceId={selectedHistorySourceId}
        onHistorySourceSelect={setSelectedHistorySourceId}
      />
      {isRightPanelOpen ? (
        <ContextPanel
          activeTab={activeTab}
          selectedHistorySourceId={selectedHistorySourceId}
          onHistorySourceSelect={setSelectedHistorySourceId}
          onClose={() => setIsRightPanelOpen(false)}
        />
      ) : (
        <button
          type="button"
          aria-label="Open right sidebar"
          onClick={() => setIsRightPanelOpen(true)}
          style={{
            position: 'absolute',
            top: 18,
            right: 14,
            width: 34,
            height: 34,
            borderRadius: 10,
            border: '1px solid var(--border)',
            background: 'var(--bg-card)',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            zIndex: 20,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.06)',
          }}
        >
          <PanelRightOpen size={16} />
        </button>
      )}
    </div>
  )
}
