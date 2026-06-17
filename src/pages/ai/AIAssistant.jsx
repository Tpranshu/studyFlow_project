import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../../context/AuthContext'
import { chatService } from '../../services/database'
import { aiService } from '../../services/ai'
import toast from 'react-hot-toast'
import ReactMarkdown from 'react-markdown'
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Loader2,
  MessageCircle,
  Plus,
  Trash2,
  Download
} from 'lucide-react'

export default function AIAssistant() {
  const { user } = useAuth()
  const messagesEndRef = useRef(null)

  const [chats, setChats] = useState([])
  const [currentChatId, setCurrentChatId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [copied, setCopied] = useState(null)
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speechEnabled, setSpeechEnabled] = useState(false)

  useEffect(() => {
    if (user) loadChats()
  }, [user])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadChats = async () => {
    try {
      const chatsData = await chatService.getAll(user.id)
      setChats(chatsData)
      if (chatsData.length > 0) {
        selectChat(chatsData[0].id)
      }
    } catch (error) {
      console.error('Error loading chats:', error)
    } finally {
      setLoading(false)
    }
  }

  const selectChat = async (chatId) => {
    const chat = chats.find(c => c.id === chatId) || await chatService.getById(chatId)
    if (chat) {
      setCurrentChatId(chatId)
      setMessages(chat.messages || [])
    }
  }

  const createNewChat = async () => {
    try {
      const newChat = await chatService.create({
        user_id: user.id,
        title: `Chat ${chats.length + 1}`,
        messages: []
      })
      setChats(prev => [newChat, ...prev])
      setCurrentChatId(newChat.id)
      setMessages([])
    } catch (error) {
      console.error('Error creating chat:', error)
      toast.error('Failed to create chat')
    }
  }

  const deleteChatConfirm = async (chatId) => {
    if (window.confirm('Delete this chat?')) {
      try {
        await chatService.delete(chatId)
        setChats(prev => prev.filter(c => c.id !== chatId))
        if (currentChatId === chatId) {
          if (chats.length > 1) {
            selectChat(chats.find(c => c.id !== chatId).id)
          } else {
            setCurrentChatId(null)
            setMessages([])
          }
        }
        toast.success('Chat deleted')
      } catch (error) {
        toast.error('Failed to delete chat')
      }
    }
  }

  const sendMessage = async () => {
    if (!input.trim() || sending) return

    const userMessage = { role: 'user', content: input, timestamp: new Date().toISOString() }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setSending(true)

    try {
      // Create placeholder for AI response
      setMessages(prev => [...prev, { role: 'assistant', content: '', isTyping: true }])

      const response = await aiService.chat([...messages, userMessage].map(m => ({
        role: m.role,
        content: m.content
      })))

      // Update with actual response
      setMessages(prev => prev.map(m =>
        m.isTyping ? { role: 'assistant', content: response, timestamp: new Date().toISOString() } : m
      ))

      // Save to database
      const updatedMessages = [...messages, userMessage, { role: 'assistant', content: response }]

      if (currentChatId) {
        await chatService.update(currentChatId, { messages: updatedMessages })
      } else {
        const newChat = await chatService.create({
          user_id: user.id,
          title: input.slice(0, 30),
          messages: updatedMessages
        })
        setCurrentChatId(newChat.id)
        setChats(prev => [newChat, ...prev])
      }

      // Text-to-speech if enabled
      if (speechEnabled && 'speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(response)
        speechSynthesis.speak(utterance)
        setIsSpeaking(true)
        utterance.onend = () => setIsSpeaking(false)
      }
    } catch (error) {
      console.error('Error sending message:', error)
      setMessages(prev => prev.filter(m => !m.isTyping))
      if (error.message?.includes('API key not configured')) {
        toast.error('⚠️ AI API key missing! Add VITE_GROQ_API_KEY to your .env file.', { duration: 5000 })
      } else if (error.message?.includes('unavailable')) {
        toast.error('AI service unavailable. Check your API key and internet connection.')
      } else {
        toast.error('Failed to get AI response. Please try again.')
      }
    } finally {
      setSending(false)
    }
  }

  const copyMessage = async (content, id) => {
    await navigator.clipboard.writeText(content)
    setCopied(id)
    setTimeout(() => setCopied(null), 2000)
    toast.success('Copied!')
  }

  const startListening = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.error('Speech recognition not supported')
      return
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()

    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = 'en-US'

    recognition.onstart = () => setIsListening(true)
    recognition.onend = () => setIsListening(false)

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript
      setInput(prev => prev + ' ' + transcript)
    }

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error)
      setIsListening(false)
      toast.error('Speech recognition failed')
    }

    recognition.start()
  }

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel()
      setIsSpeaking(false)
    }
  }

  const downloadChat = () => {
    if (messages.length === 0) return

    let content = `# StudyFlow AI Chat\n\n`
    messages.forEach(m => {
      content += `**${m.role === 'user' ? 'You' : 'StudyFlow AI'}** (${new Date(m.timestamp).toLocaleString()})\n\n${m.content}\n\n---\n\n`
    })

    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `chat-${new Date().toISOString().split('T')[0]}.md`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Chat downloaded!')
  }

  if (loading) {
    return (
      <div className="h-[calc(100vh-120px)] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    )
  }

  return (
    <div className="h-[calc(100vh-120px)] flex animate-fade-in">
      {/* Sidebar - Chat History */}
      <div className="w-64 border-r border-dark-200 dark:border-dark-700 flex flex-col hidden md:flex">
        <div className="p-4 border-b border-dark-200 dark:border-dark-700">
          <button onClick={createNewChat} className="btn-primary w-full">
            <Plus className="w-5 h-5" />
            New Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {chats.map(chat => (
            <div
              key={chat.id}
              className={`flex items-center gap-2 p-3 rounded-lg cursor-pointer transition-colors ${
                currentChatId === chat.id
                  ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                  : 'hover:bg-dark-100 dark:hover:bg-dark-700'
              }`}
              onClick={() => selectChat(chat.id)}
            >
              <MessageCircle className="w-4 h-4 flex-shrink-0" />
              <span className="truncate text-sm flex-1">{chat.title}</span>
              <button
                onClick={(e) => { e.stopPropagation(); deleteChatConfirm(chat.id) }}
                className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          {chats.length === 0 && (
            <div className="text-center py-8 text-dark-500">
              <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No chats yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-dark-200 dark:border-dark-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center">
              <MessageCircle className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-semibold">StudyFlow AI Assistant</h2>
              <p className="text-xs text-dark-500">Always here to help you learn</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSpeechEnabled(!speechEnabled)}
              className={`p-2 rounded-lg transition-colors ${
                speechEnabled ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-600' : 'hover:bg-dark-100 dark:hover:bg-dark-700'
              }`}
              title={speechEnabled ? 'Disable speech' : 'Enable speech'}
            >
              {speechEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>
            <button
              onClick={downloadChat}
              className="p-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-700"
              title="Download chat"
            >
              <Download className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center mb-6">
                <MessageCircle className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Hello! I'm StudyFlow AI</h3>
              <p className="text-dark-500 max-w-md mb-8">
                I'm your personal study assistant. Ask me anything about your studies,
                concepts you're learning, or get help solving problems!
              </p>

              <div className="grid grid-cols-2 gap-3 max-w-md">
                {[
                  'Explain a concept',
                  'Solve a problem',
                  'Study tips',
                  'Quiz me'
                ].map((suggestion, i) => (
                  <button
                    key={i}
                    onClick={() => setInput(suggestion)}
                    className="p-3 rounded-xl bg-dark-50 dark:bg-dark-700 hover:bg-dark-100 dark:hover:bg-dark-600 transition-colors text-left text-sm"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[80%] rounded-2xl p-4 ${
                    message.role === 'user'
                      ? 'bg-primary-600 text-white rounded-br-none'
                      : 'bg-dark-100 dark:bg-dark-700 rounded-bl-none'
                  }`}>
                    {message.isTyping ? (
                      <div className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-current animate-bounce" style={{ animationDelay: '0s' }} />
                        <span className="w-2 h-2 rounded-full bg-current animate-bounce" style={{ animationDelay: '0.1s' }} />
                        <span className="w-2 h-2 rounded-full bg-current animate-bounce" style={{ animationDelay: '0.2s' }} />
                      </div>
                    ) : (
                      <>
                        {message.role === 'user' ? (
                          <p>{message.content}</p>
                        ) : (
                          <>
                            <ReactMarkdown
                              className="prose prose-sm dark:prose-invert max-w-none"
                              components={{
                                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                                ul: ({ children }) => <ul className="list-disc pl-4 mb-2">{children}</ul>,
                                ol: ({ children }) => <ol className="list-decimal pl-4 mb-2">{children}</ol>
                              }}
                            >
                              {message.content}
                            </ReactMarkdown>
                            <div className="flex items-center gap-2 mt-2 pt-2 border-t border-dark-200 dark:border-dark-600">
                              <button
                                onClick={() => copyMessage(message.content, index)}
                                className="p-1 rounded hover:bg-dark-200 dark:hover:bg-dark-600"
                              >
                                {copied === index ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                              </button>
                            </div>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-dark-200 dark:border-dark-700">
          <div className="flex items-end gap-3">
            <div className="flex-1 relative">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    sendMessage()
                  }
                }}
                placeholder="Type your message..."
                className="input resize-none pr-24 min-h-[48px] max-h-32"
                rows={1}
              />
              <div className="absolute right-2 bottom-2 flex items-center gap-1">
                {isSpeaking && (
                  <button onClick={stopSpeaking} className="p-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-700 text-red-500">
                    <VolumeX className="w-5 h-5" />
                  </button>
                )}
                <button
                  onClick={isListening ? undefined : startListening}
                  className={`p-2 rounded-lg transition-colors ${
                    isListening ? 'bg-red-500 text-white animate-pulse' : 'hover:bg-dark-100 dark:hover:bg-dark-700'
                  }`}
                  disabled={isListening}
                >
                  {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <button
              onClick={sendMessage}
              disabled={!input.trim() || sending}
              className="btn-primary h-12 px-6"
            >
              {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </div>
          <p className="text-xs text-dark-400 mt-2 text-center">
            Press Enter to send • Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  )
}
