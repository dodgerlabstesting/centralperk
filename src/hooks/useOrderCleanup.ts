import { useEffect, useRef } from 'react';

/**
 * Custom hook that triggers automatic cleanup of expired pending orders
 * Runs every 5 minutes and deletes orders older than 1 hour with payment_verification_pending status
 */
export function useOrderCleanup() {
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isRunningRef = useRef(false);

  useEffect(() => {
    async function cleanupExpiredOrders() {
      // Prevent concurrent cleanup requests
      if (isRunningRef.current) {
        return;
      }

      // Skip if document is hidden (tab not active)
      if (document.hidden) {
        return;
      }

      isRunningRef.current = true;

      try {
        console.log('[Cleanup Hook] Starting cleanup request...');
        
        const response = await fetch('/api/cleanup-pending-orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        const data = await response.json();

        console.log('[Cleanup Hook] Response:', data);

        if (data.success && data.deletedCount > 0) {
          console.log(
            `[Cleanup] Removed ${data.deletedCount} expired payment verification order(s)`
          );
        } else if (data.success) {
          console.log('[Cleanup] No expired orders found');
        }
      } catch (error) {
        console.error('[Cleanup] Error during order cleanup:', error);
      } finally {
        isRunningRef.current = false;
      }
    }

    // Run cleanup immediately on mount
    cleanupExpiredOrders();

    // Set up interval to run cleanup every 5 minutes (300000ms)
    intervalRef.current = setInterval(() => {
      cleanupExpiredOrders();
    }, 5 * 60 * 1000);

    // Cleanup on unmount
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, []);
}
