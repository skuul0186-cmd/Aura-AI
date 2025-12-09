import React, { useState, useRef, useEffect } from 'react';
import { Message, Role, Attachment, ExpertOpinion, ChatSession, ExpertProfile } from './types';
import { recruitExperts, fetchExpertOpinion, fetchModeratorSynthesis, generateImage, chatDirectly } from './services/geminiService';
import { ChatMessage } from './components/ChatMessage';
import { CouncilVisualization } from './components/CouncilVisualization';
import { IconSend, IconPlus, IconMenu, IconImage, IconX, IconTrash, IconLoader, IconSidebarLeft, IconSidebarRight, IconAlertOctagon, IconFileGeneric, IconChevronDown, DynamicIcon, IconEdit, IconCheck, IconSettings } from './components/Icons';
import { SUGGESTED_PROMPTS } from './constants';

// Fallback constant for initial state if needed
const FALLBACK_EXPERTS: ExpertProfile[] = [
  { id: '1', name: 'Analyst', role: 'Logic', color: 'text-blue-400', bgColor: 'bg-blue-500/10', icon: 'Brain', systemInstruction: '' },
  { id: '2', name: 'Auditor', role: 'Safety', color: 'text-orange-400', bgColor: 'bg-orange-500/10', icon: 'Shield', systemInstruction: '' },
  { id: '3', name: 'Visionary', role: 'Creative', color: 'text-purple-400', bgColor: 'bg-purple-500/10', icon: 'Sparkles', systemInstruction: '' },
];

const WELCOME_MSG: Message = {
  id: 'welcome',
  role: Role.MODEL,
  text: "I am Aura. I can chat with you directly, or convene a council of specialized AI agents to solve complex problems or create stunning imagery.",
  timestamp: Date.now()
};

type DeliberationStatus = { [key: string]: 'idle' | 'thinking' | 'done' };
type ImageSize = '1K' | '2K' | '4K';

function App() {
  // Chat State
  const [messages, setMessages] = useState<Message[]>([WELCOME_MSG]);
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<Attachment | undefined>(undefined);
  const [imageSize, setImageSize] = useState<ImageSize>('1K');
  const [showImageSettings, setShowImageSettings] = useState(false);
  
  // Rotating Suggestions State
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const [isTransitioningSuggestions, setIsTransitioningSuggestions] = useState(false);
  
  // File Upload State
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  
  // Session State
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editedTitle, setEditedTitle] = useState('');

  // UI State
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(260); // Slightly narrower default
  const [isResizing, setIsResizing] = useState(false);
  const [isDraggingOverApp, setIsDraggingOverApp] = useState(false);

  // Process State
  const [isRecruiting, setIsRecruiting] = useState(false);
  const [activeExperts, setActiveExperts] = useState<ExpertProfile[]>(FALLBACK_EXPERTS);
  const [isDeliberating, setIsDeliberating] = useState(false);
  const [deliberationStatus, setDeliberationStatus] = useState<DeliberationStatus>({});
  const [currentOpinions, setCurrentOpinions] = useState<ExpertOpinion[]>([]);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  // New state for direct chat typing
  const [isDirectChatting, setIsDirectChatting] = useState(false);
  
  // UI Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editTitleInputRef = useRef<HTMLInputElement>(null);

  // Load sessions from local storage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('nexus_sessions');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setSessions(parsed.sort((a, b) => b.createdAt - a.createdAt));
        }
      }
    } catch (e) { console.error("History load error", e); }
  }, []);

  // Save sessions to local storage whenever sessions state changes
  useEffect(() => {
    if (sessions.length > 0) {
        localStorage.setItem('nexus_sessions', JSON.stringify(sessions));
    }
  }, [sessions]);

  // Sidebar Resizing Logic
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      const newWidth = Math.min(Math.max(e.clientX, 200), 400);
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.body.style.cursor = 'default';
      document.body.style.userSelect = 'auto';
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  // Suggestion Rotation Logic
  useEffect(() => {
    const interval = setInterval(() => {
        setIsTransitioningSuggestions(true);
        setTimeout(() => {
            setSuggestionIndex((prev) => (prev + 1) % Math.ceil(SUGGESTED_PROMPTS.length / 4));
            setIsTransitioningSuggestions(false);
        }, 300); // Wait for fade out
    }, 20000); // 20 seconds

    return () => clearInterval(interval);
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  // Focus edit input when it appears
  useEffect(() => {
    if (editingSessionId && editTitleInputRef.current) {
        editTitleInputRef.current.focus();
    }
  }, [editingSessionId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isRecruiting, isDeliberating, isSynthesizing, isGeneratingImage, isDirectChatting]);

  // --- Session Management ---

  const handleNewSession = () => {
    setMessages([WELCOME_MSG]);
    setCurrentSessionId(null);
    setInput('');
    setAttachment(undefined);
    resetProcessState();
    if (window.innerWidth < 768) setIsMobileMenuOpen(false);
  };

  const handleLoadSession = (session: ChatSession) => {
    // If editing, don't load
    if (editingSessionId) return;
    setMessages(session.messages);
    setCurrentSessionId(session.id);
    resetProcessState();
    if (window.innerWidth < 768) setIsMobileMenuOpen(false);
  };

  const handleEditTitleStart = (e: React.MouseEvent, session: ChatSession) => {
      e.stopPropagation();
      setEditingSessionId(session.id);
      setEditedTitle(session.title);
  };

  const handleEditTitleSave = () => {
      if (editingSessionId) {
          const updatedSessions = sessions.map(s => 
              s.id === editingSessionId ? { ...s, title: editedTitle.trim() || 'Untitled' } : s
          );
          setSessions(updatedSessions);
          setEditingSessionId(null);
      }
  };

  const handleEditTitleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') handleEditTitleSave();
      if (e.key === 'Escape') setEditingSessionId(null);
  };

  const resetProcessState = () => {
      setIsRecruiting(false);
      setIsDeliberating(false);
      setIsSynthesizing(false);
      setIsGeneratingImage(false);
      setIsDirectChatting(false);
      setAttachment(undefined);
      setInput('');
      setFileError(null);
      setIsProcessingFile(false);
  };

  const handleDeleteSession = (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    const updatedSessions = sessions.filter(s => s.id !== sessionId);
    setSessions(updatedSessions);
    if (currentSessionId === sessionId) handleNewSession();
    if (updatedSessions.length === 0) localStorage.removeItem('nexus_sessions');
  };

  const handleClearAllHistory = () => {
      if (confirm("Are you sure you want to delete all chat history? This cannot be undone.")) {
          setSessions([]);
          localStorage.removeItem('nexus_sessions');
          handleNewSession();
      }
  };

  // --- Core Logic ---

  const handleSend = async (textOverride?: string) => {
    const textToSend = textOverride || input;
    if ((!textToSend.trim() && !attachment) || isDeliberating || isRecruiting || isProcessingFile || isDirectChatting) return;

    const currentInput = textToSend;
    const currentAttachment = attachment;
    
    setInput('');
    setAttachment(undefined);
    setFileError(null);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    const userMsg: Message = {
      id: Date.now().toString(),
      role: Role.USER,
      text: currentInput,
      timestamp: Date.now(),
      attachment: currentAttachment
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    updateSession(updatedMessages, currentInput);

    try {
        // PHASE 1: RECRUITMENT & ROUTING
        setIsRecruiting(true);
        // recruitExperts now returns intent as well
        const recruitmentResult = await recruitExperts(currentInput, !!currentAttachment);
        
        if (!recruitmentResult.shouldUseCouncil) {
             // --- DIRECT CHAT PATH ---
             setIsRecruiting(false);
             setIsDirectChatting(true);
             
             const directReply = await chatDirectly(updatedMessages, currentInput, currentAttachment);
             
             const modelMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: Role.MODEL,
                text: directReply,
                timestamp: Date.now()
             };
             
             const finalMessages = [...updatedMessages, modelMsg];
             setMessages(finalMessages);
             updateSession(finalMessages, currentInput);
             setIsDirectChatting(false);
             
        } else {
            // --- COUNCIL PATH ---
            const recruitedExperts = recruitmentResult.experts;
            const isImageTask = recruitmentResult.isImageGeneration;
            
            setActiveExperts(recruitedExperts);
            setIsRecruiting(false);

            // PHASE 2: DELIBERATION
            setIsDeliberating(true);
            const initialStatus: DeliberationStatus = {};
            recruitedExperts.forEach(e => initialStatus[e.id] = 'thinking');
            setDeliberationStatus(initialStatus);
            setCurrentOpinions([]);

            const expertPromises = recruitedExperts.map(async (expert) => {
                try {
                    const opinion = await fetchExpertOpinion(currentInput, expert, currentAttachment, isImageTask);
                    setCurrentOpinions(prev => [...prev, opinion]);
                    setDeliberationStatus(prev => ({ ...prev, [expert.id]: 'done' }));
                    return opinion;
                } catch (e) {
                    console.error(e);
                    const errOp: ExpertOpinion = { expertId: expert.id, thoughtProcess: 'Error', fullReasoning: 'Failed to connect.', conclusion: 'Error' };
                    setCurrentOpinions(prev => [...prev, errOp]);
                    setDeliberationStatus(prev => ({ ...prev, [expert.id]: 'done' }));
                    return errOp;
                }
            });

            const allOpinions = await Promise.all(expertPromises);

            // PHASE 3: SYNTHESIS
            setIsSynthesizing(true);
            const synthesisResult = await fetchModeratorSynthesis(currentInput, allOpinions, recruitedExperts, currentAttachment, isImageTask);
            
            setIsSynthesizing(false);

            if (isImageTask) {
                // PHASE 4: IMAGE GENERATION
                setIsGeneratingImage(true);
                try {
                    const imageResult = await generateImage(synthesisResult, imageSize);
                    
                    const modelMsg: Message = {
                        id: (Date.now() + 1).toString(),
                        role: Role.MODEL,
                        text: `**Generated Image Prompt:** ${synthesisResult}`,
                        timestamp: Date.now(),
                        attachment: {
                            mimeType: imageResult.mimeType,
                            data: imageResult.data,
                            fileName: `generated-${Date.now()}.png`
                        },
                        councilData: {
                            experts: recruitedExperts, 
                            opinions: allOpinions,
                            consensusDuration: 0 
                        },
                        isImageResult: true
                    };
                    
                    const finalMessages = [...updatedMessages, modelMsg];
                    setMessages(finalMessages);
                    updateSession(finalMessages, currentInput);
                    
                } catch (imgError) {
                    console.error(imgError);
                    throw new Error("Failed to generate image.");
                } finally {
                    setIsGeneratingImage(false);
                }

            } else {
                // Standard Text Response (Council)
                const modelMsg: Message = {
                    id: (Date.now() + 1).toString(),
                    role: Role.MODEL,
                    text: synthesisResult,
                    timestamp: Date.now(),
                    councilData: {
                        experts: recruitedExperts, 
                        opinions: allOpinions,
                        consensusDuration: 0 
                    }
                };
        
                const finalMessages = [...updatedMessages, modelMsg];
                setMessages(finalMessages);
                updateSession(finalMessages, currentInput);
            }
        }

    } catch (error) {
        console.error(error);
        const errorMsg: Message = {
            id: (Date.now() + 1).toString(),
            role: Role.MODEL,
            text: "System Failure: The Aura Core could not complete the request.",
            timestamp: Date.now()
        };
        const messagesWithError = [...updatedMessages, errorMsg];
        setMessages(messagesWithError);
        updateSession(messagesWithError, currentInput);
        setIsGeneratingImage(false);
    } finally {
        // Keep message history but reset operational flags
        setIsRecruiting(false);
        setIsDeliberating(false);
        setIsSynthesizing(false);
        setIsDirectChatting(false);
        setAttachment(undefined);
    }
  };

  const updateSession = (msgs: Message[], lastInput: string) => {
    let activeSessionId = currentSessionId;
    let updatedSessions = [...sessions];

    if (!activeSessionId) {
      activeSessionId = Date.now().toString();
      const newSession: ChatSession = {
        id: activeSessionId,
        title: lastInput.slice(0, 30) + (lastInput.length > 30 ? '...' : '') || 'New Discussion',
        messages: msgs,
        createdAt: Date.now()
      };
      updatedSessions = [newSession, ...updatedSessions];
      setCurrentSessionId(activeSessionId);
    } else {
      updatedSessions = updatedSessions.map(s => 
        s.id === activeSessionId ? { ...s, messages: msgs } : s
      );
    }
    setSessions(updatedSessions);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // --- Global Drag & Drop Handlers ---

  const handleGlobalDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDraggingOverApp) setIsDraggingOverApp(true);
  };

  const handleGlobalDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    // Only set false if leaving the window (relatedTarget is null)
    if (!e.relatedTarget) {
        setIsDraggingOverApp(false);
    }
  };

  const handleGlobalDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOverApp(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const processFile = (file: File) => {
    setIsProcessingFile(true);
    setFileError(null);
    const reader = new FileReader();
    
    reader.onload = (evt) => {
      try {
        const base64 = (evt.target?.result as string).split(',')[1];
        setAttachment({
          mimeType: file.type || 'application/octet-stream',
          data: base64,
          fileName: file.name
        });
        setIsProcessingFile(false);
      } catch (err) {
        setFileError("Failed to process file.");
        setIsProcessingFile(false);
      }
    };
    
    reader.onerror = () => {
        setFileError("Error reading file.");
        setIsProcessingFile(false);
    };

    reader.readAsDataURL(file);
  };

  const currentSuggestions = SUGGESTED_PROMPTS.slice(suggestionIndex * 4, (suggestionIndex + 1) * 4);

  const SidebarContent = () => (
    <div className="flex flex-col h-full w-full bg-transparent">
         <div className="p-4 flex items-center justify-between gap-3">
            <button 
                onClick={() => setIsSidebarOpen(false)} 
                className="hidden md:flex p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-zinc-100"
                title="Close Sidebar"
            >
                <IconSidebarLeft className="w-5 h-5" />
            </button>
            <div className="flex-1"></div>
            <button 
                onClick={handleNewSession} 
                className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-zinc-100"
                title="New Chat"
            >
                <IconPlus className="w-5 h-5" />
            </button>
        </div>
        
        <div className="px-4 pb-2">
            <div className="text-xs font-semibold text-zinc-500 mb-2 px-2">History</div>
            <div className="space-y-0.5">
                {sessions.length === 0 ? (
                    <div className="px-2 py-4 text-zinc-600 text-sm italic">No recent chats</div>
                ) : (
                    sessions.map(session => (
                        <div 
                            key={session.id}
                            onClick={() => handleLoadSession(session)}
                            className={`
                                relative px-3 py-2 rounded-lg cursor-pointer transition-colors group flex items-center justify-between gap-2 text-sm
                                ${currentSessionId === session.id 
                                    ? 'bg-zinc-800/80 text-zinc-100 shadow-sm' 
                                    : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'}
                            `}
                        >
                            {editingSessionId === session.id ? (
                                <div className="flex items-center gap-2 flex-1 w-full" onClick={(e) => e.stopPropagation()}>
                                    <input 
                                        ref={editTitleInputRef}
                                        value={editedTitle}
                                        onChange={(e) => setEditedTitle(e.target.value)}
                                        onKeyDown={handleEditTitleKeyDown}
                                        onBlur={handleEditTitleSave}
                                        className="bg-zinc-950/50 border border-zinc-700 text-zinc-100 rounded px-2 py-0.5 w-full text-sm focus:border-emerald-500 outline-none"
                                    />
                                    <button onClick={handleEditTitleSave} className="text-emerald-500 hover:text-emerald-400">
                                        <IconCheck className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className="truncate flex-1">{session.title}</div>
                                    <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button 
                                            onClick={(e) => handleEditTitleStart(e, session)}
                                            className="p-1 hover:text-emerald-400 transition-colors mr-1"
                                            title="Rename"
                                        >
                                            <IconEdit className="w-3.5 h-3.5" />
                                        </button>
                                        <button 
                                            onClick={(e) => handleDeleteSession(e, session.id)}
                                            className="p-1 hover:text-red-400 transition-colors"
                                            title="Delete"
                                        >
                                            <IconTrash className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>

        <div className="mt-auto p-4 border-t border-white/5 space-y-2">
            {sessions.length > 0 && (
                <button 
                    onClick={handleClearAllHistory}
                    className="w-full flex items-center gap-2 text-xs text-zinc-500 hover:text-red-400 p-2 rounded-lg transition-colors"
                >
                    <IconAlertOctagon className="w-3 h-3" />
                    <span>Clear history</span>
                </button>
            )}
            <div className="flex items-center gap-3 px-2 pt-2">
                 <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-xs font-bold text-white shadow-lg shadow-indigo-900/20">
                    <DynamicIcon iconName="sparkles" className="w-4 h-4 text-white" />
                 </div>
                 <div className="text-sm font-medium text-zinc-200">Aura</div>
            </div>
        </div>
    </div>
  );

  return (
    <div 
        className="flex h-screen bg-transparent text-zinc-200 font-sans selection:bg-emerald-500/30 overflow-hidden relative"
        onDragOver={handleGlobalDragOver}
    >
      
      {/* Global Drop Zone Overlay */}
      {isDraggingOverApp && (
          <div 
            className="absolute inset-0 z-[100] bg-zinc-900/80 backdrop-blur-sm flex items-center justify-center border-4 border-dashed border-emerald-500/50 m-4 rounded-3xl"
            onDragLeave={handleGlobalDragLeave}
            onDrop={handleGlobalDrop}
          >
             <div className="flex flex-col items-center pointer-events-none animate-bounce">
                <IconFileGeneric className="w-16 h-16 text-emerald-500 mb-4" />
                <span className="text-2xl font-bold text-white">Drop file to analyze</span>
             </div>
          </div>
      )}

      {/* Desktop Sidebar */}
      <aside 
        ref={sidebarRef}
        style={{ 
            width: isSidebarOpen ? sidebarWidth : 0, 
            transition: isResizing ? 'none' : 'width 300ms ease-in-out' // CRITICAL: Disable transition during resize
        }}
        className={`hidden md:flex flex-col bg-zinc-900/50 backdrop-blur-md border-r border-white/5 overflow-hidden relative flex-shrink-0`}
      >
        <div style={{ width: sidebarWidth, height: '100%' }}> {/* Inner container to prevent content squashing */}
             <SidebarContent />
        </div>
        
        {/* Resize Handle */}
        {isSidebarOpen && (
            <div 
                className="absolute right-0 top-0 bottom-0 w-1 hover:w-1.5 cursor-col-resize hover:bg-zinc-600 transition-all z-50 opacity-0 hover:opacity-100"
                onMouseDown={() => setIsResizing(true)}
            />
        )}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
             <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} />
             <div className="relative w-72 bg-zinc-900 h-full shadow-2xl animate-fade-in-up border-r border-white/10">
                 <SidebarContent />
             </div>
          </div>
      )}

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col relative bg-transparent min-w-0">
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 z-20">
          <div className="flex items-center gap-3">
              {!isSidebarOpen && (
                  <button onClick={() => setIsSidebarOpen(true)} className="hidden md:block p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors">
                      <IconSidebarRight className="w-5 h-5" />
                  </button>
              )}
              <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2 text-zinc-400 hover:text-white">
                  <IconMenu className="w-6 h-6" />
              </button>
              
              <div className="flex items-center gap-2 py-1.5 px-3 rounded-lg">
                  <span className="font-semibold text-zinc-200 text-lg">Aura</span>
              </div>
          </div>
        </div>

        {/* Chat Scroll */}
        <div className="flex-1 overflow-y-auto px-4 md:px-0 scroll-smooth z-10">
          <div className="max-w-3xl mx-auto w-full pb-44 pt-4 md:pt-10">
            {messages.map(msg => (
              <ChatMessage key={msg.id} message={msg} />
            ))}

            {/* Suggestions Grid (Shown only on new chat) */}
            {messages.length === 1 && !isRecruiting && !isDeliberating && (
                <div className="mt-8 px-2">
                    <div className={`grid grid-cols-1 md:grid-cols-2 gap-3 transition-opacity duration-300 ${isTransitioningSuggestions ? 'opacity-0' : 'opacity-100'}`}>
                        {currentSuggestions.map((suggestion, index) => (
                            <button
                                key={index}
                                onClick={() => handleSend(suggestion.prompt)}
                                className="group text-left p-4 rounded-xl bg-zinc-800/40 border border-white/5 hover:bg-zinc-800/60 hover:border-white/10 transition-all duration-200 relative overflow-hidden animate-fade-in-up backdrop-blur-sm"
                                style={{ animationDelay: `${index * 50}ms` }}
                            >
                                <div className="relative z-10 flex items-start gap-4">
                                    <div className={`p-2 rounded-lg bg-zinc-900/80 border border-white/5 group-hover:scale-110 transition-transform duration-300 ${suggestion.color}`}>
                                        <DynamicIcon iconName={suggestion.icon} className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <div className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors">
                                            {suggestion.label}
                                        </div>
                                        <div className="text-xs text-zinc-500 group-hover:text-zinc-400 mt-1">
                                            {suggestion.subtitle}
                                        </div>
                                    </div>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}
            
            {/* Recruiting Animation */}
            {isRecruiting && (
                 <div className="animate-fade-in-up mb-8 flex flex-col items-center justify-center p-12 space-y-4">
                    <div className="relative w-12 h-12">
                        <div className="absolute inset-0 rounded-full border-2 border-emerald-500/20 animate-ping"></div>
                        <div className="absolute inset-2 rounded-full border-t-2 border-emerald-500 animate-spin"></div>
                    </div>
                    <div className="text-center">
                        <div className="text-sm font-medium text-zinc-400">Recruiting Specialists...</div>
                    </div>
                 </div>
            )}

            {/* Deliberation View */}
            {(isDeliberating || isSynthesizing || isGeneratingImage) && (
              <div className="animate-fade-in-up mb-8 px-4 md:px-0">
                  <CouncilVisualization 
                     experts={activeExperts} 
                     deliberationStatus={deliberationStatus}
                     opinions={currentOpinions}
                     isSynthesizing={isSynthesizing || isGeneratingImage}
                  />
              </div>
            )}

            {/* Typing Indicator */}
            {(isDeliberating || isSynthesizing || isGeneratingImage || isDirectChatting) && (
                <ChatMessage 
                    message={{
                        id: 'typing-indicator',
                        role: Role.MODEL,
                        text: '',
                        timestamp: Date.now()
                    }}
                    isLoading={true}
                />
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area (Floating Pill) */}
        <div className="absolute bottom-0 left-0 right-0 p-4 md:pb-6 md:px-6 bg-gradient-to-t from-[#09090b] via-[#18181b]/90 to-transparent z-20 pointer-events-none">
          <div className="max-w-3xl mx-auto relative pointer-events-auto">
            
            {/* Error Message Toast */}
            {fileError && (
                 <div className="absolute -top-12 left-0 right-0 flex justify-center animate-fade-in-up">
                    <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-2 rounded-lg text-sm flex items-center gap-2 backdrop-blur-md shadow-lg">
                        <IconAlertOctagon className="w-4 h-4" />
                        {fileError}
                        <button onClick={() => setFileError(null)} className="ml-2 hover:text-white"><IconX className="w-3 h-3" /></button>
                    </div>
                 </div>
            )}
            
            {/* Image Config Menu */}
            {showImageSettings && (
                <div className="absolute bottom-full mb-3 left-10 p-2 bg-zinc-900 border border-zinc-700 rounded-xl shadow-xl animate-fade-in-up z-50 flex flex-col gap-1 w-32">
                    <div className="text-[10px] text-zinc-500 font-bold px-2 py-1 uppercase">Image Size</div>
                    {(['1K', '2K', '4K'] as ImageSize[]).map(size => (
                        <button
                            key={size}
                            onClick={() => { setImageSize(size); setShowImageSettings(false); }}
                            className={`px-2 py-1.5 text-xs rounded-lg text-left transition-colors flex items-center justify-between ${imageSize === size ? 'bg-zinc-800 text-emerald-400' : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}`}
                        >
                            <span>{size}</span>
                            {imageSize === size && <IconCheck className="w-3 h-3" />}
                        </button>
                    ))}
                </div>
            )}

            <div 
              className={`
                 relative bg-zinc-800/60 backdrop-blur-xl rounded-[26px] p-2 transition-all duration-300
                 border border-white/10 focus-within:border-white/20 focus-within:bg-zinc-800/80
                 shadow-2xl shadow-black/50
              `}
            >
              
              {/* Attachment Preview */}
              {(attachment || isProcessingFile) && (
                <div className="mx-3 mt-3 mb-1 relative inline-block animate-fade-in-up">
                  <div className="relative rounded-xl overflow-hidden border border-zinc-600 w-16 h-16 group/img bg-zinc-900 flex items-center justify-center">
                    {isProcessingFile ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-10">
                            <div className="w-5 h-5 border-2 border-white/50 border-t-white rounded-full animate-spin"></div>
                        </div>
                    ) : attachment ? (
                        <>
                             {attachment.mimeType.startsWith('image/') ? (
                                  <img src={`data:${attachment.mimeType};base64,${attachment.data}`} alt="Preview" className="w-full h-full object-cover" />
                             ) : (
                                  <IconFileGeneric className="w-6 h-6 text-zinc-400" />
                             )}
                             <button onClick={() => setAttachment(undefined)} className="absolute top-0.5 right-0.5 bg-black/50 rounded-full p-0.5 hover:bg-zinc-700"><IconX className="w-3 h-3 text-white" /></button>
                        </>
                    ) : null}
                  </div>
                </div>
              )}

              <div className="flex items-end gap-2 px-2">
                 {/* Attachment Button */}
                 <button onClick={() => fileInputRef.current?.click()} className="p-2.5 mb-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700/50 rounded-full transition-all flex-shrink-0" title="Upload image">
                    <IconPlus className="w-5 h-5" />
                  </button>
                  <input type="file" className="hidden" ref={fileInputRef} onChange={handleFileSelect} accept="image/*,.webp" />

                 {/* Image Settings Button */}
                 <button 
                    onClick={() => setShowImageSettings(!showImageSettings)}
                    className={`p-2.5 mb-1.5 rounded-full transition-all flex-shrink-0 hover:bg-zinc-700/50 ${showImageSettings || imageSize !== '1K' ? 'text-emerald-400' : 'text-zinc-400 hover:text-zinc-100'}`}
                    title="Image Generation Settings"
                 >
                    <IconSettings className="w-5 h-5" />
                 </button>

                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={isProcessingFile ? "Processing attachment..." : "Ask anything or describe an image..."}
                  className="w-full bg-transparent border-none focus:ring-0 text-zinc-100 placeholder-zinc-500 resize-none max-h-48 min-h-[24px] py-3.5 px-0 text-base outline-none ring-0 disabled:opacity-50"
                  rows={1}
                  disabled={isProcessingFile}
                />
                
                <button
                  onClick={() => handleSend()}
                  disabled={(!input.trim() && !attachment) || isDeliberating || isRecruiting || isProcessingFile || isDirectChatting}
                  className={`p-2 mb-1.5 rounded-full transition-all duration-200 flex items-center justify-center flex-shrink-0 ${(input.trim() || attachment) && !isDeliberating && !isProcessingFile && !isDirectChatting ? 'bg-white text-black hover:bg-zinc-200' : 'bg-zinc-700 text-zinc-500 cursor-not-allowed'}`}
                >
                  {isDeliberating || isRecruiting || isGeneratingImage || isDirectChatting ? (
                      <div className="w-5 h-5 border-2 border-zinc-500 border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                      <IconSend className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>
            <div className="text-center mt-2 text-[11px] text-zinc-500">
             Aura can make mistakes. Check important info.
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}

export default App;