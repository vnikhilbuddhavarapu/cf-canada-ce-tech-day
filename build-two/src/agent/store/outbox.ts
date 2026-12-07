import type { OutboxMessage } from "../../shared/contracts";
import { iso, type Sql } from "./sql";

type Row = {
	id: string;
	to_addr: string;
	body: string;
	source: OutboxMessage["source"];
	created_at: number;
};

const toMessage = (r: Row): OutboxMessage => ({
	id: r.id,
	to: r.to_addr,
	body: r.body,
	source: r.source,
	createdAt: iso(r.created_at),
});

/** A simulated outbox: "sent" means written here. Nothing leaves the Worker. */
export class OutboxStore {
	#ready = false;
	constructor(private readonly sql: Sql) {}

	#ensure() {
		if (this.#ready) return;
		this.sql`CREATE TABLE IF NOT EXISTS outbox (
			id TEXT PRIMARY KEY,
			to_addr TEXT NOT NULL,
			body TEXT NOT NULL,
			source TEXT NOT NULL,
			created_at INTEGER NOT NULL,
			operation_id TEXT UNIQUE
		)`;
		this.#ready = true;
	}

	/** Idempotent by operationId, so a retried send never sends twice. */
	save(
		input: { to: string; body: string; source: OutboxMessage["source"] },
		operationId: string,
		now = Date.now(),
	) {
		this.#ensure();
		const [existing] = this.sql<Row>`SELECT * FROM outbox WHERE operation_id = ${operationId}`;
		if (existing) return { message: toMessage(existing), duplicate: true };
		const id = crypto.randomUUID();
		this.sql`INSERT INTO outbox (id, to_addr, body, source, created_at, operation_id)
			VALUES (${id}, ${input.to}, ${input.body}, ${input.source}, ${now}, ${operationId})`;
		return {
			message: toMessage({
				id,
				to_addr: input.to,
				body: input.body,
				source: input.source,
				created_at: now,
			}),
			duplicate: false,
		};
	}

	list(limit = 50): OutboxMessage[] {
		this.#ensure();
		return this.sql<Row>`SELECT * FROM outbox ORDER BY created_at DESC LIMIT ${limit}`.map(
			toMessage,
		);
	}
}
