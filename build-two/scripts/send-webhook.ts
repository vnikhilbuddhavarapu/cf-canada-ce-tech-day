import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readDevVars, root } from "./lib/project.ts";

// Signs and sends a sample support ticket to the agent's webhook, the way a real ticketing
// system would. Usage: npm run send:webhook [-- <base-url>] (default http://localhost:5173)

const baseUrl = process.argv[2] ?? process.env.E2E_BASE_URL ?? "http://localhost:5173";
const secret = readDevVars().WEBHOOK_SECRET ?? process.env.WEBHOOK_SECRET;
if (!secret) {
	console.error("WEBHOOK_SECRET is not set. Add it to .dev.vars (see .dev.vars.example).");
	process.exit(1);
}

const ticket = JSON.parse(
	readFileSync(join(root, "tests/fixtures/inbound/webhook-ticket.json"), "utf8"),
);
const body = JSON.stringify({ id: `ticket-${randomUUID()}`, ...ticket });
const timestamp = String(Math.floor(Date.now() / 1000));
const signature = `sha256=${createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex")}`;

const res = await fetch(new URL("/api/inbound/webhook", baseUrl), {
	method: "POST",
	headers: {
		"content-type": "application/json",
		"x-ceday-timestamp": timestamp,
		"x-ceday-signature": signature,
	},
	body,
});
console.log(`POST /api/inbound/webhook -> ${res.status} ${await res.text()}`);
if (!res.ok) process.exit(1);
console.log(
	"Open the app, switch to the instance for this sender, and look at the Inbox and Outbox tabs.",
);
