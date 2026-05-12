'use client'

import { useEffect, useState, useMemo, useRef } from 'react'

// ── Types ──────────────────────────────────────────────────────────────────

type AgentKey = 'product' | 'customer_service' | 'marketing' | 'ops'

interface AgentLog {
  id: string
  agent: AgentKey
  action: string
  details: Record<string, unknown>
  created_at: string
}

interface Stats {
  logs: AgentLog[]
  orders: { total: number; paid: number; fulfilled: number }
  revenue: number
  products: number
  blogPosts: number
  openMessages: number
}

// ── Agent config ───────────────────────────────────────────────────────────

const AGENTS: Record<AgentKey, { label: string; color: string; visor: string; schedule: string }> = {
  product:          { label: 'PRODUCT',  color: '#3B82F6', visor: '#BFDBFE', schedule: 'DAILY 06:00' },
  customer_service: { label: 'C/S',      color: '#10B981', visor: '#A7F3D0', schedule: 'EVERY 15MIN' },
  marketing:        { label: 'MARKET',   color: '#F59E0B', visor: '#FDE68A', schedule: 'MON 09:00' },
  ops:              { label: 'OPS',      color: '#EF4444', visor: '#FECACA', schedule: 'HOURLY' },
}

// ── Pixel Bot SVG ─────────────────────────────────────────────────────────
// 10×15 grid, scale ×6 = 60×90px display

function PixelBot({ color, visor, state }: { color: string; visor: string; state: 'idle' | 'active' | 'busy' }) {
  // Grid: 0=transparent 1=body 2=visor 3=glare 4=badge 5=shadow
  const MAP = [
    [0,0,0,0,1,1,0,0,0,0],  // 0  antenna
    [0,0,0,1,1,1,1,0,0,0],  // 1  antenna base
    [0,0,1,1,1,1,1,1,0,0],  // 2  helmet top
    [0,1,1,2,2,2,2,1,1,0],  // 3  visor 1
    [0,1,1,3,2,2,2,1,1,0],  // 4  visor 2 (glare)
    [0,1,1,2,2,2,2,1,1,0],  // 5  visor 3
    [0,0,1,1,1,1,1,1,0,0],  // 6  chin
    [0,1,1,1,1,1,1,1,1,0],  // 7  neck
    [1,1,1,1,1,1,1,1,1,1],  // 8  shoulders
    [1,1,1,4,4,4,4,1,1,1],  // 9  body + badge
    [1,1,1,4,4,4,4,1,1,1],  // 10 body + badge
    [1,1,1,1,1,1,1,1,1,1],  // 11 waist
    [0,1,1,0,0,0,0,1,1,0],  // 12 hips
    [0,1,1,0,0,0,0,1,1,0],  // 13 legs
    [5,1,1,1,0,0,1,1,1,5],  // 14 feet
  ]

  const S = 6
  const anim =
    state === 'busy'   ? 'bot-busy 0.3s ease-in-out infinite' :
    state === 'active' ? 'bot-walk 0.7s ease-in-out infinite' :
                         'bot-idle 2.5s ease-in-out infinite'

  const COLORS: Record<number, string> = {
    1: color,
    2: visor,
    3: 'rgba(255,255,255,0.7)',
    4: `${visor}88`,
    5: 'rgba(0,0,0,0.45)',
  }

  return (
    <svg
      width={10 * S} height={15 * S}
      viewBox="0 0 10 15"
      style={{ imageRendering: 'pixelated', animation: anim }}
    >
      {MAP.flatMap((row, y) =>
        row.map((cell, x) =>
          cell === 0 ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={COLORS[cell]} />
          )
        )
      )}
    </svg>
  )
}

// ── Cog SVG ────────────────────────────────────────────────────────────────

function Cog({
  r, teeth, color, speed, dir = 'cw', cx = 50, cy = 50,
}: {
  r: number; teeth: number; color: string; speed: number; dir?: 'cw' | 'ccw'
  cx?: number; cy?: number
}) {
  const inner = r * 0.65
  const hub   = r * 0.22
  const step  = (2 * Math.PI) / teeth

  let d = ''
  for (let i = 0; i < teeth; i++) {
    const a = i * step - Math.PI / 2
    const o0 = a - step * 0.18
    const o1 = a + step * 0.18
    const i0 = a + step * 0.32
    const i1 = a + step * 0.68

    const pt = (ang: number, rad: number) => [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)]

    const [ox0, oy0] = pt(o0, r)
    const [ox1, oy1] = pt(o1, r)
    const [ix0, iy0] = pt(i0, inner)
    const [ix1, iy1] = pt(i1, inner)

    d += i === 0 ? `M${ox0},${oy0}` : `L${ox0},${oy0}`
    d += ` L${ox1},${oy1} L${ix0},${iy0} L${ix1},${iy1}`
  }
  d += 'Z'

  const anim = `cog-${dir} ${speed}s linear infinite`

  return (
    <g style={{ animation: anim, transformOrigin: `${cx}px ${cy}px` }}>
      <path d={d} fill={color} opacity={0.85} />
      <circle cx={cx} cy={cy} r={hub} fill="black" />
      <circle cx={cx} cy={cy} r={hub * 0.5} fill={color} opacity={0.6} />
    </g>
  )
}

// ── Starfield ──────────────────────────────────────────────────────────────

function Starfield() {
  const stars = useMemo(() => (
    Array.from({ length: 120 }, (_, i) => ({
      x: (i * 137.5) % 100,
      y: (i * 89.3)  % 100,
      size: i % 7 === 0 ? 2 : 1,
      delay: (i * 0.41) % 5,
      duration: 2 + (i % 4),
    }))
  ), [])

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      {stars.map((s, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            left: `${s.x}%`, top: `${s.y}%`,
            width: s.size, height: s.size,
            animation: `twinkle ${s.duration}s ${s.delay}s ease-in-out infinite`,
          }}
        />
      ))}
    </div>
  )
}

// ── Cash floaters ─────────────────────────────────────────────────────────

interface CashSymbol { id: number; x: number }

function CashFloaters({ active }: { active: boolean }) {
  const [symbols, setSymbols] = useState<CashSymbol[]>([])
  const counter = useRef(0)

  useEffect(() => {
    if (!active) return
    const id = setInterval(() => {
      counter.current++
      const sym: CashSymbol = { id: counter.current, x: 20 + Math.random() * 60 }
      setSymbols(s => [...s.slice(-8), sym])
      setTimeout(() => setSymbols(s => s.filter(c => c.id !== sym.id)), 1800)
    }, 600)
    return () => clearInterval(id)
  }, [active])

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {symbols.map(s => (
        <div
          key={s.id}
          className="absolute text-emerald-400 font-bold text-sm select-none"
          style={{
            left: `${s.x}%`, bottom: '20%',
            animation: 'cash-float 1.8s ease-out forwards',
          }}
        >
          £
        </div>
      ))}
    </div>
  )
}

// ── Token Flame ────────────────────────────────────────────────────────────

function TokenFlame({ tokenCount }: { tokenCount: number }) {
  const intensity = Math.min(tokenCount / 500, 1)
  const height = 18 + intensity * 22

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: 20, height }}>
        {/* outer flame */}
        <div
          className="absolute inset-0 rounded-t-full"
          style={{
            background: 'linear-gradient(to top, #ef4444, #f97316, #fbbf24)',
            animation: 'flame 0.5s ease-in-out infinite',
            transformOrigin: 'bottom center',
            opacity: 0.9,
          }}
        />
        {/* inner flame */}
        <div
          className="absolute inset-x-1 bottom-0 rounded-t-full"
          style={{
            top: '30%',
            background: 'linear-gradient(to top, #fbbf24, #ffffff)',
            animation: 'flame 0.35s ease-in-out infinite 0.1s',
            transformOrigin: 'bottom center',
            opacity: 0.8,
          }}
        />
      </div>
      <span className="text-orange-400 font-mono text-xs tabular-nums">{tokenCount.toLocaleString()}</span>
    </div>
  )
}

// ── Agent Card ─────────────────────────────────────────────────────────────

function agentState(logs: AgentLog[]): 'idle' | 'active' | 'busy' {
  if (logs.length === 0) return 'idle'
  const latest = new Date(logs[0].created_at).getTime()
  const now = Date.now()
  const age = now - latest
  if (age < 5 * 60_000)  return 'busy'
  if (age < 60 * 60_000) return 'active'
  return 'idle'
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  if (diff < 60_000)    return 'just now'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`
  return `${Math.floor(diff / 86_400_000)}d ago`
}

function AgentCard({ agentKey, logs }: { agentKey: AgentKey; logs: AgentLog[] }) {
  const cfg   = AGENTS[agentKey]
  const state = agentState(logs)
  const todayLogs = logs.filter(l => {
    const d = new Date(l.created_at)
    const now = new Date()
    return d.toDateString() === now.toDateString()
  })

  const statusLabel =
    state === 'busy'   ? '● RUNNING' :
    state === 'active' ? '● ACTIVE'  : '○ IDLE'

  const statusColor =
    state === 'busy'   ? '#22c55e' :
    state === 'active' ? cfg.color  : '#6b7280'

  return (
    <div
      className="relative rounded border p-3 flex flex-col items-center gap-2 overflow-hidden"
      style={{ borderColor: `${cfg.color}44`, background: `${cfg.color}0a` }}
    >
      {/* corner brackets */}
      <div className="absolute top-1 left-1 w-2 h-2 border-t border-l" style={{ borderColor: cfg.color }} />
      <div className="absolute top-1 right-1 w-2 h-2 border-t border-r" style={{ borderColor: cfg.color }} />
      <div className="absolute bottom-1 left-1 w-2 h-2 border-b border-l" style={{ borderColor: cfg.color }} />
      <div className="absolute bottom-1 right-1 w-2 h-2 border-b border-r" style={{ borderColor: cfg.color }} />

      {/* status dot */}
      <div
        className="absolute top-2 left-1/2 -translate-x-1/2 text-xs font-mono"
        style={{
          color: statusColor,
          animation: state === 'busy' ? 'terminal-blink 0.5s infinite' : undefined,
          fontSize: 9,
          letterSpacing: 1,
        }}
      >
        {statusLabel}
      </div>

      <div className="mt-4">
        <PixelBot color={cfg.color} visor={cfg.visor} state={state} />
      </div>

      <div className="text-center">
        <div className="font-mono font-bold text-xs tracking-widest" style={{ color: cfg.color }}>
          {cfg.label}
        </div>
        <div className="text-gray-500 font-mono mt-0.5" style={{ fontSize: 9 }}>
          {cfg.schedule}
        </div>
      </div>

      <div className="w-full border-t mt-1 pt-2 grid grid-cols-2 gap-1 text-center" style={{ borderColor: `${cfg.color}33` }}>
        <div>
          <div className="text-white font-mono font-bold" style={{ fontSize: 13 }}>
            {todayLogs.length}
          </div>
          <div className="text-gray-500 font-mono" style={{ fontSize: 8 }}>TODAY</div>
        </div>
        <div>
          <div className="font-mono" style={{ color: cfg.color, fontSize: 10 }}>
            {logs.length > 0 ? timeAgo(logs[0].created_at) : '—'}
          </div>
          <div className="text-gray-500 font-mono" style={{ fontSize: 8 }}>LAST RUN</div>
        </div>
      </div>
    </div>
  )
}

// ── Cog Machine ────────────────────────────────────────────────────────────

function CogMachine({ anyActive }: { anyActive: boolean }) {
  const baseSpeed = anyActive ? 1 : 0

  const cogs = [
    { cx: 50,  cy: 50, r: 38, teeth: 16, dir: 'cw'  as const, speed: 12, color: '#3B82F630' },
    { cx: 134, cy: 50, r: 26, teeth: 11, dir: 'ccw' as const, speed: 8,  color: '#10B98130' },
    { cx: 196, cy: 50, r: 18, teeth: 8,  dir: 'cw'  as const, speed: 5,  color: '#F59E0B30' },
    { cx: 245, cy: 66, r: 12, teeth: 6,  dir: 'ccw' as const, speed: 3.5,color: '#EF444430' },
    { cx: 18,  cy: 72, r: 16, teeth: 7,  dir: 'ccw' as const, speed: 6,  color: '#6366F130' },
  ]

  return (
    <div className="w-full overflow-hidden h-24 relative opacity-60">
      <svg width="100%" height="100" viewBox="0 0 300 100" preserveAspectRatio="xMidYMid meet">
        {cogs.map((c, i) => (
          <Cog
            key={i}
            cx={c.cx} cy={c.cy} r={c.r} teeth={c.teeth}
            color={c.color} speed={anyActive ? c.speed : c.speed * 3}
            dir={c.dir}
          />
        ))}
        {/* connecting rods */}
        <line x1="50" y1="50" x2="134" y2="50" stroke="#ffffff08" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="134" y1="50" x2="196" y2="50" stroke="#ffffff08" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="196" y1="50" x2="245" y2="66" stroke="#ffffff08" strokeWidth="1" strokeDasharray="3 3" />
      </svg>
    </div>
  )
}

// ── Activity Feed ──────────────────────────────────────────────────────────

const AGENT_TAG_COLOR: Record<AgentKey, string> = {
  product:          '#3B82F6',
  customer_service: '#10B981',
  marketing:        '#F59E0B',
  ops:              '#EF4444',
}

function ActivityFeed({ logs }: { logs: AgentLog[] }) {
  const feed = logs.slice(0, 30)
  const cursorRef = useRef<HTMLSpanElement>(null)

  return (
    <div
      className="rounded border p-3 font-mono text-xs overflow-hidden"
      style={{ borderColor: '#ffffff18', background: '#000000cc', minHeight: 280 }}
    >
      <div className="text-green-500 mb-2 flex items-center gap-2" style={{ fontSize: 10, letterSpacing: 2 }}>
        ACTIVITY LOG
        <span
          ref={cursorRef}
          className="inline-block w-1.5 h-3 bg-green-500 ml-1"
          style={{ animation: 'terminal-blink 1s step-start infinite' }}
        />
      </div>

      {feed.length === 0 ? (
        <div className="text-gray-600 italic mt-4">No activity yet. Waiting for agents...</div>
      ) : (
        <div className="space-y-1 overflow-y-auto max-h-60">
          {feed.map((log, i) => {
            const color = AGENT_TAG_COLOR[log.agent]
            const ts    = new Date(log.created_at).toLocaleTimeString('en-GB', { hour12: false })
            const actionSummary = Array.isArray((log.details as { actions?: string[] }).actions)
              ? ((log.details as { actions: string[] }).actions[0] ?? log.action)
              : log.action

            return (
              <div
                key={log.id}
                className="flex gap-2 items-start leading-relaxed"
                style={{
                  animation: i === 0 ? 'log-slide 0.3s ease-out' : undefined,
                  color: '#94a3b8',
                }}
              >
                <span className="text-gray-600 shrink-0">{ts}</span>
                <span
                  className="shrink-0 px-1 rounded-sm font-bold"
                  style={{ color, background: `${color}20`, fontSize: 9 }}
                >
                  {AGENTS[log.agent].label}
                </span>
                <span className="truncate">{actionSummary}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Stats Panel ────────────────────────────────────────────────────────────

function StatRow({
  label, value, color = '#94a3b8',
}: {
  label: string; value: string | number; color?: string
}) {
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-white/5">
      <span className="font-mono text-gray-500" style={{ fontSize: 9, letterSpacing: 1 }}>{label}</span>
      <span className="font-mono font-bold tabular-nums" style={{ color, fontSize: 13, animation: 'number-tick 0.4s ease-out' }}>
        {value}
      </span>
    </div>
  )
}

function StatsPanel({ stats, tokenEst }: { stats: Stats; tokenEst: number }) {
  return (
    <div
      className="rounded border p-4 font-mono flex flex-col gap-2"
      style={{ borderColor: '#ffffff18', background: '#000000cc' }}
    >
      <div className="text-green-500 mb-1" style={{ fontSize: 10, letterSpacing: 2 }}>
        SYSTEM METRICS
      </div>

      <StatRow label="REVENUE"      value={`£${(stats.revenue / 100).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`} color="#22c55e" />
      <StatRow label="ORDERS TOTAL" value={stats.orders.total}     color="#94a3b8" />
      <StatRow label="ORDERS PAID"  value={stats.orders.paid}      color="#60a5fa" />
      <StatRow label="FULFILLED"    value={stats.orders.fulfilled}  color="#34d399" />
      <StatRow label="PRODUCTS"     value={stats.products}          color="#a78bfa" />
      <StatRow label="BLOG POSTS"   value={stats.blogPosts}         color="#f59e0b" />
      <StatRow label="OPEN MSGS"    value={stats.openMessages}      color={stats.openMessages > 0 ? '#f87171' : '#94a3b8'} />
      <StatRow label="AGENT LOGS"   value={stats.logs.length}       color="#94a3b8" />

      <div className="mt-3 pt-2 border-t border-white/10 flex flex-col items-center gap-1">
        <div className="text-orange-500 font-mono" style={{ fontSize: 9, letterSpacing: 1 }}>
          TOKENS BURNED
        </div>
        <TokenFlame tokenCount={tokenEst} />
      </div>
    </div>
  )
}

// ── Main Dashboard ─────────────────────────────────────────────────────────

export default function AuditDashboard({ initial }: { initial: Stats }) {
  const [stats, setStats] = useState<Stats>(initial)
  const [clock, setClock] = useState('')

  // Live clock
  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString('en-GB', { hour12: false }))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  // Poll stats every 5 s
  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const res = await fetch('/api/admin/stats', { cache: 'no-store' })
        if (res.ok) setStats(await res.json())
      } catch { /* offline */ }
    }, 5000)
    return () => clearInterval(id)
  }, [])

  const hasRevenue  = stats.revenue > 0
  const anyActive   = stats.logs.some(l => Date.now() - new Date(l.created_at).getTime() < 3_600_000)
  const tokenEst    = stats.logs.length * 4200  // rough estimate per agent run

  const agentLogs = (key: AgentKey) => stats.logs.filter(l => l.agent === key)
  const onlineCount = (Object.keys(AGENTS) as AgentKey[]).filter(k => agentState(agentLogs(k)) !== 'idle').length

  return (
    <div className="relative min-h-screen bg-black text-white overflow-hidden">
      {/* Stars */}
      <Starfield />

      {/* CRT scanlines */}
      <div
        className="fixed inset-0 pointer-events-none z-10"
        style={{
          background: 'repeating-linear-gradient(transparent, transparent 2px, rgba(0,0,0,0.12) 2px, rgba(0,0,0,0.12) 4px)',
        }}
      />

      {/* Slow scanline sweep */}
      <div
        className="fixed left-0 right-0 h-8 pointer-events-none z-10 opacity-5"
        style={{
          background: 'linear-gradient(transparent, rgba(255,255,255,0.4), transparent)',
          animation: 'scanline-crawl 8s linear infinite',
        }}
      />

      {/* Content */}
      <div className="relative z-20 p-4 md:p-6 max-w-5xl mx-auto">

        {/* Header */}
        <div
          className="rounded border mb-6 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: '#ffffff22', background: 'rgba(0,0,0,0.7)' }}
        >
          <div className="flex items-center gap-3">
            <span className="text-white font-mono font-bold tracking-widest" style={{ fontSize: 11 }}>
              ✦ STARSTRUCK MISSION CONTROL
            </span>
          </div>

          <div className="flex items-center gap-4 font-mono flex-wrap" style={{ fontSize: 10 }}>
            <span className="text-green-400" style={{ animation: 'status-pulse 2s ease-in-out infinite' }}>
              ● {onlineCount}/{Object.keys(AGENTS).length} AGENTS ONLINE
            </span>
            <span className="text-emerald-400 font-bold">
              £{(stats.revenue / 100).toLocaleString('en-GB', { minimumFractionDigits: 2 })} REVENUE
            </span>
            <span className="text-gray-400">{clock}</span>
          </div>
        </div>

        {/* Agent cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 relative">
          {(Object.keys(AGENTS) as AgentKey[]).map(key => (
            <AgentCard key={key} agentKey={key} logs={agentLogs(key)} />
          ))}
          <CashFloaters active={hasRevenue} />
        </div>

        {/* Cog machine */}
        <div
          className="rounded border mb-4 overflow-hidden"
          style={{ borderColor: '#ffffff10', background: 'rgba(0,0,0,0.5)' }}
        >
          <div className="font-mono px-3 pt-2" style={{ fontSize: 8, letterSpacing: 2, color: '#ffffff20' }}>
            DRIVE TRAIN ── COGS ARE TURNING
          </div>
          <CogMachine anyActive={anyActive} />
        </div>

        {/* Bottom: feed + stats */}
        <div className="grid md:grid-cols-[1fr_260px] gap-4">
          <ActivityFeed logs={stats.logs} />
          <StatsPanel stats={stats} tokenEst={tokenEst} />
        </div>

        {/* Footer */}
        <div className="mt-4 text-center font-mono text-gray-700" style={{ fontSize: 9, letterSpacing: 2 }}>
          POLLING EVERY 5S ── FULLY AUTONOMOUS ── CASH IS FLOWING ── TOKENS ARE BURNING
        </div>
      </div>
    </div>
  )
}
