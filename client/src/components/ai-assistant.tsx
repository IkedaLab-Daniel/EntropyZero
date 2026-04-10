import { useState, useCallback } from 'react'
import { Sparkles, Send, Lightbulb, BarChart3, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { TimeEvent, CATEGORIES, generateId } from '@/lib/time-blocker'

const API_BASE = 'http://localhost:8000'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  action?: 'create_event' | 'conflict'
  event?: TimeEvent
  alternatives?: { label: string; slot: number }[]
}

interface Suggestion {
  title: string
  suggestedTime: string
  category: TimeEvent['category']
  reason: string
  slot: number
  date: string
  duration: number
}

interface WeeklyReview {
  completionRate: number
  highlights: string[]
  improvements: string[]
  summary: string
}

interface AIAssistantProps {
  events: TimeEvent[]
  onAddEvent: (event: TimeEvent) => void
}

export function AIAssistant({ events, onAddEvent }: AIAssistantProps) {
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('chat')
  
  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  
  // Suggestions state
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [suggestionsLoading, setSuggestionsLoading] = useState(false)
  
  // Review state
  const [review, setReview] = useState<WeeklyReview | null>(null)
  const [reviewLoading, setReviewLoading] = useState(false)
  const [animatedRate, setAnimatedRate] = useState(0)
  
  // Error state
  const [backendOffline, setBackendOffline] = useState(false)

  const getCurrentWeekEvents = useCallback(() => {
    const now = new Date()
    const startOfWeek = new Date(now)
    startOfWeek.setDate(now.getDate() - now.getDay())
    startOfWeek.setHours(0, 0, 0, 0)
    
    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(startOfWeek.getDate() + 7)
    
    return events.filter(e => {
      const eventDate = new Date(e.date)
      return eventDate >= startOfWeek && eventDate < endOfWeek
    })
  }, [events])

  const getLast7DaysEvents = useCallback(() => {
    const now = new Date()
    const weekAgo = new Date(now)
    weekAgo.setDate(now.getDate() - 7)
    
    return events.filter(e => {
      const eventDate = new Date(e.date)
      return eventDate >= weekAgo && eventDate <= now
    })
  }, [events])

  const handleApiError = useCallback(() => {
    setBackendOffline(true)
  }, [])

  const handleChatSubmit = useCallback(async () => {
    if (!chatInput.trim() || chatLoading) return
    
    const userMessage: ChatMessage = { role: 'user', content: chatInput }
    setMessages(prev => [...prev, userMessage])
    setChatInput('')
    setChatLoading(true)
    setBackendOffline(false)

    try {
      const response = await fetch(`${API_BASE}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: chatInput,
          events: getCurrentWeekEvents()
        })
      })

      if (!response.ok) throw new Error('API error')
      
      const data = await response.json()
      
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: data.message,
        action: data.action,
        event: data.event,
        alternatives: data.alternatives
      }
      
      setMessages(prev => [...prev, assistantMessage])
      
      if (data.action === 'create_event' && data.event) {
        const newEvent: TimeEvent = {
          ...data.event,
          id: generateId()
        }
        onAddEvent(newEvent)
      }
    } catch {
      handleApiError()
    } finally {
      setChatLoading(false)
    }
  }, [chatInput, chatLoading, getCurrentWeekEvents, onAddEvent, handleApiError])

  const handleAlternativeClick = useCallback((alt: { label: string; slot: number }) => {
    setChatInput(`Schedule at ${alt.label}`)
  }, [])

  const handleSuggestWeek = useCallback(async () => {
    setSuggestionsLoading(true)
    setBackendOffline(false)
    
    try {
      const response = await fetch(`${API_BASE}/ai/suggest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events: getLast7DaysEvents() })
      })

      if (!response.ok) throw new Error('API error')
      
      const data = await response.json()
      setSuggestions(data.suggestions || [])
    } catch {
      handleApiError()
    } finally {
      setSuggestionsLoading(false)
    }
  }, [getLast7DaysEvents, handleApiError])

  const handleAddSuggestion = useCallback((suggestion: Suggestion) => {
    const newEvent: TimeEvent = {
      id: generateId(),
      title: suggestion.title,
      category: suggestion.category,
      date: suggestion.date,
      startSlot: suggestion.slot,
      duration: suggestion.duration
    }
    onAddEvent(newEvent)
    setSuggestions(prev => prev.filter(s => s !== suggestion))
  }, [onAddEvent])

  const handleReviewWeek = useCallback(async () => {
    setReviewLoading(true)
    setBackendOffline(false)
    setAnimatedRate(0)
    
    try {
      const response = await fetch(`${API_BASE}/ai/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events: getCurrentWeekEvents() })
      })

      if (!response.ok) throw new Error('API error')
      
      const data = await response.json()
      setReview(data)
      
      // Animate completion rate
      const targetRate = data.completionRate || 0
      let current = 0
      const step = targetRate / 30
      const interval = setInterval(() => {
        current += step
        if (current >= targetRate) {
          setAnimatedRate(targetRate)
          clearInterval(interval)
        } else {
          setAnimatedRate(Math.round(current))
        }
      }, 20)
    } catch {
      handleApiError()
    } finally {
      setReviewLoading(false)
    }
  }, [getCurrentWeekEvents, handleApiError])

  const getCategoryColor = (category: TimeEvent['category']) => {
    return CATEGORIES.find(c => c.value === category)?.color || 'bg-muted'
  }

  return (
    <>
      {/* Floating button */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            size="icon"
            className="fixed bottom-4 right-4 h-12 w-12 rounded-full shadow-lg z-50"
          >
            <Sparkles className="h-5 w-5" />
            <span className="sr-only">Open AI Assistant</span>
          </Button>
        </SheetTrigger>
        
        <SheetContent 
          side="right" 
          className="w-[380px] p-0 flex flex-col"
        >
          <SheetHeader className="px-4 py-3 border-b border-border">
            <SheetTitle className="text-sm font-semibold flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              AI Assistant
            </SheetTitle>
          </SheetHeader>

          {backendOffline && (
            <div className="px-4 py-2 bg-muted/50 border-b border-border">
              <p className="text-xs text-muted-foreground">
                AI backend offline — start the FastAPI server
              </p>
            </div>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
            <TabsList className="w-full justify-start rounded-none border-b border-border bg-transparent px-4 h-10">
              <TabsTrigger value="chat" className="text-xs data-[state=active]:bg-secondary">
                Chat
              </TabsTrigger>
              <TabsTrigger value="suggestions" className="text-xs data-[state=active]:bg-secondary">
                Suggestions
              </TabsTrigger>
              <TabsTrigger value="review" className="text-xs data-[state=active]:bg-secondary">
                Review
              </TabsTrigger>
            </TabsList>

            {/* Chat Tab */}
            <TabsContent value="chat" className="flex-1 flex flex-col m-0 p-0">
              <ScrollArea className="flex-1 px-4 py-3">
                <div className="space-y-3">
                  {messages.length === 0 && !chatLoading && (
                    <p className="text-xs text-muted-foreground text-center py-8">
                      Ask me to schedule events or manage your calendar
                    </p>
                  )}
                  
                  {messages.map((msg, i) => (
                    <div
                      key={i}
                      className={cn(
                        'max-w-[85%] rounded-lg px-3 py-2 text-xs',
                        msg.role === 'user'
                          ? 'ml-auto bg-primary text-primary-foreground'
                          : 'bg-secondary text-secondary-foreground'
                      )}
                    >
                      <p>{msg.content}</p>
                      
                      {msg.action === 'conflict' && msg.alternatives && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {msg.alternatives.map((alt, j) => (
                            <button
                              key={j}
                              onClick={() => handleAlternativeClick(alt)}
                              className="px-2 py-0.5 bg-background/50 rounded text-[10px] hover:bg-background transition-colors"
                            >
                              {alt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  
                  {chatLoading && (
                    <div className="max-w-[85%] space-y-2">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  )}
                </div>
              </ScrollArea>
              
              <div className="p-3 border-t border-border">
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleChatSubmit()
                  }}
                  className="flex gap-2"
                >
                  <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Add deep work 6-8am, suggest my morning..."
                    className="flex-1 h-8 text-xs"
                    disabled={chatLoading}
                  />
                  <Button type="submit" size="icon" className="h-8 w-8" disabled={chatLoading || !chatInput.trim()}>
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </form>
              </div>
            </TabsContent>

            {/* Suggestions Tab */}
            <TabsContent value="suggestions" className="flex-1 flex flex-col m-0 p-0">
              <div className="p-4 border-b border-border">
                <Button
                  onClick={handleSuggestWeek}
                  disabled={suggestionsLoading}
                  className="w-full h-8 text-xs"
                >
                  <Lightbulb className="h-3.5 w-3.5 mr-1.5" />
                  Suggest my week
                </Button>
              </div>
              
              <ScrollArea className="flex-1 px-4 py-3">
                {suggestionsLoading && (
                  <div className="space-y-3">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="p-3 border border-border rounded-lg space-y-2">
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-3 w-1/2" />
                        <Skeleton className="h-3 w-full" />
                      </div>
                    ))}
                  </div>
                )}
                
                {!suggestionsLoading && suggestions.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-8">
                    Click the button above to get AI-powered suggestions
                  </p>
                )}
                
                <div className="space-y-3">
                  {suggestions.map((suggestion, i) => (
                    <div key={i} className="p-3 border border-border rounded-lg space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={cn('w-2 h-2 rounded-full', getCategoryColor(suggestion.category))} />
                          <span className="text-xs font-medium">{suggestion.title}</span>
                        </div>
                      </div>
                      <p className="text-[10px] text-muted-foreground">{suggestion.suggestedTime}</p>
                      <p className="text-[10px] text-muted-foreground italic">{suggestion.reason}</p>
                      <Button
                        onClick={() => handleAddSuggestion(suggestion)}
                        variant="secondary"
                        size="sm"
                        className="w-full h-7 text-[10px]"
                      >
                        Add to calendar
                      </Button>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>

            {/* Review Tab */}
            <TabsContent value="review" className="flex-1 flex flex-col m-0 p-0">
              <div className="p-4 border-b border-border">
                <Button
                  onClick={handleReviewWeek}
                  disabled={reviewLoading}
                  className="w-full h-8 text-xs"
                >
                  <BarChart3 className="h-3.5 w-3.5 mr-1.5" />
                  Review this week
                </Button>
              </div>
              
              <ScrollArea className="flex-1 px-4 py-3">
                {reviewLoading && (
                  <div className="space-y-4">
                    <div className="flex justify-center">
                      <Skeleton className="h-20 w-20 rounded-full" />
                    </div>
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                )}
                
                {!reviewLoading && !review && (
                  <p className="text-xs text-muted-foreground text-center py-8">
                    Click the button above to get your weekly review
                  </p>
                )}
                
                {review && !reviewLoading && (
                  <div className="space-y-4">
                    {/* Completion Rate */}
                    <div className="flex flex-col items-center py-4">
                      <div className="relative h-24 w-24 rounded-full border-4 border-secondary flex items-center justify-center">
                        <span className="text-2xl font-bold">{animatedRate}%</span>
                      </div>
                      <span className="text-xs text-muted-foreground mt-2">Completion Rate</span>
                    </div>
                    
                    {/* Highlights */}
                    {review.highlights.length > 0 && (
                      <div>
                        <h4 className="text-xs font-medium text-completed mb-2">Highlights</h4>
                        <ul className="space-y-1">
                          {review.highlights.map((item, i) => (
                            <li key={i} className="text-[10px] text-muted-foreground flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-completed mt-1 flex-shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {/* Improvements */}
                    {review.improvements.length > 0 && (
                      <div>
                        <h4 className="text-xs font-medium text-class mb-2">Areas to Improve</h4>
                        <ul className="space-y-1">
                          {review.improvements.map((item, i) => (
                            <li key={i} className="text-[10px] text-muted-foreground flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-class mt-1 flex-shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {/* Summary */}
                    {review.summary && (
                      <div>
                        <h4 className="text-xs font-medium mb-2">Summary</h4>
                        <p className="text-[10px] text-muted-foreground leading-relaxed">
                          {review.summary}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>
    </>
  )
}
