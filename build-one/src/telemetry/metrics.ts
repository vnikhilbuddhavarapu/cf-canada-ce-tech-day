// Analytics Engine writes are buffered by the runtime and never awaited, so a metric
// can't slow down or fail the request that produced it. Missing binding means metrics are off.
export function writeMetric(
	dataset: AnalyticsEngineDataset | undefined,
	point: AnalyticsEngineDataPoint,
): void {
	dataset?.writeDataPoint(point);
}

export type ClickEvent = { slug: string; store: string; country: string | null };

// The other answer to CP2: Analytics Engine takes unlimited writes and answers SQL queries,
// but samples at high volume, so it suits dashboards and trends rather than exact live counts.
export function writeClickMetric(dataset: AnalyticsEngineDataset | undefined, click: ClickEvent) {
	writeMetric(dataset, {
		indexes: [click.slug],
		blobs: [click.slug, click.store, click.country ?? "unknown"],
		doubles: [1],
	});
}
