'use client'

import { useMemo } from 'react'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { TimeEvent, CATEGORIES } from '@/lib/time-blocker'

interface AnalyticsSidebarProps {
  events: TimeEvent[]
}

function getWeekBounds(): { start: Date; end: Date; days: Date[] } {
  const today = new Date()
  const dayOfWeek = today.getDay()
  // Monday = 0, Sunday = 6 in our week
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  
  const monday = new Date(today)
  monday.setDate(today.getDate() + mondayOffset)
  monday.setHours(0, 0, 0, 0)
  
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  sunday.setHours(23, 59, 59, 999)
  
  const days: Date[] = []
  for (let i = 0; i < 7; i++) {
    const day = new Date(monday)
    day.setDate(monday.getDate() + i)
    days.push(day)
  }
  
  return { start: monday, end: sunday, days }
}

function formatDateStr(date: Date): string {
  return date.toISOString().split('T')[0]
}

export function AnalyticsSidebar({ events }: AnalyticsSidebarProps) {
  const stats = useMemo(() => {
    const { start, end, days } = getWeekBounds()
    const startStr = formatDateStr(start)
    const endStr = formatDateStr(end)
    
    // Filter events to current week
    const weekEvents = events.filter((e) => e.date >= startStr && e.date <= endStr)
    
    // Total hours scheduled (all events)
    const totalSlots = weekEvents.reduce((acc, e) => acc + e.duration, 0)
    const totalHours = totalSlots * 0.5
    
    // Total hours completed (events with category 'completed')
    const completedSlots = weekEvents
      .filter((e) => e.category === 'completed')
      .reduce((acc, e) => acc + e.duration, 0)
    const completedHours = completedSlots * 0.5
    
    // Completion rate
    const completionRate = totalSlots > 0 ? Math.round((completedSlots / totalSlots) * 100) : 0
    
    // Hours by category
    const categoryHours: Record<string, number> = {}
    for (const cat of CATEGORIES) {
      const catSlots = weekEvents
        .filter((e) => e.category === cat.value)
        .reduce((acc, e) => acc + e.duration, 0)
      categoryHours[cat.value] = catSlots * 0.5
    }
    const maxCategoryHours = Math.max(...Object.values(categoryHours), 1)
    
    // Daily completion rate
    const dailyStats = days.map((day) => {
      const dateStr = formatDateStr(day)
      const dayEvents = weekEvents.filter((e) => e.date === dateStr)
      const dayTotal = dayEvents.reduce((acc, e) => acc + e.duration, 0)
      const dayCompleted = dayEvents
        .filter((e) => e.category === 'completed')
        .reduce((acc, e) => acc + e.duration, 0)
      const rate = dayTotal > 0 ? Math.round((dayCompleted / dayTotal) * 100) : -1 // -1 means no events
      return {
        day: ['M', 'T', 'W', 'T', 'F', 'S', 'S'][days.indexOf(day)],
        rate,
        hasEvents: dayTotal > 0,
      }
    })
    
    return {
      totalHours,
      completedHours,
      completionRate,
      categoryHours,
      maxCategoryHours,
      dailyStats,
    }
  }, [events])

  return (
    <aside className="w-[280px] flex-shrink-0 bg-muted/40 border-l border-border p-4 overflow-y-auto">
      {/* Section: Summary Stats */}
      <div className="mb-4">
        <h2 className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium mb-3">
          This Week
        </h2>
        <div className="grid grid-cols-3 gap-2">
          <Card className="p-2.5 gap-1 border-border/50">
            <span className="text-[10px] text-muted-foreground leading-none">Scheduled</span>
            <span className="text-lg font-semibold leading-none">{stats.totalHours}h</span>
          </Card>
          <Card className="p-2.5 gap-1 border-border/50">
            <span className="text-[10px] text-muted-foreground leading-none">Completed</span>
            <span className="text-lg font-semibold leading-none">{stats.completedHours}h</span>
          </Card>
          <Card className="p-2.5 gap-1 border-border/50">
            <span className="text-[10px] text-muted-foreground leading-none">Rate</span>
            <span className="text-lg font-semibold leading-none">{stats.completionRate}%</span>
          </Card>
        </div>
      </div>

      <Separator className="my-4" />

      {/* Section: Hours by Category */}
      <div className="mb-4">
        <h2 className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium mb-3">
          Hours by Category
        </h2>
        <div className="space-y-2.5">
          {CATEGORIES.map((cat) => {
            const hours = stats.categoryHours[cat.value]
            const widthPercent = (hours / stats.maxCategoryHours) * 100
            return (
              <div key={cat.value} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{cat.label}</span>
                  <span className="font-medium">{hours}h</span>
                </div>
                <div className="h-2 bg-secondary rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${cat.color}`}
                    style={{ width: `${widthPercent}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <Separator className="my-4" />

      {/* Section: Daily Completion */}
      <div>
        <h2 className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium mb-3">
          Daily Completion
        </h2>
        <div className="flex items-center justify-between gap-1">
          {stats.dailyStats.map((day, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <div className="relative w-6 h-10 rounded-full bg-secondary overflow-hidden">
                {day.hasEvents ? (
                  <div
                    className="absolute bottom-0 left-0 right-0 bg-completed rounded-full"
                    style={{ height: `${day.rate}%` }}
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/30" />
                  </div>
                )}
              </div>
              <span className="text-[10px] text-muted-foreground">{day.day}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}
