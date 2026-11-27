import * as React from 'react'
import { cn } from '@/lib/utils'

// Bouton minimal (remplace le bouton shadcn dont dépend icon-cloud).
type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'outline' | 'ghost'; size?: 'icon' | 'sm' }
export function Button({ className, variant = 'outline', size = 'sm', ...props }: Props) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-full text-sm transition-colors',
        variant === 'outline' && 'border border-[var(--hair)] bg-transparent hover:bg-[var(--soft)]',
        size === 'icon' ? 'h-8 w-8' : 'h-8 px-3',
        className,
      )}
      {...props}
    />
  )
}
