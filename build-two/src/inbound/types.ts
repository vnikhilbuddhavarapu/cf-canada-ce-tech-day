import type { Channel } from "../shared/contracts";

// Every channel, whatever its wire format, becomes this one shape before the agent sees it.
// Same ports-and-adapters idea as Build 1's LinkStore: the agent only knows the port.
export type InboundMessage = {
	channel: Channel;
	/** The channel's own id for this delivery. Channels retry, so this is the dedupe key. */
	messageId: string;
	from: string;
	/** Where a reply goes back to (a Slack channel id, an address, ...). */
	to: string;
	text: string;
	receivedAt: number;
};

export type Normalized =
	| { type: "message"; message: InboundMessage }
	/** The channel wants a direct answer (for example Slack's URL check). */
	| { type: "respond"; body: unknown }
	/** Valid, but nothing for the agent to do (a bot's own message, a reaction, ...). */
	| { type: "ignore" };

export type ReplyContext = {
	env: Env;
	/** Records a reply that has nowhere else to go (the webhook channel). */
	recordReply: (to: string, body: string) => Promise<void>;
};

/** Channels that come through our own pipeline. Telegram and email use built-in paths. */
export type PipelineChannel = "webhook" | "slack";

export interface ChannelAdapter {
	readonly channel: PipelineChannel;
	/** Is this request really from the channel? Runs before the body is parsed. */
	verify(request: Request, rawBody: string, env: Env, now: number): Promise<boolean>;
	normalize(rawBody: string, now: number): Normalized;
	reply(message: InboundMessage, text: string, ctx: ReplyContext): Promise<void>;
}
