import { LIMITS } from "../shared/contracts";
import type { InboundMessage } from "./types";

// Email uses the Agents SDK's built-in path instead of our pipeline: the Worker's email()
// handler calls routeAgentEmail, which picks the agent instance from the recipient address
// (support@your-domain -> instance "support") and calls onEmail. Cloudflare Email Routing
// has already checked SPF/DKIM before the Worker sees the message, and Message-ID is the
// dedupe key because mail servers retry too.
export function emailToInbound(email: {
	from: string;
	to: string;
	messageId: string | null;
	subject: string;
	text: string;
	receivedAt: number;
}): InboundMessage {
	return {
		channel: "email",
		messageId: email.messageId ?? `${email.from}:${email.subject}:${email.receivedAt}`,
		from: email.from,
		to: email.from,
		text: `${email.subject}\n\n${email.text}`.slice(0, LIMITS.inboundText),
		receivedAt: email.receivedAt,
	};
}
