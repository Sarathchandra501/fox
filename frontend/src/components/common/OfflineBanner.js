import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

/**
 * Non-blocking offline banner: keeps whatever the user has already loaded on screen
 * and informs them clearly when the network connection drops.
 */
const OfflineBanner = () => {
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );

  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-[95] bg-amber-950/95 border-b border-amber-400/40 text-amber-100 px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 text-center backdrop-blur-md print:hidden"
    >
      <WifiOff className="w-4 h-4 text-[#e0a648] shrink-0" aria-hidden="true" />
      <span>
        You are offline — showing your last loaded view. Reconnect to save or sync new changes.
      </span>
    </div>
  );
};

export default OfflineBanner;
