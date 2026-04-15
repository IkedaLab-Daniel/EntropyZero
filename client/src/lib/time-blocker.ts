export type EventCategory = 'scheduled' | 'completed' | 'class' | 'coding' | 'sleep'

export interface TimeEvent {
  id: string
  title: string
  category: EventCategory
  date: string // ISO date string YYYY-MM-DD
  startSlot: number // 0-47 (5:00 AM = 0, 4:30 AM next day = 47)
  duration: number // number of 30-min slots
}

export interface Task {
  id: string
  title: string
  completed: boolean
  createdAt: string // ISO datetime string
}

export const CATEGORIES: { value: EventCategory; label: string; color: string }[] = [
  { value: 'scheduled', label: 'Scheduled', color: 'bg-scheduled' },
  { value: 'completed', label: 'Completed', color: 'bg-completed' },
  { value: 'class', label: 'Class', color: 'bg-class' },
  { value: 'coding', label: 'Coding/Practice', color: 'bg-coding' },
  { value: 'sleep', label: 'Sleep', color: 'bg-sleep' },
]

export const START_HOUR = 5 // 5 AM
export const HOURS_IN_VIEW = 24
export const TOTAL_SLOTS = HOURS_IN_VIEW * 2 // 48 slots (5:00 AM to 5:00 AM)

function normalizeHour(hour: number): number {
  return ((hour % 24) + 24) % 24
}

function formatHourMinute(hour24: number, minutes: number): string {
  const h = hour24 % 12 || 12
  const ampm = hour24 < 12 ? 'AM' : 'PM'
  return `${h}:${minutes.toString().padStart(2, '0')} ${ampm}`
}

export function generateTimeSlots(): string[] {
  const slots: string[] = []
  for (let slot = 0; slot < TOTAL_SLOTS; slot++) {
    const hour = normalizeHour(START_HOUR + Math.floor(slot / 2))
    const minutes = (slot % 2) * 30
    slots.push(formatHourMinute(hour, minutes))
  }
  return slots
}

export function slotToTime(slot: number): string {
  const hour = normalizeHour(START_HOUR + Math.floor(slot / 2))
  const minutes = (slot % 2) * 30
  return formatHourMinute(hour, minutes)
}

export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0]
}

export function formatDayHeader(date: Date): string {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${days[date.getDay()]} ${months[date.getMonth()]} ${date.getDate()}`
}

export function getWeekDays(startDate: Date, count: number): Date[] {
  const days: Date[] = []
  for (let i = 0; i < count; i++) {
    const date = new Date(startDate)
    date.setDate(startDate.getDate() + i)
    days.push(date)
  }
  return days
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9)
}

const STORAGE_KEY = 'time-blocker-events'
const TASKS_STORAGE_KEY = 'time-blocker-tasks'

export function loadEvents(): TimeEvent[] {
  if (typeof window === 'undefined') return []
  const stored = localStorage.getItem(STORAGE_KEY)
  if (!stored) return []
  try {
    return JSON.parse(stored)
  } catch {
    return []
  }
}

export function saveEvents(events: TimeEvent[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events))
}

export function loadTasks(): Task[] {
  if (typeof window === 'undefined') return []
  const stored = localStorage.getItem(TASKS_STORAGE_KEY)
  if (!stored) return []
  try {
    const parsed = JSON.parse(stored)
    if (!Array.isArray(parsed)) return []

    return parsed.filter((task): task is Task => (
      typeof task?.id === 'string' &&
      typeof task?.title === 'string' &&
      typeof task?.completed === 'boolean' &&
      typeof task?.createdAt === 'string'
    ))
  } catch {
    return []
  }
}

export function saveTasks(tasks: Task[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks))
}
