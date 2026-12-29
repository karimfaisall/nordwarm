'use client';

import { RotateCcw } from 'lucide-react';
import { useConversation } from '@/conversation/conversation-provider';
import { useDictionary } from '@/i18n/use-dictionary';
import buttons from '@/ui/button.module.css';

export function StartAgainButton() {
  const { support } = useDictionary();
  const { startAgain } = useConversation();
  return (
    <button type="button" className={buttons.small} onClick={startAgain}>
      <RotateCcw size={16} />
      {support.startAgain}
    </button>
  );
}
