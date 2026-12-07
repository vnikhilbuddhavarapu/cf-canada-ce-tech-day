import { ShieldCheck, ShieldQuestion } from "lucide-react";
import type { AssistantView } from "../../hooks/useAssistant";
import { Button } from "../ui/Button";
import { Empty, Section } from "../ui/Section";

// The approval card. It shows what the server will actually run (the parked action's own
// input), not what the chat transcript says, because that's what the human is approving.
export function ApprovalsSection({ assistant }: { assistant: AssistantView }) {
	const { approvals } = assistant.records;
	return (
		<Section
			title="Approvals"
			icon={ShieldCheck}
			source="durable-pause actions · Durable Object SQLite"
			hint="Parked until a human decides. Survives refreshes, restarts and closed tabs."
		>
			{approvals.length === 0 ? (
				<Empty icon={ShieldQuestion}>Nothing is waiting for you.</Empty>
			) : (
				<ul className="space-y-2">
					{approvals.map((a) => (
						<li
							key={a.executionId}
							className="animate-rise-in rounded-xl border border-warning/40 bg-warning/5 p-3"
						>
							<p className="text-sm font-medium">{a.descriptor.summary}</p>
							<p className="font-mono text-[10.5px] text-ink-faint">
								{a.descriptor.action} · risk {a.descriptor.risk ?? "unknown"}
							</p>
							<pre className="mt-2 max-h-48 overflow-auto rounded-lg border border-line bg-surface-sunken p-2 font-mono text-[11px] leading-5 whitespace-pre-wrap">
								{JSON.stringify(a.descriptor.input, null, 2)}
							</pre>
							<div className="mt-2 flex gap-2">
								<Button size="sm" onClick={() => assistant.actions.approve(a.executionId)}>
									Approve
								</Button>
								<Button
									size="sm"
									variant="secondary"
									onClick={() => assistant.actions.reject(a.executionId)}
								>
									Reject
								</Button>
							</div>
						</li>
					))}
				</ul>
			)}
		</Section>
	);
}
