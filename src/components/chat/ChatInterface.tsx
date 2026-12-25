'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import {
  ArrowUp,
  Sparkles,
  RotateCcw,
  ShieldCheck,
  FileText,
  QrCode,
  HelpCircle,
  Wifi,
  AlignLeft,
  Crop,
  ArrowLeftRight,
  Video,
  Shapes,
  Briefcase,
} from 'lucide-react';
import { ChatMessage } from '@/types/tool';
import { discoverTools } from '@/lib/discovery';
import { ToolCard } from './ToolCard';
import { ToolRequestModal } from './ToolRequestModal';

const SUGGESTED_PROMPTS = [
  {
    id: 'cv',
    title: 'CV, Resume & Biodata',
    prompt: 'I want to create a corporate CV, law firm resume, or wedding biodata.',
  },
  {
    id: 'words',
    title: 'Count words & characters',
    prompt: 'I want to count words and characters in my document.',
  },
  {
    id: 'qr',
    title: 'Generate QR code',
    prompt: 'Generate a high-res QR code for my website link.',
  },
  {
    id: 'image',
    title: 'Crop & edit image',
    prompt: 'I want to crop, rotate, and compress my photo.',
  },
  {
    id: 'convert',
    title: 'Convert PDF, DOCX & CSV',
    prompt: 'Convert Word (.docx), PDF, PowerPoint, or CSV without losing data.',
  },
  {
    id: 'screen',
    title: 'Record screen & audio',
    prompt: 'I want to record my screen with audio.',
  },
  {
    id: 'favicon',
    title: 'Generate website favicon',
    prompt: 'I want to generate a favicon.ico and app icons for my website.',
  },
];

export function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputQuery, setInputQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [requestedToolQuery, setRequestedToolQuery] = useState('');

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll strictly inside the chat messages container so the page never jumps to the footer
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (messages.length > 0 && container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, isTyping]);

  // Adjust textarea height dynamically
  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        140
      )}px`;
    }
  };

  const handleSendMessage = useCallback(
    (queryText?: string) => {
      const textToSend = (queryText || inputQuery).trim();
      if (!textToSend) return;

      const userMsgId = `user-${Date.now()}`;
      const newUserMessage: ChatMessage = {
        id: userMsgId,
        sender: 'user',
        text: textToSend,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, newUserMessage]);
      setInputQuery('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
      setIsTyping(true);

      // Fast, natural micro-delay for smooth AI conversational feel
      setTimeout(() => {
        const discovery = discoverTools(textToSend);

        let iodyeMessage: ChatMessage;

        if (discovery.type === 'match' && discovery.matchedTools.length > 0) {
          iodyeMessage = {
            id: `iodye-${Date.now()}`,
            sender: 'iodye',
            text: discovery.replyText,
            suggestedTools: discovery.matchedTools,
            timestamp: Date.now(),
          };
        } else if (discovery.type === 'conversation') {
          iodyeMessage = {
            id: `iodye-${Date.now()}`,
            sender: 'iodye',
            text: discovery.replyText,
            suggestedTools: discovery.matchedTools,
            isFallback: false,
            timestamp: Date.now(),
          };
        } else {
          iodyeMessage = {
            id: `iodye-${Date.now()}`,
            sender: 'iodye',
            text: discovery.replyText,
            suggestedTools: discovery.matchedTools,
            isFallback: true,
            unmatchedQuery: discovery.requestedSubject || textToSend,
            timestamp: Date.now(),
          };
        }

        setMessages((prev) => [...prev, iodyeMessage]);
        setIsTyping(false);
      }, 120);
    },
    [inputQuery]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    setInputQuery('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleOpenRequestModal = (query?: string) => {
    setRequestedToolQuery(query || '');
    setIsRequestModalOpen(true);
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col flex-1">
      {/* 1. Initial State: Centered Modern AI Hero View */}
      {!hasMessages ? (
        <div className="flex-1 flex flex-col items-center justify-center py-6 sm:py-12 animate-fade-in text-center">
          {/* Subtle stylized brand icon */}
          <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm flex items-center justify-center mb-6">
            <Image
              src="/brand/iodye-icon-transparent.png"
              alt="iodye"
              width={32}
              height={32}
              className="w-7 h-7 object-contain dark:invert"
              priority
            />
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mb-2">
            What can I help you do today?
          </h1>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-8 leading-relaxed">
            Describe what you need. iodye finds and launches the right browser tool instantly.
          </p>

          {/* Modern Floating AI Prompt Box */}
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-lg shadow-slate-200/40 dark:shadow-none p-3 sm:p-4 focus-within:ring-2 focus-within:ring-brand-500/20 focus-within:border-brand-500/70 transition-all text-left">
            <textarea
              ref={textareaRef}
              rows={2}
              value={inputQuery}
              onChange={(e) => {
                setInputQuery(e.target.value);
                adjustTextareaHeight();
              }}
              onKeyDown={handleKeyDown}
              placeholder="Describe what you'd like to accomplish..."
              className="w-full bg-transparent resize-none border-0 p-2 text-slate-900 dark:text-slate-100 text-sm sm:text-base placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-0 leading-relaxed"
            />

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/60 mt-1">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 px-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Private & Secure • Stays on your device</span>
              </div>

              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={!inputQuery.trim()}
                className="w-9 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 flex items-center justify-center shrink-0 disabled:opacity-20 disabled:cursor-not-allowed transition shadow-xs"
                aria-label="Send query"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Suggested Prompts Pills */}
          <div className="w-full max-w-2xl mt-6">
            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 mb-3">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Suggested tools & actions:</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {SUGGESTED_PROMPTS.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => handleSendMessage(item.prompt)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:border-brand-500/50 hover:bg-slate-50/80 dark:hover:bg-slate-850 text-left transition shadow-2xs group"
                >
                  <div className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 group-hover:text-brand-500 transition-colors shrink-0">
                    {item.id === 'cv' && <Briefcase className="w-3.5 h-3.5" />}
                    {item.id === 'words' && <FileText className="w-3.5 h-3.5" />}
                    {item.id === 'qr' && <QrCode className="w-3.5 h-3.5" />}
                    {item.id === 'image' && <Crop className="w-3.5 h-3.5" />}
                    {item.id === 'convert' && <ArrowLeftRight className="w-3.5 h-3.5" />}
                    {item.id === 'screen' && <Video className="w-3.5 h-3.5" />}
                    {item.id === 'favicon' && <Shapes className="w-3.5 h-3.5" />}
                    {item.id === 'wifi' && <Wifi className="w-3.5 h-3.5" />}
                  </div>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-slate-100 transition-colors">
                    {item.title}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* 2. Active Modern Conversation Stream */
        <div className="flex-1 flex flex-col justify-between min-h-[420px]">
          {/* Subtle Top Actions Bar */}
          <div className="flex items-center justify-between pb-3 pt-1 mb-2 border-b border-slate-200/60 dark:border-slate-800/60">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>iodye Assistant</span>
            </div>

            <button
              onClick={handleClearChat}
              type="button"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title="Start a new chat"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New Chat</span>
            </button>
          </div>

          {/* Messages Stream (self-contained scroll — never hijacks window scroll) */}
          <div
            ref={messagesContainerRef}
            className="flex-1 space-y-6 pb-4 pr-1 overflow-y-auto max-h-[58vh] min-h-[300px]"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                } animate-fade-in`}
              >
                {msg.sender === 'user' ? (
                  /* User Bubble */
                  <div className="max-w-[85%] sm:max-w-md rounded-2xl rounded-tr-sm px-4 py-2.5 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm shadow-xs leading-relaxed">
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
                ) : (
                  /* Assistant Bubble */
                  <div className="w-full space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                        <Image
                          src="/brand/iodye-icon-transparent.png"
                          alt="iodye"
                          width={18}
                          height={18}
                          className="w-4 h-4 object-contain dark:invert"
                        />
                      </div>

                      <div className="flex-1 space-y-3">
                        <div className="text-slate-800 dark:text-slate-200 text-sm leading-relaxed">
                          <p className="whitespace-pre-wrap">
                            {msg.text.split(/(\*\*.*?\*\*|\*[^*]+?\*)/g).map((part, idx) => {
                              if (part.startsWith('**') && part.endsWith('**')) {
                                return (
                                  <strong
                                    key={idx}
                                    className="font-semibold text-slate-900 dark:text-white"
                                  >
                                    {part.slice(2, -2)}
                                  </strong>
                                );
                              }
                              if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
                                return (
                                  <em key={idx} className="italic text-slate-700 dark:text-slate-300">
                                    {part.slice(1, -1)}
                                  </em>
                                );
                              }
                              return part;
                            })}
                          </p>
                        </div>

                        {/* Suggested Tools */}
                        {msg.suggestedTools && msg.suggestedTools.length > 0 && (
                          <div className="space-y-2 pt-1 w-full">
                            {msg.suggestedTools.map((tool) => (
                              <ToolCard key={tool.id} tool={tool} />
                            ))}
                          </div>
                        )}

                        {/* Fallback Request Box */}
                        {msg.isFallback && (
                          <div className="p-3.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <HelpCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                              <span>Need this tool added to iodye?</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleOpenRequestModal(msg.unmatchedQuery)}
                              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs transition shadow-xs shrink-0"
                            >
                              Request This Tool
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500 text-xs pl-10 italic">
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.4s]" />
                </div>
                <span>Thinking...</span>
              </div>
            )}
          </div>

          {/* Sticky Docked Input Bar at Bottom */}
          <div className="sticky bottom-0 pt-2 pb-4 bg-gradient-to-t from-[#fafafa] via-[#fafafa] to-transparent dark:from-[#080b11] dark:via-[#080b11]">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-lg shadow-slate-200/30 dark:shadow-none p-2 sm:p-2.5 focus-within:ring-2 focus-within:ring-brand-500/20 focus-within:border-brand-500/70 transition-all flex items-center gap-2">
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputQuery}
                onChange={(e) => {
                  setInputQuery(e.target.value);
                  adjustTextareaHeight();
                }}
                onKeyDown={handleKeyDown}
                placeholder="Describe what you'd like to accomplish..."
                className="flex-1 bg-transparent resize-none border-0 px-2 py-1.5 text-slate-900 dark:text-slate-100 text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-0 leading-normal"
              />

              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={!inputQuery.trim()}
                className="w-9 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 flex items-center justify-center shrink-0 disabled:opacity-20 disabled:cursor-not-allowed transition shadow-xs"
                aria-label="Send query"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
            <div className="text-center mt-1.5 text-[11px] text-slate-400 dark:text-slate-500">
              Press Enter to send • Private & Secure
            </div>
          </div>
        </div>
      )}

      {/* Tool Request Modal */}
      <ToolRequestModal
        isOpen={isRequestModalOpen}
        initialQuery={requestedToolQuery}
        onClose={() => setIsRequestModalOpen(false)}
      />
    </div>
  );
}
