import type { Link } from "../objects/link";
import type { LinkIndex } from "../objects/link-index";
import { D1LinkStore } from "./d1";
import { DurableObjectLinkStore } from "./durable-object";
import { MissingBindingError, UnknownStoreError } from "./errors";
import { KvLinkStore } from "./kv";
import { StaticLinkStore } from "./static";
import { TracedLinkStore } from "./traced";
import { type LinkStore, STORE_KINDS, type StoreKind } from "./types";

// Every binding is optional here on purpose: a Worker can only use what wrangler.jsonc grants
// it, and a missing grant should produce a clear message, not a crash or a type error.
export type StoreBindings = {
	STORE?: string;
	LINKS_KV?: KVNamespace;
	LINKS_DB?: D1Database;
	LINK?: DurableObjectNamespace<Link>;
	LINK_INDEX?: DurableObjectNamespace<LinkIndex>;
};

export function selectStore(env: StoreBindings): LinkStore {
	return new TracedLinkStore(buildStore(parseKind(env.STORE), env));
}

const isStoreKind = (value: string): value is StoreKind =>
	(STORE_KINDS as readonly string[]).includes(value);

function parseKind(value: string | undefined): StoreKind {
	const kind = value ?? "static";
	if (!isStoreKind(kind)) throw new UnknownStoreError(kind);
	return kind;
}

function buildStore(kind: StoreKind, env: StoreBindings): LinkStore {
	switch (kind) {
		case "static":
			return new StaticLinkStore();
		case "kv":
			return new KvLinkStore(required(env.LINKS_KV, kind, "LINKS_KV", "kv_namespaces"));
		case "d1":
			return new D1LinkStore(required(env.LINKS_DB, kind, "LINKS_DB", "d1_databases"));
		case "do":
			return new DurableObjectLinkStore(
				required(env.LINK, kind, "LINK", "durable_objects"),
				required(env.LINK_INDEX, kind, "LINK_INDEX", "durable_objects"),
			);
	}
}

function required<T>(binding: T | undefined, kind: StoreKind, name: string, section: string): T {
	if (binding === undefined) throw new MissingBindingError(kind, name, section);
	return binding;
}
