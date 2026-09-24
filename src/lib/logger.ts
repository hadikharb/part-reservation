import "server-only";

type LogContext = Record<string, unknown>;

const redact = (value: unknown): unknown => {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(redact);
  const output: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    output[key] = /password|token|secret|authorization|cookie/i.test(key)
      ? "[REDACTED]"
      : redact(item);
  }
  return output;
};

export const logger = {
  info(event: string, context: LogContext = {}) {
    console.info(JSON.stringify({ level: "info", event, ...(redact(context) as LogContext) }));
  },
  warn(event: string, context: LogContext = {}) {
    console.warn(JSON.stringify({ level: "warn", event, ...(redact(context) as LogContext) }));
  },
  error(event: string, error: unknown, context: LogContext = {}) {
    const details =
      error instanceof Error
        ? { name: error.name, message: error.message, stack: error.stack }
        : { error };
    console.error(
      JSON.stringify({ level: "error", event, ...details, ...(redact(context) as LogContext) }),
    );
  },
};
