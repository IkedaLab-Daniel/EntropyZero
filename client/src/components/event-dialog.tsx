'use client'

import { useMemo, useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  TimeEvent,
  Task,
  EventCategory,
  CATEGORIES,
  slotToTime,
  generateId,
  TOTAL_SLOTS,
} from '@/lib/time-blocker'

interface EventDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (event: TimeEvent) => void
  onDelete?: (id: string) => void
  existingEvent?: TimeEvent | null
  date: string
  startSlot: number
  tasks: Task[]
}

export function EventDialog({
  open,
  onOpenChange,
  onSave,
  onDelete,
  existingEvent,
  date,
  startSlot,
  tasks,
}: EventDialogProps) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<EventCategory>('scheduled')
  const [duration, setDuration] = useState('1')
  const [taskSuggestionId, setTaskSuggestionId] = useState<string | undefined>(undefined)

  const uncompletedTasks = useMemo(
    () => tasks.filter((task) => !task.completed),
    [tasks]
  )

  const effectiveStartSlot = existingEvent?.startSlot ?? startSlot
  const maxDuration = Math.max(1, Math.min(6, TOTAL_SLOTS - effectiveStartSlot))

  useEffect(() => {
    if (existingEvent) {
      setTitle(existingEvent.title)
      setCategory(existingEvent.category)
      setDuration(existingEvent.duration.toString())
    } else {
      setTitle('')
      setCategory('scheduled')
      setDuration('1')
      setTaskSuggestionId(undefined)
    }
  }, [existingEvent, open])

  useEffect(() => {
    setDuration((prev) => {
      const parsed = parseInt(prev, 10)
      if (Number.isNaN(parsed) || parsed < 1) return '1'
      return Math.min(parsed, maxDuration).toString()
    })
  }, [maxDuration])

  const handleSave = () => {
    if (!title.trim()) return
    const event: TimeEvent = {
      id: existingEvent?.id || generateId(),
      title: title.trim(),
      category,
      date: existingEvent?.date || date,
      startSlot: effectiveStartSlot,
      duration: Math.min(parseInt(duration, 10) || 1, maxDuration),
    }
    onSave(event)
    onOpenChange(false)
  }

  const handleTaskSuggestion = (taskId: string) => {
    setTaskSuggestionId(taskId)
    const selectedTask = uncompletedTasks.find((task) => task.id === taskId)
    if (selectedTask) {
      setTitle(selectedTask.title)
    }
  }

  const handleDelete = () => {
    if (existingEvent && onDelete) {
      onDelete(existingEvent.id)
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            {existingEvent ? 'Edit Event' : 'New Event'}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-xs">
            {slotToTime(effectiveStartSlot)} on {existingEvent?.date || date}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          {!existingEvent && uncompletedTasks.length > 0 && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="task-suggestion" className="text-xs text-muted-foreground">
                Quick fill from Tasks
              </Label>
              <Select value={taskSuggestionId} onValueChange={handleTaskSuggestion}>
                <SelectTrigger id="task-suggestion" className="h-9 bg-secondary border-border w-full">
                  <SelectValue placeholder="Select an uncompleted task..." />
                </SelectTrigger>
                <SelectContent>
                  {uncompletedTasks.map((task) => (
                    <SelectItem key={task.id} value={task.id}>
                      {task.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="title" className="text-xs text-muted-foreground">
              Title
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter event title..."
              className="h-9 bg-secondary border-border"
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="category" className="text-xs text-muted-foreground">
              Category
            </Label>
            <Select value={category} onValueChange={(v) => setCategory(v as EventCategory)}>
              <SelectTrigger className="h-9 bg-secondary border-border w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    <span className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${cat.color}`}
                      />
                      {cat.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="duration" className="text-xs text-muted-foreground">
              Duration (30-min slots)
            </Label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger className="h-9 bg-secondary border-border w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: maxDuration }, (_, i) => i + 1).map((d) => (
                  <SelectItem key={d} value={d.toString()}>
                    {d * 30} minutes
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter className="flex-row gap-2">
          {existingEvent && onDelete && (
            <Button
              variant="destructive"
              onClick={handleDelete}
              className="flex-1"
              size="sm"
            >
              Delete
            </Button>
          )}
          <Button
            onClick={handleSave}
            disabled={!title.trim()}
            className="flex-1"
            size="sm"
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
