export type LogField = string | number | boolean | null;
export type LogFields = Record<string, LogField>;

// Workers Logs indexes JSON fields, so one object per line makes every field queryable.
// Callers pass named fields, never whole requests, so URLs, IPs and bodies stay out of logs.
export function log(event: string, fields: LogFields = {}): void {
	console.log(JSON.stringify({ level: "info", event, ...fields }));
}

export function logError(event: string, error: unknown, fields: LogFields = {}): void {
	const message = error instanceof Error ? error.message : String(error);
	console.error(JSON.stringify({ level: "error", event, error: message, ...fields }));
}
