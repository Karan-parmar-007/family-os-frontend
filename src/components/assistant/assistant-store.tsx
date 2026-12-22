import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '#/lib/api/client'

export interface Turn {
  role: 'user' | 'assistant'
  content: string
  failed?: boolean
}

export interface AssistantContextBody {
  workspace: 'FAMILY' | 'PERSONAL'
  familyId?: string
  page?: string
}

interface AssistantState {
  open: boolean
  setOpen: (open: boolean) => void
  toggle: () => void
  messages: Turn[]
  pending: boolean
  ask: (content: string, context: AssistantContextBody) => Promise<void>
  reset: () => void
}

const AssistantContext = createContext<AssistantState | null>(null)

export function AssistantProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Turn[]>([])
  const [pending, setPending] = useState(false)

  const toggle = useCallback(() => setOpen((value) => !value), [])

  const reset = useCallback(() => {
    setMessages([])
  }, [])

  const ask = useCallback(
    async (content: string, context: AssistantContextBody) => {
      const question = content.trim()
      if (!question || pending) return
      const next: Turn[] = [...messages, { role: 'user', content: question }]
      setMessages(next)
      setPending(true)
      try {
        const res = await apiFetch<{ reply: string }>('/api/familyos/assistant/chat', {
          method: 'POST',
          json: {
            messages: next.map(({ role, content: body }) => ({ role, content: body })),
            context,
          },
        })
        setMessages([...next, { role: 'assistant', content: res.reply || 'No reply.' }])
        void qc.invalidateQueries()
      } catch (err) {
        const message = err instanceof Error ? err.message : 'The assistant could not answer.'
        setMessages([...next, { role: 'assistant', content: message, failed: true }])
      } finally {
        setPending(false)
      }
    },
    [messages, pending, qc],
  )

  const value = useMemo(
    () => ({ open, setOpen, toggle, messages, pending, ask, reset }),
    [open, toggle, messages, pending, ask, reset],
  )

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>
}

export function useAssistant() {
  const value = useContext(AssistantContext)
  if (!value) throw new Error('useAssistant must be used inside AssistantProvider')
  return value
}
