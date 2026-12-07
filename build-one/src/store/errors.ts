// Errors whose message is written for the attendee and is safe to return from the API.
// Anything else is logged and answered with a generic 500, so internals never leak.
export class UserFacingError extends Error {
	constructor(
		readonly code: string,
		message: string,
		readonly status: 500 | 501,
	) {
		super(message);
	}
}

export class StoreReadOnlyError extends UserFacingError {
	constructor() {
		super(
			"store_read_only",
			"This is expected at CP0: links live in the code, so nobody can create one. Choosing where links live is CP1.",
			501,
		);
	}
}

export class MissingBindingError extends UserFacingError {
	constructor(store: string, binding: string, section: string) {
		super(
			"missing_binding",
			`STORE is "${store}" but the Worker has no ${binding} binding. Add it under "${section}" in wrangler.jsonc, then run npm run types.`,
			500,
		);
	}
}

export class UnknownStoreError extends UserFacingError {
	constructor(value: string) {
		super(
			"unknown_store",
			`STORE is "${value}". Use one of: static, kv, d1, do (set it in wrangler.jsonc).`,
			500,
		);
	}
}
