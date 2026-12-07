import { z } from "zod";
import type { NotesStore } from "../store/notes";

// The model picks a tool and fills in its input; this schema is the contract it must meet.
// Anything that doesn't parse is rejected before our code runs.
export const SaveNoteInput = z.object({
	// EXERCISE CP2: Bound title and body using LIMITS. See docs/checkpoints/cp2-tools.md.
	title: z.string(),
	body: z.string(),
});

export function noteTools(notes: NotesStore, onChange: () => void) {
	// EXERCISE CP2: Return saveNote and listNotes tools.
	return {};
}
