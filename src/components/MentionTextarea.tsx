import { useState, useRef, useCallback, useEffect } from 'react';
import type { TeamMember } from '@/types';
import { cn } from '@/lib/utils';

interface MentionTextareaProps {
  value: string;
  onChange: (value: string) => void;
  members: TeamMember[];
  placeholder?: string;
  rows?: number;
  className?: string;
}

export function MentionTextarea({ value, onChange, members, placeholder, rows = 3, className }: MentionTextareaProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [query, setQuery] = useState('');
  const [mentionStart, setMentionStart] = useState(-1);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const filtered = members.filter(m =>
    m.name.toLowerCase().includes(query.toLowerCase())
  );

  const handleInput = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const cursor = e.target.selectionStart ?? val.length;
    onChange(val);

    // Find @ before cursor
    const textBefore = val.slice(0, cursor);
    const atIndex = textBefore.lastIndexOf('@');

    if (atIndex >= 0) {
      const afterAt = textBefore.slice(atIndex + 1);
      // Only show if no space break (allow spaces in names)
      if (afterAt.length <= 30 && (atIndex === 0 || /\s/.test(val[atIndex - 1]))) {
        setMentionStart(atIndex);
        setQuery(afterAt);
        setShowDropdown(true);
        setSelectedIndex(0);
        return;
      }
    }
    setShowDropdown(false);
  }, [onChange]);

  const insertMention = useCallback((member: TeamMember) => {
    const before = value.slice(0, mentionStart);
    const after = value.slice(mentionStart + 1 + query.length);
    const newValue = `${before}@${member.name} ${after}`;
    onChange(newValue);
    setShowDropdown(false);

    // Restore focus
    setTimeout(() => {
      const pos = mentionStart + member.name.length + 2;
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(pos, pos);
    }, 0);
  }, [value, mentionStart, query, onChange]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!showDropdown || filtered.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(i => (i + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(i => (i - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      insertMention(filtered[selectedIndex]);
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    }
  }, [showDropdown, filtered, selectedIndex, insertMention]);

  // Close on blur (with delay for click)
  const handleBlur = useCallback(() => {
    setTimeout(() => setShowDropdown(false), 150);
  }, []);

  return (
    <div className="relative">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={placeholder}
        rows={rows}
        className={cn(
          "flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
      />

      {showDropdown && filtered.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1 z-dropdown rounded-md border border-border bg-popover shadow-md overflow-hidden">
          {filtered.map((member, i) => (
            <button
              key={member.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                insertMention(member);
              }}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors',
                i === selectedIndex ? 'bg-accent text-accent-foreground' : 'text-popover-foreground hover:bg-accent/50'
              )}
            >
              <div className="flex h-10 w-10 sm:h-10 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-medium shrink-0">
                {member.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
              </div>
              <div className="min-w-0">
                <p className="font-medium truncate">{member.name}</p>
                <p className="text-xs text-muted-foreground truncate">{member.role}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
