const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;
const IPV6 = /^(?=.*:)[0-9a-f:.]{2,45}$/i;

/** Visitor address for attempt limits. Only the address stamped by the hosting
 * edge is trusted; forwarding headers are visitor-controlled, so they are never
 * read. Requests without a trusted address share one bucket rather than
 * receiving a fresh allowance each time. */
export function trustedClientIp(edgeAddress: string | null | undefined) {
  const value = edgeAddress?.trim() ?? "";
  return IPV4.test(value) || IPV6.test(value) ? value.toLowerCase() : "unknown";
}
