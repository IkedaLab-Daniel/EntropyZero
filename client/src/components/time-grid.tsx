'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  TimeEvent,
  CATEGORIES,
  generateTimeSlots,
  formatDate,
  START_HOUR,
  HOURS_IN_VIEW,
} from '@/lib/time-blocker'
import { cn } from '@/lib/utils'

interface TimeGridProps {
  days: Date[]
  events: TimeEvent[]
  onSlotClick: (date: string, slot: number) => void
  onEventClick: (event: TimeEvent) => void
}

const SLOT_HEIGHT = 24 // px

export function TimeGrid({ days, events, onSlotClick, onEventClick }: TimeGridProps) {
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

  const eventsByDateAndSlot = useMemo(() => {
    const map: Record<string, TimeEvent[]> = {}
    events.forEach((event) => {
      const key = `${event.date}-${event.startSlot}`
      if (!map[key]) map[key] = []
      map[key].push(event)
    })
    return map
  }, [events])

  const getCategoryColor = (category: TimeEvent['category']) => {
    return CATEGORIES.find((c) => c.value === category)?.color || 'bg-secondary'
  }

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Time labels column */}
      <div className="flex-shrink-0 w-14 border-r border-border">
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

          return (
            <div
              key={dateStr}
              className={cn(
                'flex-1 min-w-[100px] border-r border-border last:border-r-0',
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
                  const eventKey = `${dateStr}-${slotIndex}`
                  const slotEvents = eventsByDateAndSlot[eventKey] || []

                  return (
                    <div
                      key={slotIndex}
                      className={cn(
                        'relative border-b border-border/50 cursor-pointer transition-colors hover:bg-secondary/50',
                        slotIndex % 2 === 0 && 'border-b-border'
                      )}
                      style={{ height: SLOT_HEIGHT }}
                      onClick={() => onSlotClick(dateStr, slotIndex)}
                    >
                      {slotEvents.map((event) => (
                        <EventPill
                          key={event.id}
                          event={event}
                          color={getCategoryColor(event.category)}
                          onClick={(e) => {
                            e.stopPropagation()
                            onEventClick(event)
                          }}
                          slotHeight={SLOT_HEIGHT}
                        />
                      ))}
                    </div>
                  )
                })}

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
  onClick: (e: React.MouseEvent) => void
  slotHeight: number
}

function EventPill({ event, color, onClick, slotHeight }: EventPillProps) {
  const height = event.duration * slotHeight - 2

  return (
    <button
      onClick={onClick}
      className={cn(
        'absolute left-0.5 right-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-medium leading-tight text-left overflow-hidden transition-all hover:brightness-110 hover:shadow-md z-20',
        color
      )}
      style={{
        height,
        top: 1,
      }}
    >
      <span className="text-background line-clamp-2 drop-shadow-sm">{event.title}</span>
    </button>
  )
}
