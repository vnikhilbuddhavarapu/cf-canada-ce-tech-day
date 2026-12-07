// Analytics Engine writes are buffered by the runtime and never awaited, so a metric
// can't slow down or fail the request that produced it. Missing binding means metrics are off.
export function writeMetric(
	dataset: AnalyticsEngineDataset | undefined,
	point: AnalyticsEngineDataPoint,
): void {
	dataset?.writeDataPoint(point);
}

export type RoutingEvent = {
	instance: string;
	category: string;
	action: string;
	categoryConfidence: number;
};

// One row per routing decision: "how often do we auto-reply, per category, and at what
// confidence?" is then one SQL query, without logging any message content.
export function writeRoutingMetric(
	dataset: AnalyticsEngineDataset | undefined,
	event: RoutingEvent,
) {
	writeMetric(dataset, {
		indexes: [event.category],
		blobs: [event.instance, event.category, event.action],
		doubles: [event.categoryConfidence],
	});
}
