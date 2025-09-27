'use client';
import { useEffect, useState } from "react";

export function useProviders() {
  const [providers, setProviders] = useState<Record<string, any> | null>(null);

  useEffect(() => {
    const fetchProviders = async () => {
      const res = await fetch("/api/auth/providers");
      const data = await res.json();
      setProviders(data);
    };

    fetchProviders();
  }, []);

  return providers;
}
