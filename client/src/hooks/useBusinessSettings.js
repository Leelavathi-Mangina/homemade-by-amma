"use client";

import { useEffect, useState } from "react";
import { getBusinessSettings } from "../lib/api/businessSettings";

export default function useBusinessSettings() {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    getBusinessSettings(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setSettings(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSettings(null);
      });

    return () => controller.abort();
  }, []);

  return settings;
}
