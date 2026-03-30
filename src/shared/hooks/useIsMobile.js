import { useState, useEffect } from 'react';

/**
 * Hook som returnerer true hvis vindusbredden er under breakpoint.
 * @param {number} bp - Breakpoint i px (default: 768)
 */
export function useIsMobile(bp = 768) {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < bp : false
  );

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < bp);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, [bp]);

  return isMobile;
}
