'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { DonateModal } from './DonateModal';

interface DonateContextType {
  openDonate: (toolName?: string) => void;
  triggerActionDonatePrompt: (toolName?: string) => void;
  closeDonate: () => void;
}

const DonateContext = createContext<DonateContextType>({
  openDonate: () => {},
  triggerActionDonatePrompt: () => {},
  closeDonate: () => {},
});

const COOLDOWN_HOURS = 24;

export function DonateProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeToolName, setActiveToolName] = useState<string | undefined>(undefined);

  const openDonate = useCallback((toolName?: string) => {
    setActiveToolName(toolName);
    setIsOpen(true);
  }, []);

  const closeDonate = useCallback(() => {
    setIsOpen(false);
  }, []);

  const triggerActionDonatePrompt = useCallback((toolName?: string) => {
    try {
      const lastDismissed = localStorage.getItem('iodye_donate_dismissed');
      if (lastDismissed) {
        const timeDiff = Date.now() - parseInt(lastDismissed, 10);
        const hoursPassed = timeDiff / (1000 * 60 * 60);
        if (hoursPassed < COOLDOWN_HOURS) {
          // User already dismissed or donated within 24h, respect their focus
          return;
        }
      }
    } catch {
      // Ignore
    }

    // Trigger after a gentle 700ms micro-delay so download or copy completes first
    setTimeout(() => {
      setActiveToolName(toolName);
      setIsOpen(true);
    }, 700);
  }, []);

  return (
    <DonateContext.Provider value={{ openDonate, triggerActionDonatePrompt, closeDonate }}>
      {children}
      <DonateModal isOpen={isOpen} onClose={closeDonate} toolName={activeToolName} />
    </DonateContext.Provider>
  );
}

export function useDonate() {
  return useContext(DonateContext);
}
