'use client';

import { useEffect, useCallback } from 'react';
import { useLoggly } from './context';

const LogglyClient = ({ error, warn, info }) => {
  const overrideConsole = useCallback(() => {
    const originalConsole = { ...console };

    console.log = (...args) => {
      info(args);
      originalConsole.log(...args);
    };

    console.warn = (...args) => {
      warn(args);
      originalConsole.warn(...args);
    };

    console.error = (...args) => {
      error(new Error(args[0]), { args });
      originalConsole.error(...args);
    };

    console.info = (...args) => {
      info(args);
      originalConsole.info(...args);
    };
  }, [info, warn, error]);

  useEffect(() => {
    overrideConsole();
/*
    window.addEventListener('error', (err) => error(err, undefined, true));
    window.addEventListener('unhandledrejection', (event) =>
      error(event.reason, undefined, true)
    );

    return () => {
      window.removeEventListener('error', (err) => error(err, undefined, true));
      window.removeEventListener('unhandledrejection', (event) =>
        error(event.reason, undefined, true)
      );
    };
		*/
  }, [error, overrideConsole]);

  return null;
};

export default LogglyClient;

