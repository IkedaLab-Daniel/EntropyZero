import { useState, useEffect, useMemo, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Calendar, Plus, BarChart3, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AuthPage } from '@/components/auth-page'
import { supabase } from '@/lib/supabase'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TimeGrid } from '@/components/time-grid'
import { EventDialog } from '@/components/event-dialog'
import { AnalyticsSidebar } from '@/components/analytics-sidebar'
import { AIAssistant } from '@/components/ai-assistant'
import {
  TimeEvent,
  CATEGORIES,
  getWeekDays,
  formatDate,
  loadEvents,
  saveEvents,
} from '@/lib/time-blocker'
import { useIsMobile } from '@/hooks/use-mobile'

const DESKTOP_DEFAULT_DAYS = 5
const MOBILE_DEFAULT_DAYS = 3

export default function App() {
  const isMobile = useIsMobile()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authLoading, setAuthLoading] = useState(true)
  const [events, setEvents] = useState<TimeEvent[]>([])
  const [startDate, setStartDate] = useState(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return today
  })
  const [daysToShow, setDaysToShow] = useState(DESKTOP_DEFAULT_DAYS)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<{ date: string; slot: number } | null>(null)
  const [selectedEvent, setSelectedEvent] = useState<TimeEvent | null>(null)
  const [mounted, setMounted] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Load events from localStorage on mount
  useEffect(() => {
    setMounted(true)
    const stored = loadEvents()
    setEvents(stored)
  }, [])

  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setIsAuthenticated(Boolean(data.session))
      setAuthLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(Boolean(session))
      setAuthLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  // Adjust days based on mobile
  useEffect(() => {
    if (mounted) {
      setDaysToShow(isMobile ? MOBILE_DEFAULT_DAYS : DESKTOP_DEFAULT_DAYS)
    }
  }, [isMobile, mounted])

  const dayOptions = isMobile ? [1, 2, 3, 4] : [2, 3, 4, 5, 6, 7]

  const days = useMemo(() => getWeekDays(startDate, daysToShow), [startDate, daysToShow])

  const navigateDays = useCallback((direction: 'prev' | 'next') => {
    setStartDate((prev) => {
      const newDate = new Date(prev)
      newDate.setDate(prev.getDate() + (direction === 'next' ? daysToShow : -daysToShow))
      return newDate
    })
  }, [daysToShow])

  const goToToday = useCallback(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    setStartDate(today)
  }, [])

  const handleSlotClick = useCallback((date: string, slot: number) => {
    setSelectedSlot({ date, slot })
    setSelectedEvent(null)
    setDialogOpen(true)
  }, [])

  const handleEventClick = useCallback((event: TimeEvent) => {
    setSelectedEvent(event)
    setSelectedSlot({ date: event.date, slot: event.startSlot })
    setDialogOpen(true)
  }, [])

  const handleSaveEvent = useCallback((event: TimeEvent) => {
    setEvents((prev) => {
      const filtered = prev.filter((e) => e.id !== event.id)
      const updated = [...filtered, event]
      saveEvents(updated)
      return updated
    })
  }, [])

  const handleDeleteEvent = useCallback((id: string) => {
    setEvents((prev) => {
      const updated = prev.filter((e) => e.id !== id)
      saveEvents(updated)
      return updated
    })
  }, [])

  const handleLoginSuccess = useCallback(() => {
    setIsAuthenticated(true)
  }, [])

  const handleSignOut = useCallback(() => {
    void supabase.auth.signOut()
    setIsAuthenticated(false)
  }, [])

  if (authLoading || !mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground text-sm">Loading...</div>
      </div>
    )
  }

  // Show auth page if not authenticated
  if (!isAuthenticated) {
    return <AuthPage onLoginSuccess={handleLoginSuccess} />
  }

  return (
    <main className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-border px-3 py-2 sm:px-4 sm:py-3">
        <div className="flex items-center justify-between gap-2">
          {/* Title and navigation */}
          <div className="flex items-center gap-2 sm:gap-3">
            <h1 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
              WakeUp
            </h1>
            
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => navigateDays('prev')}
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="sr-only">Previous days</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={goToToday}
              >
                <Calendar className="h-3.5 w-3.5 mr-1" />
                Today
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => navigateDays('next')}
              >
                <ChevronRight className="h-4 w-4" />
                <span className="sr-only">Next days</span>
              </Button>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            {/* Days selector */}
            <Select
              value={daysToShow.toString()}
              onValueChange={(v) => setDaysToShow(parseInt(v, 10))}
            >
              <SelectTrigger className={`h-7 text-xs ${isMobile ? 'w-16' : 'w-20'}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {dayOptions.map((d) => (
                  <SelectItem key={d} value={d.toString()}>
                    {d} days
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Quick add button */}
            <Button
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => {
                setSelectedSlot({ date: formatDate(new Date()), slot: 8 }) // 9 AM default
                setSelectedEvent(null)
                setDialogOpen(true)
              }}
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              <span className="hidden sm:inline">Add</span>
            </Button>

            {/* Analytics toggle - mobile only */}
            {isMobile && (
              <Button
                variant={sidebarOpen ? 'secondary' : 'ghost'}
                size="icon"
                className="h-7 w-7"
                onClick={() => setSidebarOpen(!sidebarOpen)}
              >
                <BarChart3 className="h-4 w-4" />
                <span className="sr-only">Toggle analytics</span>
              </Button>
            )}

            {/* Sign out button */}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4" />
              <span className="sr-only">Sign out</span>
            </Button>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 mt-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <div key={cat.value} className="flex items-center gap-1.5 flex-shrink-0">
              <span className={`w-2.5 h-2.5 rounded-full ${cat.color}`} />
              <span className="text-[10px] text-muted-foreground">{cat.label}</span>
            </div>
          ))}
        </div>
      </header>

      {/* Main Content: Time Grid + Sidebar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Time Grid */}
        <div className="flex-1 overflow-auto">
          <TimeGrid
            days={days}
            events={events}
            onSlotClick={handleSlotClick}
            onEventClick={handleEventClick}
          />
        </div>

        {/* Analytics Sidebar - desktop always visible, mobile toggled */}
        {(!isMobile || sidebarOpen) && (
          <AnalyticsSidebar events={events} />
        )}
      </div>

      {/* Event Dialog */}
      <EventDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={handleSaveEvent}
        onDelete={handleDeleteEvent}
        existingEvent={selectedEvent}
        date={selectedSlot?.date || formatDate(new Date())}
        startSlot={selectedSlot?.slot ?? 8}
      />

      {/* AI Assistant */}
      <AIAssistant events={events} onAddEvent={handleSaveEvent} />
    </main>
  )
}
