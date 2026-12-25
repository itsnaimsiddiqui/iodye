'use client';

import React from 'react';
import {
  FileText,
  QrCode,
  Wrench,
  Crop,
  Image as ImageIcon,
  ArrowLeftRight,
  Video,
  Shapes,
  PenTool,
  Keyboard,
  Briefcase,
  Sparkles,
} from 'lucide-react';
import { Tool } from '@/types/tool';

interface ToolIconProps {
  icon: Tool['icon'];
  className?: string;
}

/**
 * Single source of truth rendering Lucide icons from Tool['icon'] metadata.
 */
export function ToolIcon({ icon, className = 'w-4 h-4' }: ToolIconProps) {
  switch (icon) {
    case 'FileText':
      return <FileText className={className} />;
    case 'QrCode':
      return <QrCode className={className} />;
    case 'Crop':
      return <Crop className={className} />;
    case 'Image':
      return <ImageIcon className={className} />;
    case 'ArrowLeftRight':
      return <ArrowLeftRight className={className} />;
    case 'Video':
      return <Video className={className} />;
    case 'Shapes':
      return <Shapes className={className} />;
    case 'PenTool':
      return <PenTool className={className} />;
    case 'Keyboard':
      return <Keyboard className={className} />;
    case 'Briefcase':
      return <Briefcase className={className} />;
    case 'Wrench':
      return <Wrench className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}
