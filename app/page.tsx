'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { Label } from '@/components/ui/label'
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  FiActivity, FiAlertTriangle, FiCheck, FiChevronDown, FiChevronRight,
  FiClock, FiEdit2, FiGitBranch, FiGitCommit, FiGitPullRequest,
  FiHash, FiLoader, FiLock, FiRefreshCw, FiSend, FiShield,
  FiTrendingDown, FiTrendingUp, FiUnlock, FiUser, FiX, FiZap,
  FiMinus, FiFileText, FiDatabase, FiEye, FiArrowRight, FiAlertCircle,
  FiCheckCircle, FiXCircle, FiInfo
} from 'react-icons/fi'
import { BsSlack } from 'react-icons/bs'
import { VscGithub } from 'react-icons/vsc'
import { RiRobot2Line, RiShieldCheckLine, RiMailSendLine } from 'react-icons/ri'
import { TbBrandGithub, TbNetwork, TbReport } from 'react-icons/tb'

// --- AGENT IDS ---
const OPS_MANAGER_ID = '699affec09a8b146990501da'
const GUARDRAIL_ID = '699affecc0cbb51ca94a8c2d'
const COMM_DRAFT_ID = '699affed0c34abc4694aaafd'

// --- TYPESCRIPT INTERFACES ---
interface DashboardState {
  overall_health: number
  active_risks: number
  total_events_processed: number
  velocity_trend: string
  sprint_status: string
  last_updated: string
}

interface RiskItem {
  item_id: string
  title: string
  blockage_score: number
  estimated_delay_days: number
  risk_level: string
  contributing_factors: string[]
  recommended_actions: string[]
  assigned_to: string
}

interface IngestedEvent {
  event_id: string
  source: string
  event_type: string
  title: string
  author: string
  timestamp: string
  status: string
}

interface DependencyEdge {
  from_item: string
  to_item: string
  dependency_type: string
  strength: string
}

interface OpsData {
  dashboard_state?: DashboardState
  risk_items?: RiskItem[]
  ingested_events?: IngestedEvent[]
  dependency_graph?: DependencyEdge[]
  executive_summary?: string
}

interface ScanResult {
  field_path: string
  pii_type: string
  confidence_score: number
  action_taken: string
  original_snippet: string
  redacted_value: string
}

interface GuardrailData {
  scan_results?: ScanResult[]
  total_fields_scanned?: number
  total_blocked?: number
  total_passed?: number
  scan_timestamp?: string
  overall_risk_level?: string
  audit_summary?: string
}

interface Digest {
  channel: string
  audience: string
  subject: string
  body: string
  tone: string
  key_highlights: string[]
  action_items: string[]
}

interface DigestData {
  digests?: Digest[]
  generated_at?: string
  data_sources_used?: string[]
  draft_status?: string
  summary?: string
}

// --- SAMPLE DATA ---
const SAMPLE_OPS: OpsData = {
  dashboard_state: {
    overall_health: 78,
    active_risks: 4,
    total_events_processed: 342,
    velocity_trend: 'improving',
    sprint_status: 'Sprint 24 - Day 7 of 14',
    last_updated: '2026-02-22T14:30:00Z'
  },
  risk_items: [
    {
      item_id: 'RISK-001',
      title: 'Auth service migration blocked by legacy DB schema',
      blockage_score: 85,
      estimated_delay_days: 5,
      risk_level: 'critical',
      contributing_factors: ['Legacy schema incompatibility', 'Missing migration scripts', 'Single engineer bottleneck'],
      recommended_actions: ['Assign additional engineer to schema migration', 'Create rollback plan', 'Schedule pairing session with DBA'],
      assigned_to: 'Sarah Chen'
    },
    {
      item_id: 'RISK-002',
      title: 'Payment gateway API rate limiting in staging',
      blockage_score: 62,
      estimated_delay_days: 3,
      risk_level: 'high',
      contributing_factors: ['Rate limit threshold exceeded', 'No retry mechanism', 'Missing circuit breaker'],
      recommended_actions: ['Implement exponential backoff', 'Add circuit breaker pattern', 'Request rate limit increase from provider'],
      assigned_to: 'Marcus Rivera'
    },
    {
      item_id: 'RISK-003',
      title: 'Frontend bundle size regression after charting library update',
      blockage_score: 38,
      estimated_delay_days: 1,
      risk_level: 'moderate',
      contributing_factors: ['Tree-shaking not configured for new lib', 'Unoptimized imports'],
      recommended_actions: ['Configure tree-shaking', 'Use dynamic imports for chart components'],
      assigned_to: 'Aisha Patel'
    },
    {
      item_id: 'RISK-004',
      title: 'CI/CD pipeline flaky test in e2e suite',
      blockage_score: 22,
      estimated_delay_days: 0,
      risk_level: 'low',
      contributing_factors: ['Timing-dependent test assertion', 'Shared test database state'],
      recommended_actions: ['Add explicit waits', 'Isolate test database per suite'],
      assigned_to: 'Tom Nakamura'
    }
  ],
  ingested_events: [
    { event_id: 'EVT-001', source: 'github', event_type: 'pull_request', title: 'feat: Add OAuth2 PKCE flow to auth service', author: 'sarah-chen', timestamp: '2026-02-22T14:15:00Z', status: 'open' },
    { event_id: 'EVT-002', source: 'slack', event_type: 'thread', title: 'Discussion: Payment gateway migration timeline', author: 'marcus.r', timestamp: '2026-02-22T13:45:00Z', status: 'active' },
    { event_id: 'EVT-003', source: 'github', event_type: 'commit', title: 'fix: Resolve bundle size regression with lazy loading', author: 'aisha-p', timestamp: '2026-02-22T13:30:00Z', status: 'merged' },
    { event_id: 'EVT-004', source: 'github', event_type: 'issue', title: 'Flaky e2e test in checkout flow', author: 'tom-n', timestamp: '2026-02-22T12:00:00Z', status: 'open' },
    { event_id: 'EVT-005', source: 'slack', event_type: 'alert', title: 'Staging deployment failure - auth service', author: 'ci-bot', timestamp: '2026-02-22T11:30:00Z', status: 'resolved' }
  ],
  dependency_graph: [
    { from_item: 'Auth Service Migration', to_item: 'Payment Gateway', dependency_type: 'blocks', strength: 'strong' },
    { from_item: 'Payment Gateway', to_item: 'Checkout Flow', dependency_type: 'requires', strength: 'strong' },
    { from_item: 'Frontend Bundle', to_item: 'Checkout Flow', dependency_type: 'impacts', strength: 'moderate' },
    { from_item: 'CI/CD Pipeline', to_item: 'All Services', dependency_type: 'gates', strength: 'weak' }
  ],
  executive_summary: '## Sprint 24 Mid-Point Assessment\n\nThe engineering organization is operating at **78% health** with 4 active risks identified. The most critical concern is the **auth service migration** which has an 85% blockage score and could delay the sprint by 5 days.\n\n### Key Findings\n- **Velocity trend is improving** despite the auth service bottleneck\n- Payment gateway rate limiting is a high-priority concern requiring immediate attention\n- Frontend bundle regression has been identified and a fix is in progress\n- CI/CD flakiness is low priority but should be addressed for team productivity\n\n### Recommended Focus Areas\n1. Immediately assign backup engineer to auth service migration\n2. Implement circuit breaker for payment gateway before end of week\n3. Monitor bundle size metrics after the lazy loading fix lands'
}

const SAMPLE_GUARDRAIL: GuardrailData = {
  scan_results: [
    { field_path: 'events[2].commit.author.email', pii_type: 'personal_email', confidence_score: 0.92, action_taken: 'blocked', original_snippet: 'aisha.patel@personal.com', redacted_value: '[REDACTED_EMAIL]' },
    { field_path: 'slack.thread[1].message', pii_type: 'salary_info', confidence_score: 0.87, action_taken: 'blocked', original_snippet: '...discussed comp adjustment of $145k...', redacted_value: '[REDACTED_SALARY]' },
    { field_path: 'risk_items[0].notes', pii_type: 'phone_number', confidence_score: 0.78, action_taken: 'flagged', original_snippet: 'Contact Sarah at 555-0142', redacted_value: 'Contact Sarah at [REDACTED_PHONE]' },
    { field_path: 'events[4].metadata.ip', pii_type: 'ip_address', confidence_score: 0.65, action_taken: 'passed', original_snippet: '10.0.1.42', redacted_value: '10.0.1.42' }
  ],
  total_fields_scanned: 847,
  total_blocked: 2,
  total_passed: 844,
  scan_timestamp: '2026-02-22T14:32:00Z',
  overall_risk_level: 'moderate',
  audit_summary: 'Scan completed with 2 fields blocked and 1 flagged for review. Two instances of PII detected above the 0.7 confidence threshold: a personal email address and salary information in a Slack thread. One phone number was flagged at 0.78 confidence. Recommend reviewing flagged items and ensuring Slack integration filters sensitive HR discussions.'
}

const SAMPLE_DIGEST: DigestData = {
  digests: [
    {
      channel: 'email',
      audience: 'CEO',
      subject: 'Engineering Sprint 24 Mid-Point: Auth Migration Risk Requires Attention',
      body: 'Sprint 24 is at the midpoint with a 78% health score. The primary concern is the authentication service migration, which carries a significant risk of 5-day delay. This could impact our Q1 launch timeline for the payment platform.\n\nVelocity trends remain positive overall, and the team has proactively identified and begun addressing secondary concerns including payment gateway stability and frontend performance.\n\nRecommendation: Approve additional engineering allocation to the auth migration to de-risk the sprint timeline.',
      tone: 'executive',
      key_highlights: ['78% sprint health score', 'Auth migration at risk - 5 day potential delay', 'Velocity trend improving despite blockers', 'Payment gateway needs circuit breaker implementation'],
      action_items: ['Approve additional engineer allocation for auth migration', 'Review Q1 launch timeline contingency']
    },
    {
      channel: 'slack',
      audience: 'PM',
      subject: 'Sprint 24 Risk Report - 4 Active Items',
      body: 'Four active risks identified this sprint cycle:\n\n1. **Auth Service Migration** (Critical - 85/100 blockage): Blocked by legacy DB schema. Sarah Chen is working on it but needs support. Estimated 5-day delay if unresolved.\n\n2. **Payment Gateway Rate Limiting** (High - 62/100): Staging environment hitting rate limits. Marcus Rivera implementing exponential backoff.\n\n3. **Frontend Bundle Regression** (Moderate - 38/100): Chart library update caused size regression. Fix in progress via lazy loading.\n\n4. **CI/CD Flaky Tests** (Low - 22/100): E2e checkout test intermittent. Not blocking but impacting team velocity.\n\nDependency chain: Auth Migration -> Payment Gateway -> Checkout Flow. The auth migration is the critical path.',
      tone: 'analytical',
      key_highlights: ['4 active risks, 1 critical', 'Auth migration is critical path blocker', 'Payment gateway fix in progress', 'Bundle size fix nearly complete'],
      action_items: ['Prioritize auth migration pairing session', 'Update sprint board with revised estimates', 'Schedule dependency review meeting', 'Create contingency plan for checkout flow delay']
    },
    {
      channel: 'slack',
      audience: 'Engineering',
      subject: 'Eng Ops Daily: Blockers & Dependency Status',
      body: 'Good afternoon team, here is your daily engineering operations digest:\n\n**Critical Blocker:**\n- Auth service migration is blocked on legacy DB schema migration scripts. Sarah is working with DBA to resolve. If you have experience with the legacy schema, please reach out.\n\n**In Progress:**\n- Payment gateway: Marcus is adding exponential backoff and circuit breaker. Expected EOD today.\n- Frontend bundle: Aisha has a PR up for lazy loading the chart components. Reviews welcome.\n\n**Resolved:**\n- Staging deployment failure from this morning has been fixed.\n\n**CI/CD Note:**\n- The flaky e2e test in checkout flow is a known issue. Tom is isolating the test DB state. Do not re-run; it will pass on next attempt.\n\n**Dependency Graph:** Auth Migration blocks Payment Gateway blocks Checkout Flow. Frontend bundle impacts Checkout Flow independently.',
      tone: 'technical',
      key_highlights: ['Auth migration is the top blocker', 'Payment gateway fix expected EOD', 'Bundle size PR ready for review', 'Staging deployment issue resolved'],
      action_items: ['Review Aisha PR for bundle size fix', 'Reach out to Sarah if you know legacy DB schema', 'Do not re-run flaky e2e test', 'Update your standup with any dependency impacts']
    }
  ],
  generated_at: '2026-02-22T14:35:00Z',
  data_sources_used: ['GitHub Events', 'Slack Threads', 'Risk Analysis Engine', 'Velocity Tracker'],
  draft_status: 'pending_approval',
  summary: 'Generated 3 channel-appropriate digests targeting CEO (executive summary), PM (risk analysis), and Engineering (technical blockers). All drafts are pending human approval before distribution.'
}

// --- AGENTS INFO ---
const AGENTS = [
  { id: OPS_MANAGER_ID, name: 'Ops Intelligence Manager', purpose: 'Orchestrates data ingestion and risk analysis', icon: RiRobot2Line },
  { id: GUARDRAIL_ID, name: 'Guardrail Enforcer', purpose: 'PII scanning and data compliance', icon: RiShieldCheckLine },
  { id: COMM_DRAFT_ID, name: 'Communication Drafting', purpose: 'Channel-appropriate digest generation', icon: RiMailSendLine }
]

// --- MARKDOWN RENDERER ---
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-white">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-white">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-white">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm text-gray-300">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm text-gray-300">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-gray-300">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold text-white">{part}</strong> : part
  )
}

// --- RISK LEVEL UTILS ---
function getRiskColor(level: string) {
  const l = (level ?? '').toLowerCase()
  if (l === 'critical') return 'bg-red-500/20 text-red-400 border-red-500/30'
  if (l === 'high') return 'bg-orange-500/20 text-orange-400 border-orange-500/30'
  if (l === 'moderate') return 'bg-amber-500/20 text-amber-400 border-amber-500/30'
  if (l === 'low') return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
  return 'bg-gray-500/20 text-gray-400 border-gray-500/30'
}

function getRiskDotColor(level: string) {
  const l = (level ?? '').toLowerCase()
  if (l === 'critical') return 'bg-red-500'
  if (l === 'high') return 'bg-orange-500'
  if (l === 'moderate') return 'bg-amber-500'
  if (l === 'low') return 'bg-emerald-500'
  return 'bg-gray-500'
}

function getProgressColor(score: number) {
  if (score >= 75) return '[&>div]:bg-red-500'
  if (score >= 50) return '[&>div]:bg-orange-500'
  if (score >= 25) return '[&>div]:bg-amber-500'
  return '[&>div]:bg-emerald-500'
}

function getActionBadgeColor(action: string) {
  const a = (action ?? '').toLowerCase()
  if (a === 'blocked') return 'bg-red-500/20 text-red-400 border-red-500/30'
  if (a === 'flagged') return 'bg-amber-500/20 text-amber-400 border-amber-500/30'
  if (a === 'passed') return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
  return 'bg-gray-500/20 text-gray-400 border-gray-500/30'
}

function getOverallRiskBadge(level: string) {
  const l = (level ?? '').toLowerCase()
  if (l === 'critical') return 'bg-red-500 text-white'
  if (l === 'high') return 'bg-orange-500 text-white'
  if (l === 'moderate') return 'bg-amber-500 text-black'
  if (l === 'low') return 'bg-emerald-500 text-white'
  if (l === 'clean') return 'bg-emerald-500 text-white'
  return 'bg-gray-500 text-white'
}

function getVelocityIcon(trend: string) {
  const t = (trend ?? '').toLowerCase()
  if (t === 'improving') return <FiTrendingUp className="h-5 w-5 text-emerald-400" />
  if (t === 'declining') return <FiTrendingDown className="h-5 w-5 text-red-400" />
  return <FiMinus className="h-5 w-5 text-amber-400" />
}

function getVelocityColor(trend: string) {
  const t = (trend ?? '').toLowerCase()
  if (t === 'improving') return 'text-emerald-400'
  if (t === 'declining') return 'text-red-400'
  return 'text-amber-400'
}

function getDependencyStrengthColor(strength: string) {
  const s = (strength ?? '').toLowerCase()
  if (s === 'strong') return 'bg-red-500/60'
  if (s === 'moderate') return 'bg-amber-500/60'
  if (s === 'weak') return 'bg-blue-500/40'
  return 'bg-gray-500/40'
}

function getHealthColor(health: number) {
  if (health >= 80) return 'text-emerald-400'
  if (health >= 60) return 'text-amber-400'
  if (health >= 40) return 'text-orange-400'
  return 'text-red-400'
}

function getHealthBg(health: number) {
  if (health >= 80) return 'stroke-emerald-500'
  if (health >= 60) return 'stroke-amber-500'
  if (health >= 40) return 'stroke-orange-500'
  return 'stroke-red-500'
}

function formatTimestamp(ts: string) {
  if (!ts) return '--'
  try {
    const d = new Date(ts)
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return ts
  }
}

// --- HEALTH GAUGE COMPONENT ---
function HealthGauge({ value }: { value: number }) {
  const radius = 40
  const circumference = 2 * Math.PI * radius
  const progress = ((value ?? 0) / 100) * circumference
  const colorClass = getHealthBg(value ?? 0)

  return (
    <div className="relative flex items-center justify-center w-28 h-28">
      <svg className="transform -rotate-90 w-28 h-28" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeWidth="8" className="text-slate-700" />
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference - progress} className={cn('transition-all duration-1000', colorClass)} />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={cn('text-2xl font-bold', getHealthColor(value ?? 0))}>{value ?? 0}</span>
        <span className="text-[10px] text-gray-500 uppercase tracking-wider">Health</span>
      </div>
    </div>
  )
}

// --- KPI CARD COMPONENT ---
function KpiCard({ icon, label, value, sub, color }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub?: string; color?: string }) {
  return (
    <Card className="bg-slate-800/80 border-slate-700/50 hover:border-slate-600/50 transition-colors">
      <CardContent className="p-4 flex items-center gap-3">
        <div className={cn('p-2.5 rounded-lg', color ?? 'bg-blue-500/20')}>
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-0.5">{label}</p>
          <div className="text-xl font-bold text-white">{value}</div>
          {sub && <p className="text-xs text-gray-500 mt-0.5 truncate">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

// --- RISK ITEM CARD ---
function RiskItemCard({ item }: { item: RiskItem }) {
  const [open, setOpen] = useState(false)
  const factors = Array.isArray(item?.contributing_factors) ? item.contributing_factors : []
  const actions = Array.isArray(item?.recommended_actions) ? item.recommended_actions : []

  return (
    <Card className="bg-slate-800/60 border-slate-700/40 hover:border-slate-600/50 transition-colors">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <div className={cn('w-2 h-2 rounded-full mt-2 flex-shrink-0', getRiskDotColor(item?.risk_level ?? ''))} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white leading-tight">{item?.title ?? 'Untitled Risk'}</p>
              <p className="text-xs text-gray-500 mt-1">{item?.item_id ?? ''}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Badge className={cn('text-xs border', getRiskColor(item?.risk_level ?? ''))}>{item?.risk_level ?? 'unknown'}</Badge>
            <Badge variant="outline" className="text-xs border-slate-600 text-gray-400">
              {item?.estimated_delay_days ?? 0}d delay
            </Badge>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Blockage Score</span>
            <span className="text-xs font-mono text-gray-400">{item?.blockage_score ?? 0}/100</span>
          </div>
          <Progress value={item?.blockage_score ?? 0} className={cn('h-2 bg-slate-700', getProgressColor(item?.blockage_score ?? 0))} />
        </div>

        {factors.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {factors.map((f, i) => (
              <span key={i} className="px-2 py-0.5 text-[11px] bg-slate-700/80 text-gray-400 rounded-full">{f}</span>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <FiUser className="h-3 w-3" />
            <span>{item?.assigned_to ?? 'Unassigned'}</span>
          </div>
          {actions.length > 0 && (
            <Collapsible open={open} onOpenChange={setOpen}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="h-6 px-2 text-xs text-blue-400 hover:text-blue-300 hover:bg-blue-500/10">
                  {open ? <FiChevronDown className="h-3 w-3 mr-1" /> : <FiChevronRight className="h-3 w-3 mr-1" />}
                  Actions ({actions.length})
                </Button>
              </CollapsibleTrigger>
            </Collapsible>
          )}
        </div>

        {actions.length > 0 && (
          <Collapsible open={open} onOpenChange={setOpen}>
            <CollapsibleContent>
              <div className="space-y-1.5 pt-1 border-t border-slate-700/50">
                {actions.map((a, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <FiArrowRight className="h-3 w-3 text-blue-400 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-400">{a}</span>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}
      </CardContent>
    </Card>
  )
}

// --- EVENT ITEM ---
function EventItem({ event }: { event: IngestedEvent }) {
  const isGithub = (event?.source ?? '').toLowerCase() === 'github'
  const statusColor = (() => {
    const s = (event?.status ?? '').toLowerCase()
    if (s === 'merged' || s === 'resolved') return 'text-emerald-400'
    if (s === 'open' || s === 'active') return 'text-blue-400'
    if (s === 'closed') return 'text-gray-500'
    return 'text-gray-400'
  })()

  return (
    <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-800/40 hover:bg-slate-800/60 transition-colors">
      <div className={cn('p-1.5 rounded', isGithub ? 'bg-gray-700/50' : 'bg-purple-500/20')}>
        {isGithub ? <VscGithub className="h-4 w-4 text-gray-300" /> : <BsSlack className="h-4 w-4 text-purple-400" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-white truncate">{event?.title ?? 'Untitled Event'}</p>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <Badge variant="outline" className="text-[10px] h-4 px-1.5 border-slate-600 text-gray-500">{event?.event_type ?? 'unknown'}</Badge>
          <span className="text-[11px] text-gray-500">{event?.author ?? ''}</span>
          <span className="text-[11px] text-gray-600">{formatTimestamp(event?.timestamp ?? '')}</span>
        </div>
      </div>
      <span className={cn('text-xs font-medium capitalize', statusColor)}>{event?.status ?? ''}</span>
    </div>
  )
}

// --- DEPENDENCY MAP ---
function DependencyMap({ edges }: { edges: DependencyEdge[] }) {
  const safeEdges = Array.isArray(edges) ? edges : []
  if (safeEdges.length === 0) {
    return <p className="text-xs text-gray-500 text-center py-4">No dependencies to display</p>
  }

  return (
    <div className="space-y-2">
      {safeEdges.map((edge, i) => (
        <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-slate-800/40">
          <span className="text-xs font-medium text-gray-300 truncate flex-1">{edge?.from_item ?? '?'}</span>
          <div className="flex items-center gap-1 flex-shrink-0">
            <div className={cn('w-8 h-1 rounded-full', getDependencyStrengthColor(edge?.strength ?? ''))} />
            <span className="text-[10px] text-gray-500 w-14 text-center">{edge?.dependency_type ?? ''}</span>
            <div className={cn('w-8 h-1 rounded-full', getDependencyStrengthColor(edge?.strength ?? ''))} />
          </div>
          <span className="text-xs font-medium text-gray-300 truncate flex-1 text-right">{edge?.to_item ?? '?'}</span>
        </div>
      ))}
      <div className="flex items-center gap-4 justify-center pt-2">
        <div className="flex items-center gap-1.5"><div className="w-4 h-1.5 rounded-full bg-red-500/60" /><span className="text-[10px] text-gray-500">Strong</span></div>
        <div className="flex items-center gap-1.5"><div className="w-4 h-1.5 rounded-full bg-amber-500/60" /><span className="text-[10px] text-gray-500">Moderate</span></div>
        <div className="flex items-center gap-1.5"><div className="w-4 h-1.5 rounded-full bg-blue-500/40" /><span className="text-[10px] text-gray-500">Weak</span></div>
      </div>
    </div>
  )
}

// --- SKELETON LOADERS ---
function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 bg-slate-800/60 rounded-lg" />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 bg-slate-800/60 rounded-lg" />
        ))}
      </div>
    </div>
  )
}

function SidebarSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-16 bg-slate-800/60 rounded-lg" />
      ))}
    </div>
  )
}

// --- ERROR BOUNDARY ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
          <div className="text-center p-8 max-w-md">
            <FiAlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-gray-400 mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-500 transition-colors">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- MAIN PAGE ---
export default function Page() {
  // --- State ---
  const [opsData, setOpsData] = useState<OpsData | null>(null)
  const [guardrailData, setGuardrailData] = useState<GuardrailData | null>(null)
  const [digestData, setDigestData] = useState<DigestData | null>(null)

  const [opsLoading, setOpsLoading] = useState(false)
  const [guardrailLoading, setGuardrailLoading] = useState(false)
  const [digestLoading, setDigestLoading] = useState(false)

  const [opsError, setOpsError] = useState<string | null>(null)
  const [guardrailError, setGuardrailError] = useState<string | null>(null)
  const [digestError, setDigestError] = useState<string | null>(null)

  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleMode, setSampleMode] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)

  const [editingDigests, setEditingDigests] = useState<Record<number, boolean>>({})
  const [editedBodies, setEditedBodies] = useState<Record<number, string>>({})
  const [approvedDigests, setApprovedDigests] = useState<Record<number, boolean>>({})
  const [activeDigestTab, setActiveDigestTab] = useState('0')
  const [opsStatusMsg, setOpsStatusMsg] = useState<string | null>(null)
  const [guardrailStatusMsg, setGuardrailStatusMsg] = useState<string | null>(null)
  const [digestStatusMsg, setDigestStatusMsg] = useState<string | null>(null)

  // --- Sample data toggle effect ---
  useEffect(() => {
    if (sampleMode) {
      setOpsData(SAMPLE_OPS)
      setGuardrailData(SAMPLE_GUARDRAIL)
      setDigestData(SAMPLE_DIGEST)
      setLastUpdated(new Date().toISOString())
      setOpsError(null)
      setGuardrailError(null)
      setDigestError(null)
    } else {
      setOpsData(null)
      setGuardrailData(null)
      setDigestData(null)
      setLastUpdated(null)
      setEditingDigests({})
      setEditedBodies({})
      setApprovedDigests({})
    }
  }, [sampleMode])

  // --- Agent Calls ---
  const refreshIntelligence = useCallback(async () => {
    if (sampleMode) return
    setOpsLoading(true)
    setOpsError(null)
    setActiveAgentId(OPS_MANAGER_ID)
    setOpsStatusMsg('Analyzing engineering operations...')
    try {
      const result = await callAIAgent(
        'Analyze current engineering operations: pull latest events from GitHub and Slack, assess risks, compute velocity trends, and generate comprehensive dashboard state',
        OPS_MANAGER_ID
      )
      if (result.success && result?.response?.result) {
        setOpsData(result.response.result as OpsData)
        setLastUpdated(new Date().toISOString())
        setOpsStatusMsg('Intelligence refreshed successfully')
      } else {
        setOpsError(result?.error ?? result?.response?.message ?? 'Failed to fetch ops data')
        setOpsStatusMsg(null)
      }
    } catch (err) {
      setOpsError('Network error calling Ops Intelligence Manager')
      setOpsStatusMsg(null)
    } finally {
      setOpsLoading(false)
      setActiveAgentId(null)
      setTimeout(() => setOpsStatusMsg(null), 4000)
    }
  }, [sampleMode])

  const runPiiScan = useCallback(async () => {
    if (sampleMode) return
    setGuardrailLoading(true)
    setGuardrailError(null)
    setActiveAgentId(GUARDRAIL_ID)
    setGuardrailStatusMsg('Scanning for PII and sensitive data...')
    const summaryContext = opsData?.executive_summary
      ? `Scan the following engineering data for PII and sensitive information: ${opsData.executive_summary.slice(0, 500)}`
      : 'Scan all current engineering operations data for PII and sensitive information including emails, salary data, phone numbers, and health records'
    try {
      const result = await callAIAgent(summaryContext, GUARDRAIL_ID)
      if (result.success && result?.response?.result) {
        setGuardrailData(result.response.result as GuardrailData)
        setGuardrailStatusMsg('PII scan complete')
      } else {
        setGuardrailError(result?.error ?? result?.response?.message ?? 'Failed to run PII scan')
        setGuardrailStatusMsg(null)
      }
    } catch (err) {
      setGuardrailError('Network error calling Guardrail Enforcer')
      setGuardrailStatusMsg(null)
    } finally {
      setGuardrailLoading(false)
      setActiveAgentId(null)
      setTimeout(() => setGuardrailStatusMsg(null), 4000)
    }
  }, [sampleMode, opsData])

  const generateDigest = useCallback(async () => {
    if (sampleMode) return
    setDigestLoading(true)
    setDigestError(null)
    setActiveAgentId(COMM_DRAFT_ID)
    setDigestStatusMsg('Generating channel-appropriate digests...')
    setEditingDigests({})
    setEditedBodies({})
    setApprovedDigests({})
    const summaryContext = opsData?.executive_summary
      ? `Generate channel-appropriate digest summaries based on current engineering operations state: ${opsData.executive_summary.slice(0, 800)}`
      : 'Generate channel-appropriate digest summaries for CEO, PM, and Engineering audiences based on current sprint data and risk analysis'
    try {
      const result = await callAIAgent(summaryContext, COMM_DRAFT_ID)
      if (result.success && result?.response?.result) {
        setDigestData(result.response.result as DigestData)
        setDigestStatusMsg('Digests generated - pending approval')
      } else {
        setDigestError(result?.error ?? result?.response?.message ?? 'Failed to generate digests')
        setDigestStatusMsg(null)
      }
    } catch (err) {
      setDigestError('Network error calling Communication Drafting Agent')
      setDigestStatusMsg(null)
    } finally {
      setDigestLoading(false)
      setActiveAgentId(null)
      setTimeout(() => setDigestStatusMsg(null), 4000)
    }
  }, [sampleMode, opsData])

  // Derive data
  const dashState = opsData?.dashboard_state
  const riskItems = Array.isArray(opsData?.risk_items) ? opsData.risk_items : []
  const events = Array.isArray(opsData?.ingested_events) ? opsData.ingested_events : []
  const depGraph = Array.isArray(opsData?.dependency_graph) ? opsData.dependency_graph : []
  const execSummary = opsData?.executive_summary ?? ''
  const scanResults = Array.isArray(guardrailData?.scan_results) ? guardrailData.scan_results : []
  const digests = Array.isArray(digestData?.digests) ? digestData.digests : []
  const dataSources = Array.isArray(digestData?.data_sources_used) ? digestData.data_sources_used : []

  const hasOpsData = opsData !== null
  const hasGuardrailData = guardrailData !== null
  const hasDigestData = digestData !== null && digests.length > 0

  return (
    <ErrorBoundary>
      <TooltipProvider>
        <div className="min-h-screen bg-slate-950 text-white font-sans">
          {/* ====== TOP NAV ====== */}
          <header className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-sm border-b border-slate-800">
            <div className="max-w-[1800px] mx-auto px-4 md:px-6 h-14 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <TbNetwork className="h-6 w-6 text-blue-500" />
                  <h1 className="text-lg font-bold tracking-tight">NexusFlow</h1>
                </div>
                <Separator orientation="vertical" className="h-5 bg-slate-700" />
                <span className="text-xs text-gray-500 hidden sm:inline">Engineering Operations Hub</span>
              </div>

              <div className="flex items-center gap-4">
                {/* Status indicators */}
                <div className="hidden md:flex items-center gap-3">
                  {activeAgentId && (
                    <div className="flex items-center gap-1.5 text-xs text-blue-400">
                      <FiLoader className="h-3 w-3 animate-spin" />
                      <span>Agent Active</span>
                    </div>
                  )}
                  {lastUpdated && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <FiClock className="h-3 w-3" />
                      <span>{formatTimestamp(lastUpdated)}</span>
                    </div>
                  )}
                </div>

                <Separator orientation="vertical" className="h-5 bg-slate-700 hidden md:block" />

                {/* Auto-refresh toggle */}
                <div className="flex items-center gap-2">
                  <Label htmlFor="auto-refresh" className="text-xs text-gray-500 cursor-pointer">Auto-refresh</Label>
                  <Switch id="auto-refresh" checked={autoRefresh} onCheckedChange={setAutoRefresh} className="data-[state=checked]:bg-blue-600" />
                </div>

                <Separator orientation="vertical" className="h-5 bg-slate-700" />

                {/* Sample Data toggle */}
                <div className="flex items-center gap-2">
                  <Label htmlFor="sample-mode" className="text-xs text-gray-500 cursor-pointer">Sample Data</Label>
                  <Switch id="sample-mode" checked={sampleMode} onCheckedChange={setSampleMode} className="data-[state=checked]:bg-emerald-600" />
                </div>
              </div>
            </div>
          </header>

          {/* ====== MAIN CONTENT ====== */}
          <div className="max-w-[1800px] mx-auto px-4 md:px-6 py-4">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* ====== LEFT MAIN AREA (70%) ====== */}
              <div className="flex-1 min-w-0 space-y-4">
                {/* Controls bar */}
                <div className="flex items-center gap-3 flex-wrap">
                  <Button onClick={refreshIntelligence} disabled={opsLoading || sampleMode} className="bg-blue-600 hover:bg-blue-500 text-white text-sm gap-2">
                    {opsLoading ? <FiLoader className="h-4 w-4 animate-spin" /> : <FiRefreshCw className="h-4 w-4" />}
                    Refresh Intelligence
                  </Button>
                  <Button onClick={runPiiScan} disabled={guardrailLoading || sampleMode} variant="outline" className="border-slate-700 text-gray-300 hover:bg-slate-800 text-sm gap-2">
                    {guardrailLoading ? <FiLoader className="h-4 w-4 animate-spin" /> : <FiShield className="h-4 w-4" />}
                    Run PII Scan
                  </Button>
                  <Button onClick={generateDigest} disabled={digestLoading || sampleMode} variant="outline" className="border-slate-700 text-gray-300 hover:bg-slate-800 text-sm gap-2">
                    {digestLoading ? <FiLoader className="h-4 w-4 animate-spin" /> : <FiFileText className="h-4 w-4" />}
                    Generate Digest
                  </Button>
                  {opsStatusMsg && (
                    <span className="text-xs text-blue-400 flex items-center gap-1"><FiCheckCircle className="h-3 w-3" />{opsStatusMsg}</span>
                  )}
                  {opsError && (
                    <span className="text-xs text-red-400 flex items-center gap-1"><FiXCircle className="h-3 w-3" />{opsError}</span>
                  )}
                </div>

                {/* ====== KPI CARDS ROW ====== */}
                {!hasOpsData && !opsLoading ? (
                  <Card className="bg-slate-800/50 border-slate-700/40 border-dashed">
                    <CardContent className="p-8 text-center">
                      <FiDatabase className="h-10 w-10 text-gray-600 mx-auto mb-3" />
                      <p className="text-gray-400 font-medium mb-1">No Data Loaded</p>
                      <p className="text-xs text-gray-600 mb-4">Click "Refresh Intelligence" to pull the latest engineering operations data, or toggle "Sample Data" to preview the dashboard.</p>
                    </CardContent>
                  </Card>
                ) : opsLoading ? (
                  <DashboardSkeleton />
                ) : (
                  <>
                    {/* KPI Row */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                      <Card className="bg-slate-800/80 border-slate-700/50 col-span-1 flex items-center justify-center p-4">
                        <HealthGauge value={dashState?.overall_health ?? 0} />
                      </Card>
                      <KpiCard
                        icon={<FiAlertTriangle className="h-5 w-5 text-orange-400" />}
                        label="Active Risks"
                        value={dashState?.active_risks ?? 0}
                        sub={riskItems.length > 0 ? `${riskItems.filter(r => (r?.risk_level ?? '').toLowerCase() === 'critical').length} critical` : undefined}
                        color="bg-orange-500/20"
                      />
                      <KpiCard
                        icon={<FiActivity className="h-5 w-5 text-blue-400" />}
                        label="Events Processed"
                        value={dashState?.total_events_processed ?? 0}
                        sub={events.length > 0 ? `${events.length} latest shown` : undefined}
                        color="bg-blue-500/20"
                      />
                      <KpiCard
                        icon={getVelocityIcon(dashState?.velocity_trend ?? '')}
                        label="Velocity Trend"
                        value={<span className={getVelocityColor(dashState?.velocity_trend ?? '')}>{dashState?.velocity_trend ?? '--'}</span>}
                        color="bg-emerald-500/20"
                      />
                      <KpiCard
                        icon={<FiZap className="h-5 w-5 text-purple-400" />}
                        label="Sprint Status"
                        value={<span className="text-sm">{dashState?.sprint_status ?? '--'}</span>}
                        color="bg-purple-500/20"
                      />
                    </div>

                    {/* Executive Summary */}
                    {execSummary && (
                      <Card className="bg-gradient-to-br from-blue-950/40 to-slate-800/60 border-blue-900/40">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-blue-300">
                            <TbReport className="h-4 w-4" />
                            Executive Summary
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pb-4">
                          <ScrollArea className="max-h-52">
                            {renderMarkdown(execSummary)}
                          </ScrollArea>
                        </CardContent>
                      </Card>
                    )}

                    {/* Risk Items + Events + Deps in tabs */}
                    <Tabs defaultValue="risks" className="w-full">
                      <TabsList className="bg-slate-800/80 border border-slate-700/40 w-full justify-start">
                        <TabsTrigger value="risks" className="text-xs data-[state=active]:bg-slate-700 data-[state=active]:text-white gap-1.5">
                          <FiAlertTriangle className="h-3.5 w-3.5" />
                          Risk Predictions ({riskItems.length})
                        </TabsTrigger>
                        <TabsTrigger value="events" className="text-xs data-[state=active]:bg-slate-700 data-[state=active]:text-white gap-1.5">
                          <FiActivity className="h-3.5 w-3.5" />
                          Event Feed ({events.length})
                        </TabsTrigger>
                        <TabsTrigger value="deps" className="text-xs data-[state=active]:bg-slate-700 data-[state=active]:text-white gap-1.5">
                          <FiGitBranch className="h-3.5 w-3.5" />
                          Dependencies ({depGraph.length})
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="risks" className="mt-3">
                        <ScrollArea className="max-h-[600px]">
                          {riskItems.length === 0 ? (
                            <p className="text-sm text-gray-500 text-center py-8">No risk items identified</p>
                          ) : (
                            <div className="space-y-3">
                              {riskItems.map((item, i) => (
                                <RiskItemCard key={item?.item_id ?? i} item={item} />
                              ))}
                            </div>
                          )}
                        </ScrollArea>
                      </TabsContent>

                      <TabsContent value="events" className="mt-3">
                        <ScrollArea className="max-h-[600px]">
                          {events.length === 0 ? (
                            <p className="text-sm text-gray-500 text-center py-8">No events ingested yet</p>
                          ) : (
                            <div className="space-y-2">
                              {events.map((evt, i) => (
                                <EventItem key={evt?.event_id ?? i} event={evt} />
                              ))}
                            </div>
                          )}
                        </ScrollArea>
                      </TabsContent>

                      <TabsContent value="deps" className="mt-3">
                        <Card className="bg-slate-800/60 border-slate-700/40">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                              <TbNetwork className="h-4 w-4 text-blue-400" />
                              Dependency Graph
                            </CardTitle>
                            <CardDescription className="text-xs text-gray-500">Visual representation of inter-component dependencies</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <DependencyMap edges={depGraph} />
                          </CardContent>
                        </Card>
                      </TabsContent>
                    </Tabs>
                  </>
                )}
              </div>

              {/* ====== RIGHT SIDEBAR (30%) ====== */}
              <div className="w-full lg:w-[380px] xl:w-[420px] flex-shrink-0 space-y-4">
                {/* ====== GUARDRAIL AUDIT PANEL ====== */}
                <Card className="bg-slate-800/60 border-slate-700/40">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2 text-gray-200">
                        <FiShield className="h-4 w-4 text-blue-400" />
                        Guardrail Audit
                      </CardTitle>
                      {hasGuardrailData && guardrailData?.overall_risk_level && (
                        <Badge className={cn('text-[10px] px-2', getOverallRiskBadge(guardrailData.overall_risk_level))}>
                          {guardrailData.overall_risk_level.toUpperCase()}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {guardrailLoading ? (
                      <SidebarSkeleton />
                    ) : !hasGuardrailData ? (
                      <div className="text-center py-4">
                        <FiShield className="h-8 w-8 text-gray-700 mx-auto mb-2" />
                        <p className="text-xs text-gray-500">Click "Run PII Scan" to audit data for sensitive information</p>
                      </div>
                    ) : (
                      <>
                        {/* Summary stats */}
                        <div className="grid grid-cols-3 gap-2">
                          <div className="text-center p-2 bg-slate-700/40 rounded-lg">
                            <p className="text-lg font-bold text-white">{guardrailData?.total_fields_scanned ?? 0}</p>
                            <p className="text-[10px] text-gray-500 uppercase">Scanned</p>
                          </div>
                          <div className="text-center p-2 bg-red-500/10 rounded-lg border border-red-500/20">
                            <p className="text-lg font-bold text-red-400">{guardrailData?.total_blocked ?? 0}</p>
                            <p className="text-[10px] text-gray-500 uppercase">Blocked</p>
                          </div>
                          <div className="text-center p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                            <p className="text-lg font-bold text-emerald-400">{guardrailData?.total_passed ?? 0}</p>
                            <p className="text-[10px] text-gray-500 uppercase">Passed</p>
                          </div>
                        </div>

                        {/* Scan timestamp */}
                        {guardrailData?.scan_timestamp && (
                          <p className="text-[10px] text-gray-600 flex items-center gap-1">
                            <FiClock className="h-2.5 w-2.5" />
                            Scanned: {formatTimestamp(guardrailData.scan_timestamp)}
                          </p>
                        )}

                        {/* Scan results table */}
                        {scanResults.length > 0 && (
                          <ScrollArea className="max-h-52">
                            <div className="space-y-2">
                              {scanResults.map((sr, i) => (
                                <div key={i} className="p-2.5 bg-slate-900/60 rounded-lg space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-mono text-gray-400 truncate flex-1">{sr?.field_path ?? ''}</span>
                                    <Badge className={cn('text-[10px] ml-2 border', getActionBadgeColor(sr?.action_taken ?? ''))}>
                                      {sr?.action_taken === 'blocked' && <FiLock className="h-2.5 w-2.5 mr-1" />}
                                      {sr?.action_taken === 'flagged' && <FiEye className="h-2.5 w-2.5 mr-1" />}
                                      {sr?.action_taken === 'passed' && <FiUnlock className="h-2.5 w-2.5 mr-1" />}
                                      {sr?.action_taken ?? 'unknown'}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Badge variant="outline" className="text-[10px] border-slate-600 text-gray-500">{sr?.pii_type ?? ''}</Badge>
                                    <div className="flex items-center gap-1 flex-1">
                                      <Progress value={(sr?.confidence_score ?? 0) * 100} className={cn('h-1.5 flex-1 bg-slate-700', (sr?.confidence_score ?? 0) > 0.7 ? '[&>div]:bg-red-500' : (sr?.confidence_score ?? 0) > 0.5 ? '[&>div]:bg-amber-500' : '[&>div]:bg-emerald-500')} />
                                      <span className="text-[10px] text-gray-500 font-mono w-8 text-right">{((sr?.confidence_score ?? 0) * 100).toFixed(0)}%</span>
                                    </div>
                                  </div>
                                  {sr?.action_taken === 'blocked' && sr?.redacted_value && (
                                    <p className="text-[10px] text-gray-600 font-mono truncate">{sr.redacted_value}</p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                        )}

                        {/* Audit summary */}
                        {guardrailData?.audit_summary && (
                          <div className="p-2.5 bg-slate-900/40 rounded-lg border border-slate-700/30">
                            <p className="text-[11px] text-gray-400 leading-relaxed">{guardrailData.audit_summary}</p>
                          </div>
                        )}
                      </>
                    )}
                    {guardrailStatusMsg && (
                      <p className="text-xs text-blue-400 flex items-center gap-1"><FiInfo className="h-3 w-3" />{guardrailStatusMsg}</p>
                    )}
                    {guardrailError && (
                      <p className="text-xs text-red-400 flex items-center gap-1"><FiXCircle className="h-3 w-3" />{guardrailError}</p>
                    )}
                  </CardContent>
                </Card>

                {/* ====== COMMUNICATION DIGEST PANEL ====== */}
                <Card className="bg-slate-800/60 border-slate-700/40">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2 text-gray-200">
                        <FiFileText className="h-4 w-4 text-purple-400" />
                        Communication Digests
                      </CardTitle>
                      {hasDigestData && digestData?.draft_status && (
                        <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-400">
                          {digestData.draft_status === 'pending_approval' ? 'Pending Approval' : digestData.draft_status}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {digestLoading ? (
                      <SidebarSkeleton />
                    ) : !hasDigestData ? (
                      <div className="text-center py-4">
                        <FiFileText className="h-8 w-8 text-gray-700 mx-auto mb-2" />
                        <p className="text-xs text-gray-500 mb-3">Generate channel-appropriate digests for CEO, PM, and Engineering audiences</p>
                        <Button onClick={generateDigest} disabled={digestLoading || sampleMode} size="sm" className="bg-purple-600 hover:bg-purple-500 text-white text-xs gap-1.5">
                          <FiFileText className="h-3 w-3" />
                          Generate Digest
                        </Button>
                      </div>
                    ) : (
                      <>
                        {/* Digest summary */}
                        {digestData?.summary && (
                          <p className="text-[11px] text-gray-500">{digestData.summary}</p>
                        )}

                        {/* Data sources */}
                        {dataSources.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {dataSources.map((src, i) => (
                              <Badge key={i} variant="outline" className="text-[10px] border-slate-600 text-gray-500">
                                <FiDatabase className="h-2.5 w-2.5 mr-1" />{src}
                              </Badge>
                            ))}
                          </div>
                        )}

                        {/* Digest Tabs */}
                        <Tabs value={activeDigestTab} onValueChange={setActiveDigestTab}>
                          <TabsList className="bg-slate-900/60 border border-slate-700/30 w-full">
                            {digests.map((d, i) => (
                              <TabsTrigger key={i} value={String(i)} className="text-[11px] flex-1 data-[state=active]:bg-slate-700 data-[state=active]:text-white gap-1">
                                {d?.audience ?? `Digest ${i + 1}`}
                                {approvedDigests[i] && <FiCheckCircle className="h-3 w-3 text-emerald-400" />}
                              </TabsTrigger>
                            ))}
                          </TabsList>

                          {digests.map((d, i) => {
                            const isEditing = editingDigests[i] ?? false
                            const isApproved = approvedDigests[i] ?? false
                            const currentBody = editedBodies[i] ?? d?.body ?? ''
                            const highlights = Array.isArray(d?.key_highlights) ? d.key_highlights : []
                            const actionItems = Array.isArray(d?.action_items) ? d.action_items : []

                            return (
                              <TabsContent key={i} value={String(i)} className="mt-2 space-y-2.5">
                                {/* Subject */}
                                <div>
                                  <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-0.5">Subject</p>
                                  <p className="text-sm text-white font-medium">{d?.subject ?? 'No subject'}</p>
                                </div>

                                {/* Channel & Tone */}
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-[10px] border-slate-600 text-gray-400">{d?.channel ?? ''}</Badge>
                                  <Badge variant="outline" className="text-[10px] border-slate-600 text-gray-400">{d?.tone ?? ''} tone</Badge>
                                </div>

                                {/* Body */}
                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <p className="text-[10px] text-gray-500 uppercase tracking-wider">Body</p>
                                    {!isApproved && (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setEditingDigests(prev => ({ ...prev, [i]: !prev[i] }))}
                                        className="h-5 px-2 text-[10px] text-gray-400 hover:text-white hover:bg-slate-700"
                                      >
                                        <FiEdit2 className="h-2.5 w-2.5 mr-1" />
                                        {isEditing ? 'Preview' : 'Edit'}
                                      </Button>
                                    )}
                                  </div>
                                  {isEditing ? (
                                    <Textarea
                                      value={currentBody}
                                      onChange={(e) => setEditedBodies(prev => ({ ...prev, [i]: e.target.value }))}
                                      className="min-h-[140px] text-xs bg-slate-900/60 border-slate-700/50 text-gray-300 resize-y"
                                    />
                                  ) : (
                                    <ScrollArea className="max-h-40">
                                      <div className="p-2.5 bg-slate-900/40 rounded-lg border border-slate-700/30">
                                        {renderMarkdown(currentBody)}
                                      </div>
                                    </ScrollArea>
                                  )}
                                </div>

                                {/* Key Highlights */}
                                {highlights.length > 0 && (
                                  <div>
                                    <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Key Highlights</p>
                                    <div className="space-y-1">
                                      {highlights.map((h, hi) => (
                                        <div key={hi} className="flex items-start gap-1.5 text-xs text-gray-400">
                                          <FiCheckCircle className="h-3 w-3 text-blue-400 mt-0.5 flex-shrink-0" />
                                          <span>{h}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Action Items */}
                                {actionItems.length > 0 && (
                                  <div>
                                    <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Action Items</p>
                                    <div className="space-y-1">
                                      {actionItems.map((a, ai) => (
                                        <div key={ai} className="flex items-start gap-1.5 text-xs text-gray-400">
                                          <FiArrowRight className="h-3 w-3 text-purple-400 mt-0.5 flex-shrink-0" />
                                          <span>{a}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Approve / Approved */}
                                {isApproved ? (
                                  <div className="flex items-center gap-2 p-2.5 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                                    <FiCheckCircle className="h-4 w-4 text-emerald-400" />
                                    <span className="text-xs text-emerald-400 font-medium">Approved and queued for delivery</span>
                                  </div>
                                ) : (
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      setApprovedDigests(prev => ({ ...prev, [i]: true }))
                                      setEditingDigests(prev => ({ ...prev, [i]: false }))
                                    }}
                                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs gap-1.5"
                                  >
                                    <FiSend className="h-3 w-3" />
                                    Approve and Send
                                  </Button>
                                )}
                              </TabsContent>
                            )
                          })}
                        </Tabs>

                        {digestData?.generated_at && (
                          <p className="text-[10px] text-gray-600 flex items-center gap-1">
                            <FiClock className="h-2.5 w-2.5" />
                            Generated: {formatTimestamp(digestData.generated_at)}
                          </p>
                        )}
                      </>
                    )}
                    {digestStatusMsg && (
                      <p className="text-xs text-purple-400 flex items-center gap-1"><FiInfo className="h-3 w-3" />{digestStatusMsg}</p>
                    )}
                    {digestError && (
                      <p className="text-xs text-red-400 flex items-center gap-1"><FiXCircle className="h-3 w-3" />{digestError}</p>
                    )}
                  </CardContent>
                </Card>

                {/* ====== AGENT STATUS PANEL ====== */}
                <Card className="bg-slate-800/40 border-slate-700/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Powering Agents</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {AGENTS.map((agent) => {
                      const isActive = activeAgentId === agent.id
                      const AgentIcon = agent.icon
                      return (
                        <div key={agent.id} className={cn('flex items-center gap-2.5 p-2 rounded-lg transition-colors', isActive ? 'bg-blue-500/10 border border-blue-500/20' : 'bg-slate-900/30')}>
                          <div className={cn('p-1.5 rounded', isActive ? 'bg-blue-500/20' : 'bg-slate-700/50')}>
                            <AgentIcon className={cn('h-3.5 w-3.5', isActive ? 'text-blue-400' : 'text-gray-500')} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={cn('text-xs font-medium', isActive ? 'text-blue-300' : 'text-gray-400')}>{agent.name}</p>
                            <p className="text-[10px] text-gray-600 truncate">{agent.purpose}</p>
                          </div>
                          <div className="flex-shrink-0">
                            {isActive ? (
                              <div className="flex items-center gap-1">
                                <FiLoader className="h-3 w-3 text-blue-400 animate-spin" />
                                <span className="text-[10px] text-blue-400">Active</span>
                              </div>
                            ) : (
                              <div className="w-2 h-2 rounded-full bg-gray-600" />
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </TooltipProvider>
    </ErrorBoundary>
  )
}
