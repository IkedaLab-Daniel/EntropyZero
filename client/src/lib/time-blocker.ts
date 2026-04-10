export type EventCategory = 'scheduled' | 'completed' | 'class' | 'coding'

export interface TimeEvent {
  id: string
  title: string
  category: EventCategory
  date: string // ISO date string YYYY-MM-DD
  startSlot: number // 0-38 (5:00 AM = 0, 11:30 PM = 37)
  duration: number // number of 30-min slots
}

export const CATEGORIES: { value: EventCategory; label: string; color: string }[] = [
  { value: 'scheduled', label: 'Scheduled', color: 'bg-scheduled' },
  { value: 'completed', label: 'Completed', color: 'bg-completed' },
  { value: 'class', label: 'Class', color: 'bg-class' },
  { value: 'coding', label: 'Coding/Practice', color: 'bg-coding' },
]

export const START_HOUR = 5 // 5 AM
export const END_HOUR = 24 // Midnight
export const TOTAL_SLOTS = (END_HOUR - START_HOUR) * 2 // 38 slots

export function generateTimeSlots(): string[] {
  const slots: string[] = []
  for (let hour = START_HOUR; hour < END_HOUR; hour++) {
    const h = hour % 12 || 12
    const ampm = hour < 12 ? 'AM' : 'PM'
    slots.push(`${h}:00 ${ampm}`)
    slots.push(`${h}:30 ${ampm}`)
  }
  return slots
}

export function slotToTime(slot: number): string {
  const hour = START_HOUR + Math.floor(slot / 2)
  const minutes = (slot % 2) * 30
  const h = hour % 12 || 12
  const ampm = hour < 12 ? 'AM' : 'PM'
  return `${h}:${minutes.toString().padStart(2, '0')} ${ampm}`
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
