import { HealthSchema, LinkViewSchema } from "../../src/shared/contracts";

// Plain fetch checks against a deployed shortener, with no test framework, so the same
// file can run from Vitest here and from another Worker that verifies a deployment.

export type LiveCheck = { name: string; ok: boolean; detail: string };

const PROBE_TARGET = "https://example.com/ceday-probe";

export async function runLiveContract(baseUrl: string): Promise<LiveCheck[]> {
	const base = new URL(baseUrl);
	const checks: LiveCheck[] = [];
	const check = (name: string, ok: boolean, detail: string) => {
		checks.push({ name, ok, detail });
		return ok;
	};

	const health = await fetch(new URL("/api/health", base));
	const healthBody = HealthSchema.safeParse(await health.json().catch(() => null));
	check("health", health.ok && healthBody.success, `GET /api/health -> ${health.status}`);
	const store = healthBody.success ? healthBody.data.store : "unknown";
	check("real store", store !== "static", `STORE is "${store}"`);

	const created = await fetch(new URL("/api/links", base), {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({ url: PROBE_TARGET }),
	});
	const link = LinkViewSchema.safeParse(await created.json().catch(() => null));
	if (
		!check("create", created.status === 201 && link.success, `POST /api/links -> ${created.status}`)
	)
		return checks;
	const slug = link.data?.slug ?? "";

	const redirect = await fetch(new URL(`/${slug}`, base), { redirect: "manual" });
	check(
		"redirect",
		redirect.status === 302 && redirect.headers.get("location") === PROBE_TARGET,
		`GET /${slug} -> ${redirect.status} ${redirect.headers.get("location") ?? ""}`,
	);

	const stats = await fetch(new URL(`/api/links/${slug}/stats`, base));
	check("stats", stats.ok, `GET /api/links/${slug}/stats -> ${stats.status}`);

	return checks;
}
