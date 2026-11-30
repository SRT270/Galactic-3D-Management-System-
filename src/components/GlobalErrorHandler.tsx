"use client";

import * as React from "react";

/**
 * GlobalErrorHandler captures unhandled rejections that reject with a raw DOM Event
 * or non-Error object and prevents Next.js's dev overlay from crashing with "[object Event]".
 */
export function GlobalErrorHandler() {
  React.useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event?.reason;

      // Check if reason is an Event instance or event-like object (isTrusted, etc.)
      const isEventLike =
        reason instanceof Event ||
        (reason &&
          typeof reason === "object" &&
          ("isTrusted" in reason || reason.constructor?.name?.includes("Event")));

      if (isEventLike) {
        event.preventDefault();
        event.stopImmediatePropagation?.();
        console.warn("Handled unhandled DOM Event rejection:", reason);
      }
    };

    // Capture phase listener to intercept before Next.js error overlay
    window.addEventListener("unhandledrejection", handleUnhandledRejection, true);

    return () => {
      window.removeEventListener("unhandledrejection", handleUnhandledRejection, true);
    };
  }, []);

  return null;
}
