import type { Channel, InboxMessage } from "../../shared/contracts";
import { iso, type Sql } from "./sql";

type Row = { key: string; channel: Channel; from_addr: string; text: string; received_at: number };

const toMessage = (r: Row): InboxMessage => ({
	key: r.key,
	channel: r.channel,
	from: r.from_addr,
	text: r.text,
	receivedAt: iso(r.received_at),
});

/** Requests that arrived without a chat window: webhooks, Slack, email, schedules. */
export class InboxStore {
	#ready = false;
	constructor(private readonly sql: Sql) {}

	#ensure() {
		if (this.#ready) return;
		this.sql`CREATE TABLE IF NOT EXISTS inbox (
			key TEXT PRIMARY KEY,
			channel TEXT NOT NULL,
			from_addr TEXT NOT NULL,
			text TEXT NOT NULL,
			received_at INTEGER NOT NULL
		)`;
		this.#ready = true;
	}

	/** Records the message under `key` unless that key was seen before. True means first time. */
	recordOnce(key: string, m: { channel: Channel; from: string; text: string; receivedAt: number }) {
		this.#ensure();
		// The primary key makes "seen before?" and "remember it" one atomic step.
		const [row] = this.sql<{
			key: string;
		}>`INSERT INTO inbox (key, channel, from_addr, text, received_at)
			VALUES (${key}, ${m.channel}, ${m.from}, ${m.text}, ${m.receivedAt})
			ON CONFLICT (key) DO NOTHING RETURNING key`;
		return row !== undefined;
	}

	list(limit = 50): InboxMessage[] {
		this.#ensure();
		return this.sql<Row>`SELECT * FROM inbox ORDER BY received_at DESC LIMIT ${limit}`.map(
			toMessage,
		);
	}
}
