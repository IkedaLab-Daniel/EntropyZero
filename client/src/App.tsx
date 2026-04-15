import { useState, useEffect, useMemo, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Calendar, Plus, BarChart3, LogOut, Settings2 } from 'lucide-react'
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { TimeGrid } from '@/components/time-grid'
import { EventDialog } from '@/components/event-dialog'
import { AnalyticsSidebar } from '@/components/analytics-sidebar'
import { AIAssistant } from '@/components/ai-assistant'
import {
  TimeEvent,
  Task,
  CATEGORIES,
  getWeekDays,
  formatDate,
  generateId,
  loadEvents,
  loadTasks,
  saveEvents,
  saveTasks,
} from '@/lib/time-blocker'
import { useIsMobile } from '@/hooks/use-mobile'

const DESKTOP_DEFAULT_DAYS = 5
const MOBILE_DEFAULT_DAYS = 3

export default function App() {
  const isMobile = useIsMobile()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authLoading, setAuthLoading] = useState(true)
  const [events, setEvents] = useState<TimeEvent[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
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
  const [mobileViewOpen, setMobileViewOpen] = useState(false)

  // Load events and tasks from localStorage on mount
  useEffect(() => {
    setMounted(true)
    setEvents(loadEvents())
    setTasks(loadTasks())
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

  const mobileRangeLabel = useMemo(() => {
    if (days.length === 0) return 'Today'
    if (days.length === 1) {
      return days[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }

    const first = days[0]
    const last = days[days.length - 1]
    const firstMonth = first.toLocaleDateString('en-US', { month: 'short' })
    const lastMonth = last.toLocaleDateString('en-US', { month: 'short' })

    if (firstMonth === lastMonth) {
      return `${firstMonth} ${first.getDate()}-${last.getDate()}`
    }

    return `${firstMonth} ${first.getDate()}-${lastMonth} ${last.getDate()}`
  }, [days])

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

  const handleAddTask = useCallback((title: string) => {
    const trimmed = title.trim()
    if (!trimmed) return

    setTasks((prev) => {
      const next = [
        {
          id: `task-${generateId()}`,
          title: trimmed,
          completed: false,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]
      saveTasks(next)
      return next
    })
  }, [])

  const handleToggleTask = useCallback((id: string) => {
    setTasks((prev) => {
      const next = prev.map((task) => (
        task.id === id ? { ...task, completed: !task.completed } : task
      ))
      saveTasks(next)
      return next
    })
  }, [])

  const handleDeleteTask = useCallback((id: string) => {
    setTasks((prev) => {
      const next = prev.filter((task) => task.id !== id)
      saveTasks(next)
      return next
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
    <main className="h-screen bg-background flex flex-col overflow-hidden">
      {/* Header */}
      <header className="shrink-0 sticky top-0 z-40 border-b border-border bg-background px-3 py-2 sm:px-4 sm:py-3">
        {isMobile ? (
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => navigateDays('prev')}
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="sr-only">Previous days</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-xs flex-1 min-w-0"
              onClick={goToToday}
            >
              <Calendar className="h-3.5 w-3.5 mr-1.5 shrink-0" />
              <span className="truncate">{mobileRangeLabel}</span>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => navigateDays('next')}
            >
              <ChevronRight className="h-4 w-4" />
              <span className="sr-only">Next days</span>
            </Button>

            <Button
              size="icon"
              className="h-8 w-8"
              onClick={() => {
                setSelectedSlot({ date: formatDate(new Date()), slot: 8 }) // 9 AM default
                setSelectedEvent(null)
                setDialogOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              <span className="sr-only">Add event</span>
            </Button>

            <Sheet open={mobileViewOpen} onOpenChange={setMobileViewOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Settings2 className="h-4 w-4" />
                  <span className="sr-only">Open view options</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-lg pb-5">
                <SheetHeader className="pb-2">
                  <SheetTitle className="text-sm">View Options</SheetTitle>
                  <SheetDescription className="text-xs">
                    Adjust your day range and quick actions.
                  </SheetDescription>
                </SheetHeader>

                <div className="px-4 space-y-3">
                  <div className="space-y-1.5">
                    <p className="text-xs text-muted-foreground">Days to show</p>
                    <Select
                      value={daysToShow.toString()}
                      onValueChange={(v) => setDaysToShow(parseInt(v, 10))}
                    >
                      <SelectTrigger className="h-9 w-full text-xs">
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
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-9"
                      onClick={() => {
                        goToToday()
                        setMobileViewOpen(false)
                      }}
                    >
                      <Calendar className="h-3.5 w-3.5 mr-1.5" />
                      Today
                    </Button>
                    <Button
                      variant={sidebarOpen ? 'secondary' : 'ghost'}
                      size="sm"
                      className="h-9"
                      onClick={() => setSidebarOpen((prev) => !prev)}
                    >
                      <BarChart3 className="h-3.5 w-3.5 mr-1.5" />
                      {sidebarOpen ? 'Hide Stats' : 'Show Stats'}
                    </Button>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 w-full justify-start text-muted-foreground hover:text-foreground"
                    onClick={handleSignOut}
                  >
                    <LogOut className="h-3.5 w-3.5 mr-1.5" />
                    Sign out
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        ) : (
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
                <SelectTrigger className="h-7 w-20 text-xs">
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
                <span>Add</span>
              </Button>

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
        )}

        {/* Legend */}
        <div className="flex items-center gap-3 mt-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <div key={cat.value} className="flex items-center gap-1.5 shrink-0">
              <span className={`w-2.5 h-2.5 rounded-full ${cat.color}`} />
              <span className="text-[10px] text-muted-foreground">{cat.label}</span>
            </div>
          ))}
        </div>
      </header>

      {/* Main Content: Time Grid + Sidebar */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Time Grid */}
        <div className="flex-1 min-w-0 overflow-auto scrollbar-soft">
          <TimeGrid
            days={days}
            events={events}
            onSlotClick={handleSlotClick}
            onEventClick={handleEventClick}
            onEventUpdate={handleSaveEvent}
          />
        </div>

        {/* Analytics Sidebar - desktop always visible, mobile toggled */}
        {(!isMobile || sidebarOpen) && (
          <AnalyticsSidebar
            events={events}
            tasks={tasks}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
          />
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
        tasks={tasks}
      />

      {/* AI Assistant */}
      <AIAssistant events={events} onAddEvent={handleSaveEvent} />
    </main>
  )
}
