import React from 'react';
import { Link } from 'react-router-dom';

interface RichTextProps {
  text: string;
  className?: string;
}

const TOKEN_REGEX = /(https?:\/\/[^\s]+|#[a-zA-Z0-9_]{2,30}|@[a-zA-Z0-9_]{3,24})/g;

export function RichText({ text, className = '' }: RichTextProps) {
  if (!text) return null;

  const parts = text.split(TOKEN_REGEX);

  return (
    <p className={`whitespace-pre-wrap break-words leading-relaxed ${className}`}>
      {parts.map((part, idx) => {
        if (!part) return null;

        if (part.startsWith('#') && /^#[a-zA-Z0-9_]{2,30}$/.test(part)) {
          const tag = part.slice(1).toLowerCase();
          return (
            <Link
              key={idx}
              to={`/explore?tag=${encodeURIComponent(tag)}`}
              onClick={(e) => e.stopPropagation()}
              className="font-medium text-brand-600 hover:underline dark:text-indigo-400"
            >
              {part}
            </Link>
          );
        }

        if (part.startsWith('@') && /^@[a-zA-Z0-9_]{3,24}$/.test(part)) {
          const handle = part.slice(1).toLowerCase();
          return (
            <Link
              key={idx}
              to={`/u/${encodeURIComponent(handle)}`}
              onClick={(e) => e.stopPropagation()}
              className="font-medium text-brand-600 hover:underline dark:text-indigo-400"
            >
              {part}
            </Link>
          );
        }

        if (/^https?:\/\/[^\s]+$/.test(part)) {
          return (
            <a
              key={idx}
              href={part}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-brand-600 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600 dark:text-indigo-400"
            >
              {part}
            </a>
          );
        }

        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </p>
  );
}
