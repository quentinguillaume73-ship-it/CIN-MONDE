"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    let updateInterval: ReturnType<typeof setInterval> | undefined;
    let refreshing = false;

    const refreshOnce = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener("controllerchange", refreshOnce);

    const registerAndCheck = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          updateViaCache: "none",
        });

        // Check at startup and whenever the app returns to the foreground.
        await registration.update();

        // Also check periodically while the app remains open.
        if (!updateInterval) {
          updateInterval = setInterval(() => {
            if (document.visibilityState === "visible") {
              registration.update().catch((error) =>
                console.error("CINÉMONDE update check:", error)
              );
            }
          }, 60 * 60 * 1000);
        }
      } catch (error) {
        console.error("CINÉMONDE service worker:", error);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        registerAndCheck();
      }
    };

    registerAndCheck();
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      navigator.serviceWorker.removeEventListener("controllerchange", refreshOnce);
      if (updateInterval) clearInterval(updateInterval);
    };
  }, []);

  return null;
}
