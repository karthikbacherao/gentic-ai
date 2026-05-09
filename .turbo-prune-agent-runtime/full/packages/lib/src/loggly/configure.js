// lib/loggly.js (Server-side configuration)
import LogglyTracker from './tracker';

export const configureLoggly = (options = {}) => {

  LogglyTracker.push({
    logglyKey: process.env.NEXT_PUBLIC_LOGGLY_CUSTOMER_TOKEN,
    sendConsoleErrors: true,
    tag: process.env.NEXT_PUBLIC_LOGGLY_TAG,
    useUtfEncoding: true,
    ...options,
  });

  return LogglyTracker;
};
