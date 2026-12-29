import { cn } from '@/lib/utils';

/** First letters of a person's name; the full name is always written next to it. */
export function Initials({ name, className }: { name: string; className?: string }) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toLocaleUpperCase('tr-TR');
  return (
    <span
      aria-hidden="true"
      data-initials={letters}
      className={cn(
        'grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/15 text-[11px] font-bold text-primary before:content-[attr(data-initials)]',
        className
      )}
    />
  );
}
