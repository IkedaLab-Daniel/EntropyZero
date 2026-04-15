'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  TimeEvent,
  CATEGORIES,
  generateTimeSlots,
  formatDate,
  START_HOUR,
  HOURS_IN_VIEW,
  TOTAL_SLOTS,
} from '@/lib/time-blocker'
import { cn } from '@/lib/utils'

interface TimeGridProps {
  days: Date[]
  events: TimeEvent[]
  onSlotClick: (date: string, slot: number) => void
  onEventClick: (event: TimeEvent) => void
  onEventUpdate: (event: TimeEvent) => void
}

const SLOT_HEIGHT = 24 // px

export function TimeGrid({ days, events, onSlotClick, onEventClick, onEventUpdate }: TimeGridProps) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const updateNow = () => setNow(new Date())
    updateNow()

    const timer = setInterval(updateNow, 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  const timeSlots = useMemo(() => generateTimeSlots(), [])

  const nowMarker = useMemo(() => {
    const current = new Date(now)
    const anchorDate = new Date(current)
    anchorDate.setHours(0, 0, 0, 0)

    // This planner's "day" runs from 5:00 AM to next-day 4:59 AM.
    if (current.getHours() < START_HOUR) {
      anchorDate.setDate(anchorDate.getDate() - 1)
    }

    const windowStart = new Date(anchorDate)
    windowStart.setHours(START_HOUR, 0, 0, 0)

    const minutesFromWindowStart = (current.getTime() - windowStart.getTime()) / 60000
    if (minutesFromWindowStart < 0 || minutesFromWindowStart > HOURS_IN_VIEW * 60) {
      return null
    }

    return {
      dateStr: formatDate(anchorDate),
      topPx: (minutesFromWindowStart / 30) * SLOT_HEIGHT,
      label: current.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      todayDateStr: formatDate(current),
    }
  }, [now])

  const eventsByDate = useMemo(() => {
    const map: Record<string, TimeEvent[]> = {}
    events.forEach((event) => {
      if (!map[event.date]) map[event.date] = []
      map[event.date].push(event)
    })

    Object.keys(map).forEach((date) => {
      map[date].sort((a, b) => a.startSlot - b.startSlot || a.duration - b.duration)
    })

    return map
  }, [events])

  const getCategoryColor = (category: TimeEvent['category']) => {
    return CATEGORIES.find((c) => c.value === category)?.color || 'bg-secondary'
  }

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Time labels column */}
      <div className="shrink-0 w-14 border-r border-border">
        <div className="h-8 border-b border-border" /> {/* Header spacer */}
        <div className="relative">
          {timeSlots.map((time, i) => (
            <div
              key={i}
              className={cn(
                'h-6 flex items-center justify-end pr-2 text-[10px] text-muted-foreground',
                i % 2 === 0 ? 'font-medium' : 'opacity-50'
              )}
              style={{ height: SLOT_HEIGHT }}
            >
              {i % 2 === 0 ? time : ''}
            </div>
          ))}
        </div>
      </div>

      {/* Day columns */}
      <div className="flex-1 flex overflow-x-auto">
        {days.map((day, dayIndex) => {
          const dateStr = formatDate(day)
          const isToday = nowMarker?.todayDateStr === dateStr
          const showNowMarker = nowMarker?.dateStr === dateStr
          const dayEvents = eventsByDate[dateStr] || []

          return (
            <div
              key={dateStr}
              className={cn(
                'flex-1 min-w-25 border-r border-border last:border-r-0',
                showNowMarker && 'bg-secondary/10',
                dayIndex > 0 && 'border-l border-border'
              )}
            >
              {/* Day header */}
              <div
                className={cn(
                  'h-8 flex items-center justify-center border-b border-border text-xs font-medium sticky top-0 bg-background z-10',
                  isToday && 'bg-secondary text-foreground',
                  showNowMarker && 'ring-1 ring-inset ring-primary/40'
                )}
              >
                <span className={cn(isToday && 'bg-primary text-primary-foreground px-2 py-0.5 rounded-full text-[10px]')}>
                  {day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </span>
              </div>

              {/* Time slots */}
              <div className="relative">
                {timeSlots.map((_, slotIndex) => {
                  return (
                    <div
                      key={slotIndex}
                      className={cn(
                        'relative border-b border-border/50 cursor-pointer transition-colors hover:bg-secondary/50',
                        slotIndex % 2 === 0 && 'border-b-border'
                      )}
                      style={{ height: SLOT_HEIGHT }}
                      onClick={() => onSlotClick(dateStr, slotIndex)}
                    />
                  )
                })}

                <div className="pointer-events-none absolute inset-0 z-20">
                  {dayEvents.map((event) => (
                    <EventPill
                      key={event.id}
                      event={event}
                      color={getCategoryColor(event.category)}
                      onOpen={onEventClick}
                      onUpdate={onEventUpdate}
                      slotHeight={SLOT_HEIGHT}
                    />
                  ))}
                </div>

                {showNowMarker && nowMarker && (
                  <div
                    className="pointer-events-none absolute inset-x-0 z-30"
                    style={{ top: nowMarker.topPx }}
                  >
                    <div className="relative">
                      <div className="absolute left-0.5 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-destructive shadow-sm" />
                      <div className="h-0.5 bg-destructive/90" />
                      <div className="absolute right-1 top-1/2 -translate-y-1/2 rounded bg-background/95 border border-destructive/30 px-1 py-0 text-[9px] font-medium text-destructive">
                        Now {nowMarker.label}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

interface EventPillProps {
  event: TimeEvent
  color: string
  onOpen: (event: TimeEvent) => void
  onUpdate: (event: TimeEvent) => void
  slotHeight: number
}

type InteractionMode = 'drag' | 'resize'

interface InteractionState {
  mode: InteractionMode
  startY: number
  initialStartSlot: number
  initialDuration: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function formatDurationFromSlots(slots: number): string {
  const totalMinutes = slots * 30
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (hours === 0) return `${minutes}m`
  if (minutes === 0) return `${hours}h`
  return `${hours}h ${minutes}m`
}

function EventPill({ event, color, onOpen, onUpdate, slotHeight }: EventPillProps) {
  const [draft, setDraft] = useState<{ startSlot: number; duration: number } | null>(null)

  const interactionRef = useRef<InteractionState | null>(null)
  const draftRef = useRef<{ startSlot: number; duration: number } | null>(null)
  const isInteractingRef = useRef(false)
  const suppressClickRef = useRef(false)

  useEffect(() => {
    if (!isInteractingRef.current) {
      setDraft(null)
      draftRef.current = null
    }
  }, [event.startSlot, event.duration])

  const activeStartSlot = draft?.startSlot ?? event.startSlot
  const activeDuration = draft?.duration ?? event.duration
  const height = activeDuration * slotHeight - 2
  const top = activeStartSlot * slotHeight + 1
  const durationLabel = formatDurationFromSlots(activeDuration)

  const startInteraction = (e: React.PointerEvent, mode: InteractionMode) => {
    if (e.button !== 0) return

    e.preventDefault()
    e.stopPropagation()

    const initialStartSlot = draft?.startSlot ?? event.startSlot
    const initialDuration = draft?.duration ?? event.duration

    interactionRef.current = {
      mode,
      startY: e.clientY,
      initialStartSlot,
      initialDuration,
    }

    isInteractingRef.current = true
    suppressClickRef.current = false
    document.body.style.userSelect = 'none'

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const interaction = interactionRef.current
      if (!interaction) return

      const deltaSlots = Math.round((moveEvent.clientY - interaction.startY) / slotHeight)
      const hasMovement = deltaSlots !== 0

      if (interaction.mode === 'drag') {
        const nextStartSlot = clamp(
          interaction.initialStartSlot + deltaSlots,
          0,
          TOTAL_SLOTS - interaction.initialDuration
        )

        const nextDraft = {
          startSlot: nextStartSlot,
          duration: interaction.initialDuration,
        }
        setDraft(nextDraft)
        draftRef.current = nextDraft
      } else {
        const nextDuration = clamp(
          interaction.initialDuration + deltaSlots,
          1,
          TOTAL_SLOTS - interaction.initialStartSlot
        )

        const nextDraft = {
          startSlot: interaction.initialStartSlot,
          duration: nextDuration,
        }
        setDraft(nextDraft)
        draftRef.current = nextDraft
      }

      if (hasMovement) {
        suppressClickRef.current = true
      }
    }

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      document.body.style.userSelect = ''
      isInteractingRef.current = false

      const finalDraft = draftRef.current
      interactionRef.current = null
      setDraft(null)
      draftRef.current = null

      if (!finalDraft) return

      if (
        finalDraft.startSlot !== event.startSlot ||
        finalDraft.duration !== event.duration
      ) {
        onUpdate({
          ...event,
          startSlot: finalDraft.startSlot,
          duration: finalDraft.duration,
        })
      }
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
  }

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    onOpen(event)
  }

  return (
    <button
      onClick={handleClick}
      onPointerDown={(e) => startInteraction(e, 'drag')}
      className={cn(
        'absolute left-0.5 right-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-medium leading-tight text-left overflow-hidden transition-all hover:brightness-110 hover:shadow-md z-20 cursor-grab active:cursor-grabbing pointer-events-auto',
        color
      )}
      style={{
        height,
        top,
      }}
    >
      <span className="text-background line-clamp-2 drop-shadow-sm pr-10">{event.title}</span>

      <span className="absolute top-0.5 right-1 rounded bg-background/25 px-1 py-0 text-[9px] text-background/95 leading-none">
        {durationLabel}
      </span>

      <span
        className="absolute inset-x-1 bottom-0 h-2 cursor-row-resize opacity-80 hover:opacity-100"
        onPointerDown={(e) => startInteraction(e, 'resize')}
        role="presentation"
      >
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-0.5 rounded-full bg-background/80" />
      </span>
    </button>
  )
}
