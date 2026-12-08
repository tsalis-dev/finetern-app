import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export default function useReduceMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo?.isReduceMotionEnabled?.()
      .then(enabled => { if (mounted) setReduced(Boolean(enabled)); })
      .catch(() => {});
    const subscription = AccessibilityInfo?.addEventListener?.('reduceMotionChanged', enabled => {
      if (mounted) setReduced(Boolean(enabled));
    });
    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);

  return reduced;
}
