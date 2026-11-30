import React from 'react';
import { ChatInterface } from '@/components/chat/ChatInterface';

export default function HomePage() {
  return (
    <div className="flex-1 flex flex-col justify-center items-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-4xl space-y-6">
        {/* Subtle Brand Header above Chat Window */}
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            What can I help you do today?
          </h1>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
            Describe what you need. iodye finds and launches the right browser tool instantly.
          </p>
        </div>

        {/* Central Chat Interface */}
        <ChatInterface />
      </div>
    </div>
  );
}
