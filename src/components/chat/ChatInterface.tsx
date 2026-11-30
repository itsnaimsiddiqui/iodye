'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import {
  Send,
  Sparkles,
  RotateCcw,
  PlusCircle,
  HelpCircle,
  MessageSquare,
} from 'lucide-react';
import { ChatMessage, Tool } from '@/types/tool';
import { discoverTools } from '@/lib/discovery';
import { getAvailableTools } from '@/lib/registry';
import { ToolCard } from './ToolCard';
import { ToolRequestModal } from './ToolRequestModal';

const SUGGESTED_PROMPTS = [
  'I want to count words in my document.',
  'Generate a QR code for my website.',
  'How many characters are in this text?',
  'Create a Wi-Fi QR code for guests.',
];

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome-1',
  sender: 'iodye',
  text: "What can I help you do today? Describe what you'd like to accomplish, and I'll connect you with the right tool.",
  timestamp: Date.now(),
};

export function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [inputQuery, setInputQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [requestedToolQuery, setRequestedToolQuery] = useState('');

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom of chat when new messages arrive
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, isTyping]);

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
      setIsTyping(true);

      // Simulate a fast, natural response time (120ms) for polished UI feel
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
        } else {
          iodyeMessage = {
            id: `iodye-${Date.now()}`,
            sender: 'iodye',
            text: discovery.replyText,
            suggestedTools: discovery.matchedTools,
            isFallback: true,
            unmatchedQuery: textToSend,
            timestamp: Date.now(),
          };
        }

        setMessages((prev) => [...prev, iodyeMessage]);
        setIsTyping(false);
      }, 150);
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
    setMessages([INITIAL_MESSAGE]);
  };

  const handleOpenRequestModal = (query?: string) => {
    setRequestedToolQuery(query || '');
    setIsRequestModalOpen(true);
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col h-[calc(100vh-8rem)] min-h-[580px] max-h-[820px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden transition-colors">
      {/* Chat Window Top Bar */}
      <div className="px-5 py-3.5 bg-slate-50/90 dark:bg-slate-950/70 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-slate-800 flex items-center justify-center p-1">
            <Image
              src="/brand/iodye-icon-white-512.png"
              alt="iodye icon"
              width={20}
              height={20}
              className="w-4 h-4 object-contain"
            />
          </div>
          <div>
            <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <span>iodye Assistant</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-subtle" />
            </h2>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">
              Instant tool matching • 100% Client-Side
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => handleOpenRequestModal()}
            type="button"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white dark:hover:bg-slate-800 text-xs font-medium transition"
            title="Request a new tool"
          >
            <PlusCircle className="w-3.5 h-3.5 text-brand-500" />
            <span className="hidden sm:inline">Request Tool</span>
          </button>
          <button
            onClick={handleClearChat}
            type="button"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition"
            title="Reset chat"
            aria-label="Reset chat"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Messages Stream */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 scroll-smooth"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.sender === 'user' ? 'items-end' : 'items-start'
            } animate-fade-in`}
          >
            {msg.sender === 'user' ? (
              // User Message Bubble
              <div className="max-w-[85%] sm:max-w-md rounded-2xl rounded-tr-sm px-4 py-3 bg-slate-900 dark:bg-brand-600 text-white text-sm shadow-sm">
                <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
              </div>
            ) : (
              // iodye Response
              <div className="max-w-[95%] sm:max-w-2xl space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Image
                      src="/brand/iodye-icon-transparent.png"
                      alt="iodye"
                      width={18}
                      height={18}
                      className="w-4 h-4 object-contain dark:invert"
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="rounded-2xl rounded-tl-sm px-4 py-3 bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 text-sm leading-relaxed border border-slate-200/50 dark:border-slate-700/50">
                      {/* Bold highlight parsing */}
                      <p className="whitespace-pre-wrap">
                        {msg.text.split(/(\*\*.*?\*\*)/g).map((part, idx) => {
                          if (part.startsWith('**') && part.endsWith('**')) {
                            return (
                              <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
                                {part.slice(2, -2)}
                              </strong>
                            );
                          }
                          return part;
                        })}
                      </p>
                    </div>

                    {/* Tool Recommendation Cards */}
                    {msg.suggestedTools && msg.suggestedTools.length > 0 && (
                      <div className="space-y-2 pt-1 w-full">
                        {msg.suggestedTools.map((tool) => (
                          <ToolCard key={tool.id} tool={tool} />
                        ))}
                      </div>
                    )}

                    {/* Fallback Tool Request Prompt */}
                    {msg.isFallback && (
                      <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 text-xs text-amber-900 dark:text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <HelpCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span>Need this tool built into iodye?</span>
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

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500 text-xs italic pl-10">
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.4s]" />
            </div>
            <span>Finding the right tool...</span>
          </div>
        )}
      </div>

      {/* Suggested Prompts Bar */}
      {messages.length <= 2 && (
        <div className="px-5 py-2.5 bg-slate-50/50 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800/60 flex items-center gap-2 overflow-x-auto no-scrollbar text-xs">
          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 flex items-center gap-1 shrink-0">
            <Sparkles className="w-3 h-3 text-amber-500" />
            Try:
          </span>
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleSendMessage(prompt)}
              className="px-3 py-1 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-brand-500/60 dark:hover:border-brand-500/60 hover:text-brand-600 dark:hover:text-brand-400 whitespace-nowrap transition text-xs shadow-2xs"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Chat Input Form */}
      <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200/90 dark:border-slate-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="relative flex items-center gap-2"
        >
          <div className="relative flex-1">
            <textarea
              ref={inputRef}
              rows={1}
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Describe what you'd like to accomplish..."
              className="w-full py-3.5 pl-4 pr-12 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 resize-none transition"
            />
          </div>

          <button
            type="submit"
            disabled={!inputQuery.trim()}
            className="w-11 h-11 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 flex items-center justify-center shrink-0 disabled:opacity-30 disabled:cursor-not-allowed transition shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        <div className="flex items-center justify-between mt-2 px-1 text-[11px] text-slate-400 dark:text-slate-500">
          <span>Press Enter to send, Shift+Enter for new line</span>
          <span>iodye v1.0 • Privacy Guaranteed</span>
        </div>
      </div>

      {/* Tool Request Modal */}
      <ToolRequestModal
        isOpen={isRequestModalOpen}
        initialQuery={requestedToolQuery}
        onClose={() => setIsRequestModalOpen(false)}
      />
    </div>
  );
}
