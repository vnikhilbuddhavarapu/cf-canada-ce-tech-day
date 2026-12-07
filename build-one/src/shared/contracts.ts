import { z } from "zod";

// Browser-safe contracts only: no bindings, no secrets, no server code.

// Lowercase so "CEday" and "ceday" can't become two different links.
export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,31}$/;

// Paths the app or the UI already uses. A link called "api" would shadow the API.
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
	"api",
	"app",
	"assets",
	"favicon",
	"health",
	"index",
	"static",
]);

export const SlugSchema = z
	.string()
	.trim()
	.toLowerCase()
	.regex(
		SLUG_PATTERN,
		"Use 2-32 lowercase letters, digits or dashes, starting with a letter or digit.",
	)
	.refine((slug) => !RESERVED_SLUGS.has(slug), "That slug is reserved by the app.");

export const CreateLinkInputSchema = z
	.object({
		// Only http(s): a short link must never turn into a javascript: or file: URL.
		url: z.url({ protocol: /^https?$/, error: "Use a full http:// or https:// URL." }).max(2048),
		slug: SlugSchema.optional(),
		expiresInDays: z.number().int().min(1).max(365).optional(),
	})
	.strict();
export type CreateLinkInput = z.infer<typeof CreateLinkInputSchema>;

export const LinkViewSchema = z.object({
	slug: z.string(),
	url: z.string(),
	clicks: z.number().int().nonnegative(),
	createdAt: z.string(),
	expiresAt: z.string().nullable(),
	expired: z.boolean(),
});
export type LinkView = z.infer<typeof LinkViewSchema>;

export const LinkListSchema = z.object({ links: z.array(LinkViewSchema) });

export const HealthSchema = z.object({ ok: z.literal(true), store: z.string() });

export const ErrorBodySchema = z.object({ error: z.string(), message: z.string() });
export type ErrorBody = z.infer<typeof ErrorBodySchema>;
