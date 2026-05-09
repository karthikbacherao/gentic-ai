'use client';
import { createContext, useContext, useCallback, useEffect, useMemo } from 'react';
import logglyTracker from './tracker';

const LogglyContext = createContext();

export const LogglyProvider = ({ children, options, providers }) => {
    const tracker = useMemo(() => {
        logglyTracker.setKey(process.env.NEXT_PUBLIC_LOGGLY_CUSTOMER_TOKEN);
        logglyTracker.setTag(process.env.NEXT_PUBLIC_LOGGLY_TAG || 'jslogger');
        logglyTracker.setSendConsoleError(true);
        return logglyTracker;
    }, [options]);

    const info = useCallback((msg, ...args) => {
				const data = args?.length > 0 ? { text: msg, data: args } : msg;
        tracker.push({ data, level: 'info', once: false });
				console.log('info: ', data);
    }, [tracker]);

    const warn = useCallback((msg, ...args) => {
				const data = args?.length > 0 ? { text: msg, data: args } : msg;
        tracker.push({ data, level: 'warn', once });
				console.log(`warn: `, data);
    }, [tracker]);

    const error = useCallback((err, data = {}, once = false) => {
        tracker.push({
            ...data,
            level: 'error',
            file: err.fileName || err.filename,
            line: err.lineNumber || err.lineno,
            column: err.colno,
            message: err.message,
            stack: err.stack || (err.error ? err.error.stack : undefined),
            once
        });
				console.log(`error: `, err, data);
    }, [tracker]);

    useEffect(() => {
        tracker.setSendConsoleError(true);
    }, [tracker]);

    return (
        <LogglyContext.Provider value={{ tracker, info, warn, error }}>
            {children}
        </LogglyContext.Provider>
    );
};

export const useLoggly = () => {
    return useContext(LogglyContext);
};


 /*
'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { Provider } from './context';
import { configureLoggly } from './configure';

let previous;

const logFn = (instance, level, data, providers, once = false) => {
  if (!instance.key) return;

  if (typeof data !== 'object') {
    data = { data: JSON.stringify(data) };
  }

  Object.entries(providers).forEach(([key, callback]) => {
    data = {
      ...data,
      ...callback(instance, key, level, data),
    };
  });

  if (
    !once ||
    !previous ||
    previous.data.column !== data.column ||
    previous.data.file !== data.file ||
    previous.data.line !== data.line ||
    previous.data.message !== data.message ||
    previous.level !== level
  ) {
    instance.track({ ...data, level });
  }

  previous = { data, level };
};

const LogglyProvider = ({ children, options, providers }) => {
  const instance = useMemo(() => configureLoggly(options), [options]);

  providers = useMemo(
    () => ({
      ...providers,
      url: () => ({ url: window.location.href }),
      userAgent: () => ({ userAgent: window.navigator.userAgent }),
    }),
    [providers]
  );

  const info = useCallback((data, once = false) => {
    logFn(instance, 'info', data, providers, once);
  }, [providers]);

  const warn = useCallback((data, once = false) => {
    logFn(instance, 'warn', data, providers, once);
  }, [providers]);

  const error = useCallback((err, data = {}, once = false) => {
    logFn(
      instance,
      'error',
      {
        ...data,
        file: err.fileName || err.filename,
        line: err.lineNumber || err.lineno,
        column: err.colno,
        message: err.message,
        stack: err.stack || (err.error ? err.error.stack : undefined),
      },
      providers,
      once
    );
  }, [providers]);

  const globalErrorHandler = useCallback(
    (err) => error(err, undefined, true),
    [error]
  );

  useEffect(() => {
    if (options.sendConsoleErrors) {
      window.addEventListener('error', globalErrorHandler);
    }

    return () => {
      window.removeEventListener('error', globalErrorHandler);
    };
  }, [globalErrorHandler, options]);

  return (
    <Provider value={{ error, info, instance, providers, warn }}>
      {children}
    </Provider>
  );
};

export default LogglyProvider;
*/
