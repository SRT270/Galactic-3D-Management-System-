export function formatNotificationTime(
  createdAt: string,
  now = Date.now(),
): string {
  const timestamp = Date.parse(createdAt);
  if (!Number.isFinite(timestamp)) return "Unknown time";

  const elapsedSeconds = (now - timestamp) / 1000;
  const absoluteSeconds = Math.abs(elapsedSeconds);
  if (absoluteSeconds < 60) {
    return elapsedSeconds >= 0
      ? "Just now"
      : new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(
          1,
          "minute",
        );
  }

  const units: Array<
    [number, Intl.RelativeTimeFormatUnit, number]
  > = [
    [60, "minute", 60 * 60],
    [60 * 60, "hour", 60 * 60 * 24],
    [60 * 60 * 24, "day", 60 * 60 * 24 * 7],
    [60 * 60 * 24 * 7, "week", 60 * 60 * 24 * 30],
    [60 * 60 * 24 * 30, "month", 60 * 60 * 24 * 365],
    [60 * 60 * 24 * 365, "year", Number.POSITIVE_INFINITY],
  ];
  const [unitSeconds, unit] =
    units.find(([, , nextThreshold]) => absoluteSeconds < nextThreshold) ??
    units[units.length - 1];
  const value = Math.round(elapsedSeconds / unitSeconds);

  return new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(
    -value,
    unit,
  );
}
