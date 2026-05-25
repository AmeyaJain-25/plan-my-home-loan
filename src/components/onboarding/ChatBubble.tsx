import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface ChatBubbleProps {
  role: 'app' | 'user';
  children: ReactNode;
}

export default function ChatBubble({ role, children }: ChatBubbleProps) {
  const isApp = role === 'app';
  return (
    <motion.div
      initial={{ opacity: 0, x: isApp ? -12 : 12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex ${isApp ? 'justify-start' : 'justify-end'} mb-3`}
    >
      <div
        className={`max-w-[90%] md:max-w-[75%] px-4 py-3 rounded-[18px] text-sm ${
          isApp
            ? 'bg-[var(--color-chat-app)] text-[var(--color-text-primary)]'
            : 'bg-[var(--color-chat-bubble)] border border-[var(--color-border)] shadow-[var(--shadow-card)]'
        }`}
      >
        {children}
      </div>
    </motion.div>
  );
}
