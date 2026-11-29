import { clsx, type ClassValue } from 'clsx'

// Joint les classes (sans tailwind-merge : aucune classe en conflit ici, et ça allège le site).
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}
