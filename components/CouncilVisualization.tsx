import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { ExpertProfile, ExpertOpinion } from '../types';
import { DynamicIcon, IconCheckCircle, IconLoader, IconChevronDown } from './Icons';

interface CouncilVisualizationProps {
  experts: ExpertProfile[];
  opinions?: ExpertOpinion[];
  deliberationStatus?: { [key: string]: 'idle' | 'thinking' | 'done' };
  isSynthesizing?: boolean;
}

export const CouncilVisualization: React.FC<CouncilVisualizationProps> = ({
  experts,
  opinions,
  deliberationStatus,
  isSynthesizing,
}) => {
  const [expandedExpertId, setExpandedExpertId] = useState<string | null>(null);
  const isHistorical = !deliberationStatus;

  const toggleExpand = (id: string) => {
    setExpandedExpertId(prev => prev === id ? null : id);
  };

  // Helper to extract the color name from tailwind class (e.g., 'text-blue-400' -> 'bg-blue-500')
  const getGlowColor = (textClass: string) => {
    const parts = textClass.split('-');
    if (parts.length >= 2) {
      return `bg-${parts[1]}-500`;
    }
    return 'bg-emerald-500';
  };

  return (
    <div className="w-full mb-8 select-none">
      
      {/* Header Status */}
      {!isHistorical && (
         <div className="flex items-center gap-3 mb-6 animate-fade-in-up">
            <div className="relative">
                <div className={`w-3 h-3 rounded-full ${isSynthesizing ? 'bg-indigo-500 animate-ping' : 'bg-emerald-500/50'}`}></div>
                <div className={`absolute top-0 left-0 w-3 h-3 rounded-full ${isSynthesizing ? 'bg-indigo-500' : 'bg-emerald-500 animate-pulse'}`}></div>
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-gray-400">
                {isSynthesizing ? 'Nexus Moderator Synthesizing...' : 'Council Deliberation in Progress...'}
            </span>
         </div>
      )}

      {isHistorical && (
          <div className="text-xs font-bold uppercase tracking-widest text-emerald-500/80 mb-4 flex items-center gap-2">
            <IconCheckCircle className="w-4 h-4" />
            <span>Consensus Reached</span>
          </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {experts.map((expert, index) => {
          const status = deliberationStatus ? deliberationStatus[expert.id] : 'done';
          const opinion = opinions?.find((o) => o.expertId === expert.id);
          const isThinking = status === 'thinking';
          const isDone = status === 'done';
          const isExpanded = expandedExpertId === expert.id;
          const glowColor = getGlowColor(expert.color);

          return (
            <div
              key={expert.id}
              className={`
                relative overflow-visible rounded-2xl border transition-all duration-500
                flex flex-col
                ${isThinking ? 'bg-gray-900/40 border-gray-700 shadow-[0_0_20px_-5px_rgba(255,255,255,0.05)]' : ''}
                ${isDone ? `${expert.bgColor} border-${expert.color.split('-')[1]}-500/20` : 'border-gray-800 bg-black/40'} 
                ${isExpanded ? 'ring-1 ring-white/20 shadow-2xl scale-[1.01]' : ''}
              `}
              style={{ transitionDelay: `${index * 100}ms` }}
            >
              {/* Thinking Animation Overlay */}
              {isThinking && (
                 <div className="absolute inset-0 z-0 overflow-hidden rounded-2xl opacity-20 pointer-events-none">
                    <div className={`absolute top-0 bottom-0 w-24 ${glowColor} blur-2xl animate-scan opacity-30`}></div>
                 </div>
              )}

              {/* Header Section */}
              <div 
                className="relative z-10 p-4 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors"
                onClick={() => isDone && toggleExpand(expert.id)}
              >
                <div className="flex items-center gap-4">
                    {/* Tooltip Group */}
                    <div className="group relative">
                        <div className={`
                            relative p-2.5 rounded-xl shadow-inner overflow-hidden
                            ${isDone ? `bg-black/30 ${expert.color}` : 'bg-gray-800 text-gray-600'}
                        `}>
                            {/* Icon Pulse when thinking */}
                            {isThinking && (
                                <div className={`absolute inset-0 ${glowColor} opacity-20 animate-neural-pulse`}></div>
                            )}
                            <DynamicIcon iconName={expert.icon} className="w-6 h-6 relative z-10" />
                        </div>
                        
                        {/* Tooltip */}
                        <div className="absolute bottom-full left-0 mb-3 w-64 p-3 bg-zinc-900/95 backdrop-blur-xl border border-white/10 rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 text-xs">
                           <div className="font-bold text-gray-200 mb-1">{expert.role}</div>
                           <div className="text-gray-400 leading-snug">{expert.systemInstruction || "Expert Agent specialized for this task."}</div>
                           {/* Arrow */}
                           <div className="absolute top-full left-4 -mt-1 border-4 border-transparent border-t-zinc-900/95"></div>
                        </div>
                    </div>

                    <div className="flex flex-col group relative">
                        <span className={`text-sm font-bold tracking-wide transition-colors duration-300 ${isDone ? 'text-gray-100' : isThinking ? expert.color : 'text-gray-500'}`}>
                            {expert.name}
                        </span>
                        <div className="flex items-center gap-2">
                           <span className={`text-[10px] uppercase tracking-wider font-medium ${isDone ? expert.color : 'text-gray-600'}`}>
                              {expert.role}
                           </span>
                           {isThinking && (
                             <span className={`text-[10px] uppercase tracking-wider font-bold animate-pulse ${expert.color}`}>
                               /// Processing ///
                             </span>
                           )}
                        </div>
                    </div>
                </div>
                
                <div className="flex items-center gap-3">
                    {isThinking && (
                        <div className="flex gap-1">
                             <div className={`w-1.5 h-1.5 rounded-full ${glowColor} animate-bounce`} style={{ animationDelay: '0ms' }}></div>
                             <div className={`w-1.5 h-1.5 rounded-full ${glowColor} animate-bounce`} style={{ animationDelay: '150ms' }}></div>
                             <div className={`w-1.5 h-1.5 rounded-full ${glowColor} animate-bounce`} style={{ animationDelay: '300ms' }}></div>
                        </div>
                    )}
                    {isDone && (
                        <>
                            <span className="text-[10px] text-gray-500 font-medium hidden md:block">
                                {isExpanded ? 'Collapse Analysis' : 'View Reasoning'}
                            </span>
                            <IconChevronDown 
                                className={`w-5 h-5 text-gray-500 transition-transform duration-300 ${isExpanded ? 'rotate-180 text-gray-200' : ''}`} 
                            />
                        </>
                    )}
                </div>
              </div>

              {/* Progress Bar for Thinking (Bottom Line) */}
              {isThinking && (
                 <div className="h-0.5 w-full bg-gray-900 overflow-hidden mt-auto rounded-b-2xl">
                    <div className={`h-full ${glowColor} w-1/3 animate-shimmer opacity-70`}></div>
                 </div>
              )}

              {/* Collapsible Content */}
              <div className={`
                 overflow-hidden transition-all duration-500 ease-in-out
                 ${isExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}
              `}>
                  {isDone && opinion && (
                      <div className="p-6 border-t border-white/5 bg-black/20 text-sm">
                          <div className="mb-4">
                              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Thought Process</span>
                              <p className="text-gray-300 mt-1 italic leading-relaxed">"{opinion.thoughtProcess}"</p>
                          </div>
                          
                          <div className="mt-6 prose prose-invert prose-sm max-w-none">
                              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">Deep Dive Analysis</span>
                              <ReactMarkdown 
                                components={{
                                  p: ({children}) => <p className="mb-3 text-gray-300 leading-7">{children}</p>,
                                  ul: ({children}) => <ul className="list-disc pl-4 mb-4 text-gray-300 space-y-1">{children}</ul>,
                                  ol: ({children}) => <ol className="list-decimal pl-4 mb-4 text-gray-300 space-y-1">{children}</ol>,
                                  strong: ({children}) => <strong className="text-gray-100 font-semibold">{children}</strong>,
                                  code: ({children}) => <code className="bg-black/40 rounded px-1 py-0.5 text-emerald-400 font-mono text-xs">{children}</code>
                                }}
                              >
                                  {opinion.fullReasoning}
                              </ReactMarkdown>
                          </div>
                          
                          {/* Citations / Sources */}
                          {opinion.citations && opinion.citations.length > 0 && (
                            <div className="mt-6 pt-4 border-t border-white/5">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">Sources</span>
                                <div className="flex flex-wrap gap-2">
                                    {opinion.citations.map((cite, i) => (
                                        <a 
                                            key={i} 
                                            href={cite.uri} 
                                            target="_blank" 
                                            rel="noreferrer" 
                                            className="text-xs text-blue-400 hover:text-blue-300 hover:underline truncate max-w-[250px] block bg-blue-500/10 px-2 py-1 rounded transition-colors"
                                            title={cite.title}
                                        >
                                            {cite.title || cite.uri}
                                        </a>
                                    ))}
                                </div>
                            </div>
                          )}

                          <div className="mt-6 pt-4 border-t border-white/5 flex items-start gap-2">
                                <IconCheckCircle className={`w-4 h-4 mt-0.5 flex-shrink-0 ${expert.color}`} />
                                <div>
                                    <span className={`text-xs font-bold uppercase ${expert.color}`}>Final Conclusion</span>
                                    <p className="text-gray-200 font-medium mt-1">{opinion.conclusion}</p>
                                </div>
                          </div>
                      </div>
                  )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};