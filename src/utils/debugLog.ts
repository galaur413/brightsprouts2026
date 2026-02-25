type Level = 'info' | 'warn' | 'error';
type LogEntry = { time: string; msg: string; level: Level };
type Listener = () => void;

const MAX_ENTRIES = 50;
const entries: LogEntry[] = [];
const listeners = new Set<Listener>();

const ts = () => {
  const d = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const stringify = (...args: unknown[]) =>
  args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');

const push = (level: Level, ...args: unknown[]) => {
  // Keep console output for Xcode
  if (level === 'warn') console.warn(...args);
  else if (level === 'error') console.error(...args);
  else console.log(...args);

  entries.push({ time: ts(), msg: stringify(...args), level });
  if (entries.length > MAX_ENTRIES) entries.shift();
  listeners.forEach((l) => l());
};

export const debugLog = {
  info: (...args: unknown[]) => push('info', ...args),
  warn: (...args: unknown[]) => push('warn', ...args),
  error: (...args: unknown[]) => push('error', ...args),
  getEntries: (): LogEntry[] => entries,
  subscribe: (listener: Listener) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  clear: () => {
    entries.length = 0;
    listeners.forEach((l) => l());
  },
};
