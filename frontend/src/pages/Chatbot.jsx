import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Loader, Bot, User, Trash2 } from 'lucide-react'
import { chatAPI } from '../services/api'
import { useAuth } from '../App'
import toast from 'react-hot-toast'
import { v4 as uuid } from 'crypto'

const SESSION_KEY = 'nutriai_chat_session'

function generateSessionId() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

const SUGGESTED = [
  "What should I eat for lunch today?",
  "I'm feeling stressed, what foods help?",
  "How can I hit my protein target?",
  "Give me a healthy snack idea",
  "What's a good pre-workout meal?",
]

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} animate-slide-up`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
        isUser ? 'gradient-orange' : 'bg-gradient-to-br from-accent-purple to-accent-blue'
      }`}>
        {isUser ? <User size={14} className="text-white" /> : <Bot size={14} className="text-white" />}
      </div>
      <div className={`max-w-[78%] px-4 py-3 rounded-3xl text-sm leading-relaxed ${
        isUser
          ? 'gradient-orange text-white rounded-tr-sm'
          : 'bg-white border border-zinc-100 text-zinc-800 rounded-tl-sm shadow-card'
      }`}>
        {msg.content}
        {msg.streaming && (
          <span className="inline-block w-1 h-4 bg-current ml-0.5 animate-pulse-soft align-middle" />
        )}
      </div>
    </div>
  )
}

export default function Chatbot() {
  const { user } = useAuth()
  const [sessionId] = useState(() => localStorage.getItem(SESSION_KEY) || generateSessionId())
  const [messages, setMessages] = useState([{
    role: 'assistant',
    content: `Hi ${user?.full_name?.split(' ')[0] || 'there'}! 👋 I'm NutriAI, your personal nutrition coach. I know your goals and today's data — ask me anything about what to eat, nutrition tips, or how to reach your targets!`,
  }])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const bottomRef = useRef()
  const inputRef = useRef()

  useEffect(() => {
    localStorage.setItem(SESSION_KEY, sessionId)
  }, [sessionId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = useCallback(async (text) => {
    const userMsg = text || input.trim()
    if (!userMsg || streaming) return
    setInput('')

    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setStreaming(true)

    // Add streaming placeholder
    setMessages(prev => [...prev, { role: 'assistant', content: '', streaming: true }])

    const history = messages
      .filter(m => !m.streaming)
      .slice(-18)
      .map(m => ({ role: m.role, content: m.content }))

    try {
      await chatAPI.streamMessage(
        { message: userMsg, session_id: sessionId, history },
        (chunk) => {
          setMessages(prev => {
            const updated = [...prev]
            const last = updated[updated.length - 1]
            if (last.streaming) {
              updated[updated.length - 1] = { ...last, content: last.content + chunk }
            }
            return updated
          })
        },
        () => {
          setMessages(prev => {
            const updated = [...prev]
            const last = updated[updated.length - 1]
            if (last.streaming) {
              updated[updated.length - 1] = { ...last, streaming: false }
            }
            return updated
          })
          setStreaming(false)
        }
      )
    } catch (err) {
      setMessages(prev => prev.filter(m => !m.streaming))
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I'm having trouble connecting right now. Please try again in a moment.",
      }])
      setStreaming(false)
      toast.error('Chat connection failed')
    }
  }, [input, streaming, messages, sessionId])

  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      content: `Chat cleared! I'm ready to help. What's on your mind?`,
    }])
  }

  return (
    <div className="flex flex-col h-dvh max-w-md mx-auto">
      {/* Header */}
      <div className="px-5 pt-4 pb-3 bg-white border-b border-zinc-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-accent-purple to-accent-blue rounded-2xl flex items-center justify-center">
            <Bot size={20} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-zinc-900 text-base">NutriAI Chat</h1>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 bg-accent-green rounded-full" />
              <p className="text-xs text-zinc-400">Mood-aware · Always available</p>
            </div>
          </div>
        </div>
        <button onClick={clearChat} className="text-zinc-400 hover:text-zinc-600 p-2">
          <Trash2 size={16} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-2">
        {messages.map((msg, i) => (
          <Message key={i} msg={msg} />
        ))}

        {/* Suggested questions (only at start) */}
        {messages.length === 1 && (
          <div className="space-y-2 animate-fade-in">
            <p className="text-xs text-zinc-400 font-medium px-1">Suggested questions</p>
            {SUGGESTED.map((s, i) => (
              <button
                key={i}
                onClick={() => sendMessage(s)}
                className="w-full text-left text-sm bg-white border border-zinc-100 rounded-2xl px-4 py-2.5 text-zinc-600 hover:border-primary-200 hover:bg-primary-50 hover:text-primary-600 transition-all duration-150 shadow-sm"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 bg-white border-t border-zinc-100 safe-bottom">
        <div className="flex gap-2 items-end">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage()
                }
              }}
              placeholder="Ask about nutrition, food, or your goals..."
              rows={1}
              className="w-full bg-surface-100 border border-zinc-200 rounded-2xl px-4 py-3 text-sm text-zinc-900 placeholder-zinc-400 resize-none focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent max-h-32 overflow-y-auto"
              style={{ minHeight: '48px' }}
            />
          </div>
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || streaming}
            className="w-12 h-12 gradient-orange rounded-2xl flex items-center justify-center flex-shrink-0 disabled:opacity-40 transition-all hover:shadow-glow-orange"
          >
            {streaming ? <Loader size={18} className="text-white animate-spin" /> : <Send size={18} className="text-white" />}
          </button>
        </div>
        <p className="text-center text-[10px] text-zinc-300 mt-2">Powered by Claude Opus 4.6</p>
      </div>
    </div>
  )
}
