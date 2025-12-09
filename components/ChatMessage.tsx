import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Message, Role } from '../types';
import { CouncilVisualization } from './CouncilVisualization';
import { IconChevronDown, IconFileGeneric, IconSparkles } from './Icons';

interface ChatMessageProps {
  message: Message;
  isLoading?: boolean;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, isLoading }) => {
  const isUser = message.role === Role.USER;
  const [showDetails, setShowDetails] = useState(false);

  if (isLoading) {
    return (
        <div className="flex w-full justify-start animate-fade-in-up mb-6 px-4 md:px-0">
           <div className="flex max-w-3xl w-full gap-4 flex-row">
              <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-gradient-to-tr from-indigo-500 to-purple-500 shadow-lg mt-1">
                 <IconSparkles className="w-4 h-4 text-white" />
              </div>
              <div className="flex items-center gap-1.5 h-10 bg-zinc-800/40 border border-zinc-700/30 px-5 rounded-3xl rounded-tl-none">
                 <div className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                 <div className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                 <div className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce"></div>
              </div>
           </div>
        </div>
    );
  }

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in-up group mb-6 px-4 md:px-0`}>
      <div className={`flex max-w-3xl w-full gap-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar (Only for AI) */}
        {!isUser && (
            <div className={`
              flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
              bg-gradient-to-tr from-indigo-500 to-purple-500 shadow-lg mt-1
            `}>
                 <IconSparkles className="w-4 h-4 text-white" />
            </div>
        )}

        {/* Content */}
        <div className={`flex-1 overflow-hidden flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
          
          <div className="flex items-center gap-2 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <span className={`text-xs font-medium text-zinc-500 ${isUser ? 'ml-auto' : ''}`}>
              {isUser ? 'You' : 'Aura'}
            </span>
          </div>

          {/* Attachment Preview */}
          {message.attachment && (
            <div className={`mb-3 max-w-xs ${isUser ? 'self-end' : 'self-start'}`}>
              {message.attachment.mimeType.startsWith('image/') ? (
                  <div className="rounded-2xl overflow-hidden border border-zinc-700/50 shadow-md">
                    <img 
                        src={`data:${message.attachment.mimeType};base64,${message.attachment.data}`} 
                        alt="Attachment" 
                        className="w-full h-auto object-cover"
                    />
                  </div>
              ) : (
                  <div className="flex items-center gap-3 p-3 bg-zinc-800/80 border border-zinc-700/50 rounded-xl hover:bg-zinc-800 transition-colors cursor-default">
                      <div className="p-2.5 bg-zinc-900 rounded-lg flex-shrink-0">
                          <IconFileGeneric className="w-5 h-5 text-emerald-400" />
                      </div>
                      <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium text-zinc-200 truncate max-w-[180px]">
                              {message.attachment.fileName || 'Attachment'}
                          </span>
                          <span className="text-[10px] text-zinc-500 uppercase tracking-wider">
                              {message.attachment.mimeType.split('/')[1] || 'FILE'}
                          </span>
                      </div>
                  </div>
              )}
            </div>
          )}

          <div className={`
            prose prose-invert prose-zinc max-w-none text-[15px] leading-relaxed
            ${isUser 
                ? 'bg-[#2f2f2f] text-zinc-100 px-5 py-2.5 rounded-[20px] rounded-tr-sm' 
                : 'bg-transparent text-zinc-200 px-0 py-0'}
          `}>
             <ReactMarkdown 
               components={{
                 code({node, className, children, ...props}) {
                   const match = /language-(\w+)/.exec(className || '')
                   return (
                     <code className={`${className} ${!match ? 'bg-zinc-800/50 px-1.5 py-0.5 rounded text-zinc-200 text-sm' : ''}`} {...props}>
                       {children}
                     </code>
                   )
                 },
                 p: ({children}) => <p className={`mb-4 last:mb-0 ${isUser ? 'text-zinc-100' : 'text-zinc-300'}`}>{children}</p>,
                 strong: ({children}) => <strong className="text-white font-semibold">{children}</strong>,
                 ul: ({children}) => <ul className="list-disc pl-5 mb-4 space-y-1">{children}</ul>,
                 ol: ({children}) => <ol className="list-decimal pl-5 mb-4 space-y-1">{children}</ol>,
                 h1: ({children}) => <h1 className="text-xl font-bold mb-3 mt-4 text-white">{children}</h1>,
                 h2: ({children}) => <h2 className="text-lg font-bold mb-2 mt-4 text-white">{children}</h2>,
                 h3: ({children}) => <h3 className="text-base font-bold mb-2 mt-3 text-white">{children}</h3>,
                 blockquote: ({children}) => <blockquote className="border-l-4 border-emerald-500/30 pl-4 italic text-zinc-400 my-4">{children}</blockquote>,
               }}
             >
               {message.text}
             </ReactMarkdown>
          </div>

          {/* Council Details Toggle (Only for AI messages with council data) */}
          {!isUser && message.councilData && (
            <div className="mt-2 w-full">
              <button
                onClick={() => setShowDetails(!showDetails)}
                className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-emerald-400 transition-colors py-1 pl-0"
              >
                <IconChevronDown className={`w-3 h-3 transition-transform duration-300 ${showDetails ? 'rotate-180' : ''}`} />
                {showDetails ? 'Hide Specialized Agent Deliberation' : 'View Specialized Agent Deliberation'}
              </button>

              {showDetails && (
                <div className="mt-4 p-4 rounded-xl border border-zinc-800 bg-zinc-900/30 animate-fade-in-up">
                  <CouncilVisualization 
                    experts={message.councilData.experts}
                    opinions={message.councilData.opinions}
                  />
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};