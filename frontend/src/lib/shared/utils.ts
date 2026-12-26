import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Joins class names; a later Tailwind class wins over an earlier one for the same thing. */
export function cn(...classes: ClassValue[]): string {
  return twMerge(clsx(classes));
}

/** Used by the shadcn-svelte components. */
export type WithElementRef<T, E extends HTMLElement = HTMLElement> = T & { ref?: E | null };
