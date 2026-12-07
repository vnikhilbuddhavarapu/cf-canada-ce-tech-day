import { WorkerEntrypoint } from "cloudflare:workers";
import type { Note } from "../../shared/contracts";

export type NotesReaderProps = { notes: Note[] };

// A capability: the sandbox can call list() and nothing else. The notes are a snapshot
// handed over when the run starts, so the sandbox can't write, can't see other
// conversations, and can't reach back into the agent.
export class NotesReader extends WorkerEntrypoint<Env, NotesReaderProps> {
	list(): Note[] {
		return this.ctx.props.notes;
	}
}
