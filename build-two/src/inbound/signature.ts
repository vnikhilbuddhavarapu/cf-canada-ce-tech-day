// Shared crypto for signed webhooks. HMAC proves the sender knows the shared secret; the
// timestamp check stops someone replaying a captured request later.

export const MAX_SIGNATURE_AGE_SECONDS = 5 * 60;

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
	const key = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);
	const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
	return [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Compares in constant time, so response timing doesn't reveal how much of a guess was right.
export function timingSafeEqual(a: string, b: string): boolean {
	const left = new TextEncoder().encode(a);
	const right = new TextEncoder().encode(b);
	if (left.byteLength !== right.byteLength) return false;
	let diff = 0;
	for (let i = 0; i < left.byteLength; i++) diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
	return diff === 0;
}

export function isFresh(timestampSeconds: string | null, now: number): boolean {
	const ts = Number(timestampSeconds);
	return Number.isInteger(ts) && Math.abs(now / 1000 - ts) <= MAX_SIGNATURE_AGE_SECONDS;
}
