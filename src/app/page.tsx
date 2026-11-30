import React from 'react';
import { ChatInterface } from '@/components/chat/ChatInterface';

export default function HomePage() {
  return (
    <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-6 py-6 sm:py-10">
      <ChatInterface />
    </div>
  );
}
