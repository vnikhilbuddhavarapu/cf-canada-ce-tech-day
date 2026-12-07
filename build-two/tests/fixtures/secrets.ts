// Fixture secrets only. Each contains "not-a-real-secret" so the public-repo check allows it.
export const TEST_SECRETS = {
	WEBHOOK_SECRET: "webhook-not-a-real-secret",
	SLACK_SIGNING_SECRET: "slack-not-a-real-secret",
	SLACK_BOT_TOKEN: "slack-bot-not-a-real-secret",
	TELEGRAM_BOT_TOKEN: "telegram-not-a-real-secret",
	TELEGRAM_WEBHOOK_SECRET_TOKEN: "telegram-hook-not-a-real-secret",
} as const;
