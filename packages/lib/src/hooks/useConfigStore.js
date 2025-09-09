import { useState, useEffect } from "react";
import serverLogger from '@repo/lib/loggly/server';

export function useConfigStore(storeType = "prisma", defaultConfig) {
  const [config, setConfig] = useState(defaultConfig);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchConfig = async (tenantId, userId, key) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/config", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type: 'GET', tenantId, userId, key, storeType }),
      });
      const result = await response.json();

      if (result.success) {
				if (result?.data) {
					setConfig(JSON.parse(result.data));
				}
        //setConfig(result?.data ? JSON.parse(result.data) : null);
        //serverLogger.info(`Config fetched successfully for key: ${key}`);
      } else {
        throw new Error(result.message || "Failed to fetch configuration");
      }
    } catch (err) {
      serverLogger.error("Error fetching configuration", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async (tenantId, userId, key, value) => {
    setLoading(true);
    setError(null);

    try {

			//serverLogger.info('saving config - ', tenantId, userId, key, value);
      const response = await fetch("/api/config", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type: 'SET', tenantId, userId, key, value, storeType }),
      });
      const result = await response.json();

      if (result.success) {
        serverLogger.info(`Config saved successfully for key: ${key}`);
        setConfig(JSON.parse(value));
      } else {
        throw new Error(result.message || "Failed to save configuration");
      }
    } catch (err) {
      serverLogger.error("Error saving configuration", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return { config, fetchConfig, saveConfig, loading, error };
}
