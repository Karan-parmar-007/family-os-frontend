import { useEffect, useRef, useState } from 'react'
import { useLocation } from '@tanstack/react-router'
import { RotateCcwIcon, SendIcon, XIcon } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { useFamilies } from '#/hooks/api/use-families'
import { useScope } from '#/hooks/use-scope'
import { cn } from '#/lib/utils'
import { useAssistant } from './assistant-store'

/**
 * The model answers in light markdown. Show its bold as bold and its list
 * dashes as bullets; everything else stays plain text (never raw HTML).
 */
function Reply({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((line, lineIndex) => {
        const bullet = /^\s*[-*]\s+/.test(line)
        const body = line.replace(/^\s*[-*]\s+/, '').replace(/^#+\s*/, '')
        const parts = body.split(/\*\*(.+?)\*\*/g)
        return (
          <span key={lineIndex} className={cn('block min-h-[0.5em]', bullet && 'relative pl-3.5')}>
            {bullet && <span aria-hidden className="absolute left-0">•</span>}
            {parts.map((part, index) =>
              index % 2 === 1 ? <strong key={index} className="font-semibold">{part}</strong> : part,
            )}
          </span>
        )
      })}
    </>
  )
}

const STARTERS = [
  'What did I spend this month?',
  'What did the family spend on groceries?',
  'Which debts are overdue?',
]

/**
 * The in-app assistant. It sits beside the page so the rest of the screen
 * stays usable, and it keeps its conversation while you move between pages.
 */
export function AssistantPanel({ familyId }: { familyId?: string }) {
  const { open, setOpen, messages, pending, ask, reset } = useAssistant()
  const { pathname } = useLocation()
  const { scope } = useScope()
  const { data: families } = useFamilies()
  const [text, setText] = useState('')
  const endRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const workspace =
    !familyId || pathname.startsWith('/personal') || scope.kind === 'personal' ? 'PERSONAL' : 'FAMILY'
  const family = familyId ? families?.items.find((item) => item.id === familyId) : undefined
  const workspaceLine =
    workspace === 'FAMILY' ? `Answers for ${family?.name ?? 'this family'}` : 'Answers for your own money'

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages, pending, open])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  function close() {
    setOpen(false)
    document.getElementById('assistant-toggle')?.focus()
  }

  async function send(content: string) {
    const question = content.trim()
    if (!question || pending) return
    setText('')
    await ask(question, {
      workspace,
      familyId: workspace === 'FAMILY' ? familyId : undefined,
      page: pathname,
    })
  }

  if (!open) return null

  return (
    <aside
      id="assistant-panel"
      aria-label="Assistant"
      onKeyDown={(event) => {
        if (event.key === 'Escape') close()
      }}
      className="fixed inset-x-0 bottom-[calc(var(--shell-tabs)+env(safe-area-inset-bottom))] z-[60] flex h-[min(60dvh,32rem)] flex-col rounded-t-[12px] border-t border-border bg-card shadow-xl sm:inset-x-auto sm:right-0 sm:top-[var(--shell-bar)] sm:bottom-[var(--shell-tabs)] sm:h-auto sm:w-[24rem] sm:rounded-none sm:border-l sm:border-t-0 lg:top-0 lg:bottom-0"
    >
      <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">Ask Family OS</h2>
          <p className="truncate text-sm text-muted-foreground">{workspaceLine}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Start a new chat"
            onClick={reset}
            className="size-10 text-muted-foreground"
          >
            <RotateCcwIcon className="size-4" aria-hidden />
          </Button>
          <button
            type="button"
            className="flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            aria-label="Close assistant"
            onClick={close}
          >
            <XIcon className="size-5" aria-hidden />
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Ask about balances, debts or a payment. It can also record income, expenses and
              debts in this workspace.
            </p>
            <ul className="space-y-2">
              {STARTERS.map((starter) => (
                <li key={starter}>
                  <button
                    type="button"
                    onClick={() => void send(starter)}
                    className="w-full rounded-[8px] border border-border bg-cotton px-3 py-2.5 text-left text-sm text-foreground transition-colors duration-150 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    {starter}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={cn('flex', message.role === 'user' ? 'justify-end' : 'justify-start')}
          >
            <div
              className={cn(
                'max-w-[85%] rounded-[12px] px-3 py-2 text-sm',
                message.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-foreground',
                message.failed && 'border border-destructive/40 bg-cotton text-destructive',
              )}
            >
              {message.role === 'assistant' && !message.failed ? (
                <Reply text={message.content} />
              ) : (
                message.content
              )}
            </div>
          </div>
        ))}
        {pending && (
          <div className="flex justify-start">
            <p className="rounded-[12px] bg-secondary px-3 py-2 text-sm text-muted-foreground">
              Working on it
            </p>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          void send(text)
        }}
        className="flex gap-2 border-t border-border p-3"
      >
        <Input
          ref={inputRef}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Ask or tell it what to record"
          aria-label="Message"
          disabled={pending}
          autoComplete="off"
        />
        <Button type="submit" size="icon" className="size-10 shrink-0" disabled={pending || !text.trim()} aria-label="Send">
          <SendIcon className="size-4" aria-hidden />
        </Button>
      </form>
    </aside>
  )
}
