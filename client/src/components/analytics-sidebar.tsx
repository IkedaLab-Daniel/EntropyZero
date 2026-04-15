'use client'

import { useMemo, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TimeEvent, Task, CATEGORIES } from '@/lib/time-blocker'
import { Check, Plus, Trash2 } from 'lucide-react'

interface AnalyticsSidebarProps {
  events: TimeEvent[]
  tasks: Task[]
  onAddTask: (title: string) => void
  onToggleTask: (id: string) => void
  onDeleteTask: (id: string) => void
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

export function AnalyticsSidebar({ events, tasks, onAddTask, onToggleTask, onDeleteTask }: AnalyticsSidebarProps) {
  const [taskTitle, setTaskTitle] = useState('')

  const sortedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [tasks])

  const uncompletedCount = useMemo(
    () => tasks.filter((task) => !task.completed).length,
    [tasks]
  )

  const handleAddTaskClick = () => {
    if (!taskTitle.trim()) return
    onAddTask(taskTitle)
    setTaskTitle('')
  }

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
    <aside className="h-full w-70 shrink-0 bg-muted/40 border-l border-border p-4 overflow-y-auto scrollbar-soft">
      {/* Section: Tasks */}
      <div className="mb-4">
        <h2 className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium mb-3">
          Tasks ({uncompletedCount} open)
        </h2>

        <div className="flex gap-2 mb-3">
          <Input
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddTaskClick()
              }
            }}
            placeholder="Add a task..."
            className="h-8 text-xs bg-background"
          />
          <Button
            size="icon"
            className="h-8 w-8"
            onClick={handleAddTaskClick}
            disabled={!taskTitle.trim()}
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="sr-only">Add task</span>
          </Button>
        </div>

        <div className="space-y-1.5 max-h-55 overflow-y-auto pr-1">
          {sortedTasks.length === 0 ? (
            <div className="text-[11px] text-muted-foreground bg-background/60 border border-border rounded-md px-2 py-2">
              No tasks yet. Add one to track it.
            </div>
          ) : (
            sortedTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-1.5 bg-background/60 border border-border rounded-md px-2 py-1.5"
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  className={`h-4 w-4 rounded border flex items-center justify-center transition-colors ${
                    task.completed
                      ? 'bg-completed border-completed text-background'
                      : 'border-border hover:border-foreground/40'
                  }`}
                  aria-label={task.completed ? 'Mark task as open' : 'Mark task as completed'}
                >
                  {task.completed && <Check className="h-3 w-3" />}
                </button>

                <span
                  className={`flex-1 text-[11px] leading-tight ${
                    task.completed ? 'text-muted-foreground line-through' : 'text-foreground'
                  }`}
                >
                  {task.title}
                </span>

                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                  aria-label="Delete task"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <Separator className="my-4" />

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
