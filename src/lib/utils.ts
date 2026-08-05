import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getFullscreenPortalContainer() {
  if (typeof document === "undefined") return undefined;
  return document.fullscreenElement instanceof HTMLElement
    ? document.fullscreenElement
    : undefined;
}
