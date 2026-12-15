"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Client controls render in the first HTML, before their click handlers exist.
 * Until hydration commits, the shell is inert so a click cannot land on a control
 * and disappear. The flag lives in React so a later render does not put the
 * shell back to inert. Playwright waits for the control to receive events, so
 * the first accepted click is the one React can keep.
 */
export function ReadyRoot({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // The effect runs after listeners are attached. React state, not a DOM write,
    // has to record that, or the next render would mark the shell inert again.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydration gate must survive later renders
    setReady(true);
  }, []);
  return (
    <div className="app-root" inert={ready ? undefined : true} data-ready={ready ? "true" : "false"}>
      {children}
    </div>
  );
}
