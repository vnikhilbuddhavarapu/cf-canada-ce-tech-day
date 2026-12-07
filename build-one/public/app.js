// Plain browser JavaScript, no build step. Every value from the API is written with
// textContent, never innerHTML, because link URLs and slugs are user input.

const form = document.querySelector("#create");
const message = document.querySelector("#message");
const tbody = document.querySelector("#links");
const storeLabel = document.querySelector("#store");

function cell(text, className) {
	const td = document.createElement("td");
	td.textContent = text;
	if (className) td.className = className;
	return td;
}

function render(links) {
	const rows = links.map((link) => {
		const tr = document.createElement("tr");
		if (link.expired) tr.className = "expired";
		const shortCell = document.createElement("td");
		const a = document.createElement("a");
		a.href = `/${link.slug}`;
		a.target = "_blank";
		a.rel = "noopener";
		a.textContent = `/${link.slug}`;
		shortCell.append(a);
		const expires = link.expired
			? "expired"
			: link.expiresAt
				? new Date(link.expiresAt).toLocaleString()
				: "never";
		tr.append(shortCell, cell(link.url), cell(String(link.clicks), "number"), cell(expires));
		return tr;
	});
	tbody.replaceChildren(...rows);
}

async function refresh() {
	const res = await fetch("/api/links");
	const body = await res.json();
	if (!res.ok) {
		message.textContent = body.message;
		return;
	}
	render(body.links);
}

form.addEventListener("submit", async (event) => {
	event.preventDefault();
	const data = new FormData(form);
	const input = { url: String(data.get("url")) };
	if (data.get("slug")) input.slug = String(data.get("slug"));
	if (data.get("expiresInDays")) input.expiresInDays = Number(data.get("expiresInDays"));

	const res = await fetch("/api/links", {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify(input),
	});
	const body = await res.json();
	message.textContent = res.ok ? `Created ${location.origin}/${body.slug}` : body.message;
	if (res.ok) form.reset();
	await refresh();
});

const health = await fetch("/api/health").then((res) => res.json());
storeLabel.textContent = health.store ?? health.message;
document.querySelector("#banner").hidden = health.store !== "static";
await refresh();
setInterval(refresh, 2_000);
