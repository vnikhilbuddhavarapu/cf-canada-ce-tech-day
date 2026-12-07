import { Inbox, Mail, Send } from "lucide-react";
import type { InboxMessage, OutboxMessage } from "../../../shared/contracts";
import { Badge } from "../ui/Badge";
import { Empty, Section } from "../ui/Section";

export function OutboxSection({ messages }: { messages: OutboxMessage[] }) {
	return (
		<Section
			title="Outbox"
			icon={Send}
			source="simulated · Durable Object SQLite"
			hint="Everything the agent sent. Simulated: nothing leaves the Worker."
		>
			{messages.length === 0 ? (
				<Empty icon={Mail}>Nothing sent yet.</Empty>
			) : (
				<ul className="space-y-2">
					{messages.map((m) => (
						<li
							key={m.id}
							className="animate-rise-in rounded-xl border border-line bg-surface-sunken/50 p-3"
						>
							<div className="flex items-center justify-between gap-2">
								<p className="truncate text-sm font-medium">To {m.to}</p>
								<Badge tone={m.source === "approved" ? "success" : "accent"}>{m.source}</Badge>
							</div>
							<p className="mt-1 line-clamp-4 text-xs leading-5 whitespace-pre-wrap text-ink-muted">
								{m.body}
							</p>
						</li>
					))}
				</ul>
			)}
		</Section>
	);
}

export function InboxSection({ messages }: { messages: InboxMessage[] }) {
	return (
		<Section
			title="Inbox"
			icon={Inbox}
			source="inbound channels · Durable Object SQLite"
			hint="Requests that arrived without a chat window. Each delivery is recorded once."
		>
			{messages.length === 0 ? (
				<Empty icon={Inbox}>No inbound messages. Try npm run send:webhook.</Empty>
			) : (
				<ul className="space-y-2">
					{messages.map((m) => (
						<li
							key={m.key}
							className="animate-rise-in rounded-xl border border-line bg-surface-sunken/50 p-3"
						>
							<div className="flex items-center justify-between gap-2">
								<p className="truncate text-sm font-medium">From {m.from}</p>
								<Badge tone="accent">{m.channel}</Badge>
							</div>
							<p className="mt-1 line-clamp-4 text-xs leading-5 whitespace-pre-wrap text-ink-muted">
								{m.text}
							</p>
						</li>
					))}
				</ul>
			)}
		</Section>
	);
}
