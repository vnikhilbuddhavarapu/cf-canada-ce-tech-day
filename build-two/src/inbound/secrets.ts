// Channel secrets come from .dev.vars locally and `wrangler secret put` when deployed, never
// from code or wrangler.jsonc. They're optional here because each channel is opt-in.
export type ChannelSecrets = {
	WEBHOOK_SECRET?: string;
	SLACK_SIGNING_SECRET?: string;
	SLACK_BOT_TOKEN?: string;
	TELEGRAM_BOT_TOKEN?: string;
	TELEGRAM_WEBHOOK_SECRET_TOKEN?: string;
	TELEGRAM_BOT_USERNAME?: string;
};

export const channelSecrets = (env: Env): ChannelSecrets => env as Env & ChannelSecrets;
