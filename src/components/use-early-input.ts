import { useEffectEvent, useLayoutEffect } from "react";

/**
 * Catches what someone enters before the page's JavaScript arrives. React keeps it
 * on the control but never calls onChange, so the sums miss it and the next render
 * can wipe it.
 * @param report - Passes on the control's value if it isn't the one in state
 */
export function useEarlyInput(report: () => void) {
  const onStart = useEffectEvent(report);
  // Before paint, and before any render that would put the old value back
  useLayoutEffect(() => {
    onStart();
  }, []);
}
