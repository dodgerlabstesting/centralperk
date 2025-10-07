"use client";

import { useOrderCleanup } from "@/hooks/useOrderCleanup";

/**
 * Global component that runs automatic cleanup of expired orders
 * This component should be included in the root layout to ensure
 * cleanup runs across the entire application
 */
export function GlobalOrderCleanup() {
  useOrderCleanup();
  return null; // This component doesn't render anything
}
