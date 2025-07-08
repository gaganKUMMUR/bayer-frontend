import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Textarea } from '@/components/ui/textarea.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Progress } from '@/components/ui/progress.jsx'
import { Alert, AlertDescription } from '@/components/ui/alert.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Upload, Send, Bot, User, ChevronDown, ChevronUp, Copy, AlertCircle, CheckCircle, Loader2 } from 'lucide-react'
import './App.css'

function App() {
  // Task submission state
  const [taskDescription, setTaskDescription] = useState('')
  const [uploadedFile, setUploadedFile] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [taskResponse, setTaskResponse] = useState(null)
  const [thinkingSteps, setThinkingSteps] = useState([])
  const [showThinking, setShowThinking] = useState(false)
  const [taskError, setTaskError] = useState('')

  // Review agent state
  const [sessionId, setSessionId] = useState('')
  const [chatHistory, setChatHistory] = useState([])
  const [reviewInput, setReviewInput] = useState('')
  const [isReviewing, setIsReviewing] = useState(false)
  const [reviewError, setReviewError] = useState('')

  // Backend URL - configurable
  const BACKEND_URL = "https://effective-journey-x4qg59w4rjf6q9g-8000.app.github.dev"

  // Initialize session ID
  useEffect(() => {
    const storedSessionId = localStorage.getItem('ai-supervisor-session-id')
    if (storedSessionId) {
      setSessionId(storedSessionId)
    } else {
      const newSessionId = crypto.randomUUID()
      setSessionId(newSessionId)
      localStorage.setItem('ai-supervisor-session-id', newSessionId)
    }

    // Load chat history from localStorage
    const storedChatHistory = localStorage.getItem('ai-supervisor-chat-history')
    if (storedChatHistory) {
      setChatHistory(JSON.parse(storedChatHistory))
    }
  }, [])

  // Save chat history to localStorage whenever it changes
  useEffect(() => {
    if (chatHistory.length > 0) {
      localStorage.setItem('ai-supervisor-chat-history', JSON.stringify(chatHistory))
    }
  }, [chatHistory])

  // Handle file upload
  const handleFileUpload = (event) => {
    const file = event.target.files[0]
    if (file) {
      setUploadedFile(file)
    }
  }

  // Handle drag and drop
  const handleDragOver = (event) => {
    event.preventDefault()
  }

  const handleDrop = (event) => {
    event.preventDefault()
    const file = event.dataTransfer.files[0]
    if (file) {
      setUploadedFile(file)
    }
  }

  // Submit task to supervisor
  const handleTaskSubmit = async () => {
    if (!taskDescription.trim()) {
      setTaskError('Please enter a task description.')
      return
    }

    setIsSubmitting(true)
    setProgress(0)
    setTaskError('')
    setTaskResponse(null)
    setThinkingSteps([])

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 70))
      }, 200)

      const formData = new FormData()
      formData.append('content', taskDescription)
      if (uploadedFile) {
        formData.append('file', uploadedFile)
      }

      const response = await fetch(`${BACKEND_URL}/supervisor`, {
        method: 'POST',
        body: formData
      })

      clearInterval(progressInterval)
      setProgress(70)

      if (response.ok) {
        const result = await response.json()
        const messages = result?.result?.messages || []

        let finalResponse = ''
        const steps = []

        messages.forEach(msg => {
          const msgType = msg.type
          const content = msg.content || ''
          const name = msg.name || ''
          
          if (content) {
            steps.push({
              type: msgType,
              name: name || msgType.charAt(0).toUpperCase() + msgType.slice(1),
              content: content
            })
          }
          
          if (msgType === 'ai' && content.trim()) {
            finalResponse = content
          }
        })

        setTaskResponse(finalResponse)
        setThinkingSteps(steps)
        setProgress(100)
      } else {
        setTaskError('Failed to get a valid response from the server.')
      }
    } catch (error) {
      setTaskError(`Error: ${error.message}`)
    } finally {
      setIsSubmitting(false)
      setTimeout(() => setProgress(0), 2000)
    }
  }

  // Submit review
  const handleReviewSubmit = async () => {
    if (!reviewInput.trim()) {
      setReviewError('Please type something to continue.')
      return
    }

    setIsReviewing(true)
    setReviewError('')

    try {
      const response = await fetch(`${BACKEND_URL}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_input: reviewInput,
          session_id: sessionId
        })
      })

      if (response.ok) {
        const data = await response.json()
        const userMessage = { role: 'user', message: reviewInput, timestamp: new Date().toISOString() }
        const aiMessage = { role: 'ai', message: data.response || '', timestamp: new Date().toISOString() }
        
        setChatHistory(prev => [...prev, userMessage, aiMessage])
        setReviewInput('')
      } else {
        setReviewError('Failed to submit review.')
      }
    } catch (error) {
      setReviewError(`Error: ${error.message}`)
    } finally {
      setIsReviewing(false)
    }
  }

  // Copy response to clipboard
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Main Container */}
        <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
          <CardHeader className="text-center pb-6">
            <CardTitle className="text-4xl font-bold text-slate-800 flex items-center justify-center gap-3">
              <Bot className="h-10 w-10 text-blue-600" />
              AI Agent Supervisor
            </CardTitle>
            <CardDescription className="text-xl text-slate-600 mt-2">
              Intelligent Multi-Agent Processing System
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-8">
            {/* Task Submission Section */}
            <div className="space-y-6">
              <h3 className="text-2xl font-semibold text-slate-800">Submit Your Task</h3>
              
              {/* File Upload */}
              <div 
                className="border-2 border-dashed border-blue-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors cursor-pointer bg-blue-50/50"
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => document.getElementById('file-upload').click()}
              >
                <Upload className="h-12 w-12 text-blue-500 mx-auto mb-4" />
                <p className="text-lg text-slate-600 mb-2">
                  {uploadedFile ? uploadedFile.name : 'Upload a file (optional)'}
                </p>
                <p className="text-sm text-slate-500">
                  Drag and drop or click to select
                </p>
                <input
                  id="file-upload"
                  type="file"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </div>

              {/* Task Description */}
              <div className="space-y-2">
                <label className="text-lg font-medium text-slate-700">
                  Describe your task
                </label>
                <Textarea
                  placeholder="Enter a detailed description of what you'd like the AI agents to help you with..."
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  className="min-h-[120px] text-lg resize-none"
                />
              </div>

              {/* Submit Button */}
              <Button 
                onClick={handleTaskSubmit}
                disabled={isSubmitting}
                className="w-full h-12 text-lg bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Send className="h-5 w-5 mr-2" />
                    Send Task
                  </>
                )}
              </Button>

              {/* Progress Bar */}
              {isSubmitting && (
                <div className="space-y-2">
                  <Progress value={progress} className="h-2" />
                  <p className="text-sm text-slate-600 text-center">
                    {progress < 70 ? 'Sending task to AI Supervisor...' : 'Processing...'}
                  </p>
                </div>
              )}

              {/* Task Error */}
              {taskError && (
                <Alert className="border-red-200 bg-red-50">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  <AlertDescription className="text-red-700">
                    {taskError}
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* Response Display */}
            {taskResponse && (
              <div className="space-y-4">
                <Card className="bg-blue-600 text-white">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-xl flex items-center justify-between">
                      <span>AI Response</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(taskResponse)}
                        className="text-white hover:bg-blue-700"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="bg-slate-50 text-slate-800 rounded-b-lg">
                    <p className="text-lg leading-relaxed">{taskResponse}</p>
                  </CardContent>
                </Card>

                {/* Thinking Process */}
                {thinkingSteps.length > 0 && (
                  <Card>
                    <CardHeader 
                      className="cursor-pointer hover:bg-slate-50 transition-colors"
                      onClick={() => setShowThinking(!showThinking)}
                    >
                      <CardTitle className="text-lg flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          🧠 Thought Process
                          <Badge variant="secondary">{thinkingSteps.length} steps</Badge>
                        </span>
                        {showThinking ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                      </CardTitle>
                    </CardHeader>
                    {showThinking && (
                      <CardContent className="space-y-3">
                        {thinkingSteps.map((step, index) => (
                          <div key={index} className="border-l-4 border-blue-200 pl-4 py-2">
                            <p className="font-semibold text-slate-700">{step.name}</p>
                            <p className="text-slate-600">{step.content}</p>
                          </div>
                        ))}
                      </CardContent>
                    )}
                  </Card>
                )}
              </div>
            )}

            {/* Review Agent Section */}
            <div className="space-y-6 border-t pt-8">
              <h3 className="text-2xl font-semibold text-slate-800 flex items-center gap-2">
                ⭐ Review the Agent
              </h3>

              {/* Chat History */}
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {chatHistory.map((chat, index) => (
                  <div
                    key={index}
                    className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] p-4 rounded-lg ${
                        chat.role === 'user'
                          ? 'bg-blue-100 text-slate-800 rounded-br-none'
                          : 'bg-slate-100 text-slate-800 rounded-bl-none border-l-4 border-blue-500'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {chat.role === 'user' ? (
                          <User className="h-4 w-4 text-blue-600" />
                        ) : (
                          <Bot className="h-4 w-4 text-blue-600" />
                        )}
                        <span className="text-xs text-slate-500">
                          {new Date(chat.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="leading-relaxed">{chat.message}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Review Input */}
              <div className="flex gap-3">
                <Textarea
                  placeholder="Write your review or feedback..."
                  value={reviewInput}
                  onChange={(e) => setReviewInput(e.target.value)}
                  className="flex-1 min-h-[60px] resize-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleReviewSubmit()
                    }
                  }}
                />
                <Button
                  onClick={handleReviewSubmit}
                  disabled={isReviewing}
                  className="h-[60px] px-6 bg-blue-600 hover:bg-blue-700"
                >
                  {isReviewing ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Send className="h-5 w-5" />
                  )}
                </Button>
              </div>

              {/* Review Error */}
              {reviewError && (
                <Alert className="border-red-200 bg-red-50">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  <AlertDescription className="text-red-700">
                    {reviewError}
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </CardContent>
        </Card>
        {/* Agent Information */}
        <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Available Agents</CardTitle>
          <CardDescription>
            The supervisor coordinates these specialized agents based on your request
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* PDF Summarizer */}
          <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
            <h3 className="font-semibold text-blue-900">PDF Summarizer</h3>
            <p className="text-sm text-blue-700 mt-1">
              Processes and summarizes PDF documents
            </p>
          </div>

          {/* Audio Summarizer */}
          <div className="p-4 bg-green-50 rounded-xl border border-green-200">
            <h3 className="font-semibold text-green-900">Audio Summarizer</h3>
            <p className="text-sm text-green-700 mt-1">
              Analyzes and summarizes audio content
            </p>
          </div>

          {/* Email Agent */}
          <div className="p-4 bg-yellow-50 rounded-xl border border-yellow-200">
            <h3 className="font-semibold text-yellow-900">Email Agent</h3>
            <p className="text-sm text-yellow-700 mt-1">
              Sends summaries and reports via email
            </p>
          </div>

          {/* Spacer to center next row */}
          <div className="hidden md:block" />

          {/* Meeting Scheduler Agent */}
          <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-200">
            <h3 className="font-semibold text-indigo-900">Meeting Scheduler Agent</h3>
            <p className="text-sm text-indigo-700 mt-1">
              Schedules meetings for a given time; suggests an alternate time if the boss is unavailable
            </p>
          </div>

          {/* Newsletter Agent */}
          <div className="p-4 bg-rose-50 rounded-xl border border-rose-200">
            <h3 className="font-semibold text-rose-900">Newsletter Agent</h3>
            <p className="text-sm text-rose-700 mt-1">
              Sends the latest news to the requested email address
            </p>
          </div>
        </div>

        </CardContent>
      </Card>

      </div>
    </div>
  )
}

export default App

