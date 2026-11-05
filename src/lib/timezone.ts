/**
 * Formats a UTC Date or ISO string into Asia/Almaty (UTC+5) readable format.
 */
export function formatAlmatyTime(
  dateInput: Date | string | null | undefined,
  includeDate = true
): string {
  if (!dateInput) return "—";
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Almaty",
    ...(includeDate
      ? { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }
      : { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    hour12: false,
  }).format(date) + " (UTC+5)";
}

export function getAlmatyHour(dateInput: Date = new Date()): number {
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Almaty",
    hour: "2-digit",
    hour12: false,
  }).format(dateInput);
  return parseInt(formatted, 10);
}

