import axios from 'axios';
const LOGGLY_INPUT_PREFIX = (protocol) => `http${protocol === 'https:' ? 's' : ''}://`;
const LOGGLY_COLLECTOR_DOMAIN = 'logs-01.loggly.com';
const LOGGLY_SESSION_KEY = 'logglytrackingsession';
const LOGGLY_SESSION_KEY_LENGTH = LOGGLY_SESSION_KEY.length + 1;
const LOGGLY_PROXY_DOMAIN = 'loggly';

function uuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

class LogglyTracker {
    constructor(key, tag) {
        this.key = key ?? false;
        this.sendConsoleErrors = false;
        this.tag = tag ?? 'jslogger';
        this.useDomainProxy = false;
        this.useUtfEncoding = false;
        this.session_id = null;
				this.setKey(key);
    }

    setSession(session_id) {
        if (session_id) {
            this.session_id = session_id;
            this.setCookie(this.session_id);
        } else if (!this.session_id) {
            this.session_id = this.readCookie();
            if (!this.session_id) {
                this.session_id = uuid();
                this.setCookie(this.session_id);
            }
        }
    }

    setKey(key) {
        this.key = key;
        this.setSession();
        this.setInputUrl();
    }

    setTag(tag) {
        this.tag = tag;
    }

    setDomainProxy(useDomainProxy) {
        this.useDomainProxy = useDomainProxy;
        this.setInputUrl();
    }

    setUtfEncoding(useUtfEncoding) {
        this.useUtfEncoding = useUtfEncoding;
    }

    setSendConsoleError(sendConsoleErrors) {
        this.sendConsoleErrors = sendConsoleErrors;

        if (this.sendConsoleErrors) {
            const _onerror = console.error;

            console.error = (msg, ...args) => {
                this.push({ 
                    category: 'BrowserJsException',
                    exception: {
                        message: msg,
                        stack: args.join('\n')
                    }
                });

                if (_onerror && typeof _onerror === 'function') {
                    _onerror.apply(console, [msg, ...args]);
                }
            };
        }
    }

    setInputUrl() {
        const protocol = typeof window !== 'undefined' ? window.location.protocol : 'http:';
        const host = this.useDomainProxy ? window.location.host : LOGGLY_COLLECTOR_DOMAIN;

        this.inputUrl = `${LOGGLY_INPUT_PREFIX(protocol)}${host}/inputs/${this.key}/tag/${this.tag}`;
				//console.log('setting input url - ', this.inputUrl);
    }

    info(msg, ...args) {
				const data = args?.length > 0 ? { text: msg, data: args } : msg;
				console.log('info: ', data);
        tracker.push({ data, level: 'info', once: false });
    }

    warn(data, once = false) {
				console.log('warn: ', data);
        tracker.push({ data, level: 'warn', once });
    };

    error(err, data = {}, once = false) {
				console.log('error: ', err, data);
        tracker.push({
            data,
            level: 'error',
            file: err.fileName || err.filename,
            line: err.lineNumber || err.lineno,
            column: err.colno,
            message: err.message,
            stack: err.stack || (err.error ? err.error.stack : undefined),
            once
        });
		}

    push(data) {
				/* skip server side logging for now. fix this later */
        if (typeof window === 'undefined' || !data ||
						(typeof data !== 'object' && typeof data !== 'string')) 
					return;

        if (typeof data === 'string') {
            data = { text: data };
        }

        if (!this.key) return;

        data.sessionId = this.session_id;

				axios.post(this.inputUrl, JSON.stringify(data), {
				  headers: {
				    'Content-Type': this.useUtfEncoding
				      ? 'text/plain; charset=utf-8'
				      : 'text/plain'
				  }
				})
				.then((response) => {
				  console.log('Success:', response.data);
				})
				.catch((error) => {
				  console.error('Error:', error);
				});
				/*
        try {
            fetch(this.inputUrl, {
                method: 'POST',
                headers: { 
									'Content-Type': this.useUtfEncoding ? 'text/plain; charset=utf-8' : 'text/plain'
								},
                body: JSON.stringify(data),
            });
        } catch (error) {
            console.error('Failed to log to Loggly:', error);
        }

*/
/*

        try {
            const xmlHttp = new XMLHttpRequest();
            xmlHttp.open('POST', this.inputUrl, true);
            xmlHttp.setRequestHeader(
						'Content-Type', this.useUtfEncoding ? 'text/plain; charset=utf-8' : 'text/plain'
						);
            xmlHttp.send(JSON.stringify(data));
        } catch (ex) {
            console.log("Failed to log to Loggly due to this exception:", ex);
            console.log("Failed log data:", data);
        }
*/
    }

    readCookie() {
        if (typeof document === 'undefined') return null;
        
        const cookie = document.cookie;
        const i = cookie.indexOf(LOGGLY_SESSION_KEY);

        if (i < 0) return null;

        const end = cookie.indexOf(';', i + 1);
        return cookie.slice(i + LOGGLY_SESSION_KEY_LENGTH, end < 0 ? cookie.length : end);
    }

    setCookie(value) {
        if (typeof document !== 'undefined') {
            document.cookie = `${LOGGLY_SESSION_KEY}=${value}`;
        }
    }
}

const tracker = new LogglyTracker(
	process.env.NEXT_PUBLIC_LOGGLY_CUSTOMER_TOKEN,
	process.env.NEXT_PUBLIC_LOGGLY_TAG);

if (typeof window !== 'undefined') {
    window._LTracker = tracker;
    window.LogglyTracker = LogglyTracker;
}

export default tracker;

