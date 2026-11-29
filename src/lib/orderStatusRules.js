// lib/orderStatusRules.js

/**
 * Ordered list of normal statuses (the linear flow).
 * On Hold and Cancelled are side-statuses, handled separately.
 */
export const ORDER_STATUS_FLOW = [
  "Pending",
  "Confirmed",
  "Processing",
  "Ready for Shipment",
  "Shipped",
  "In Transit",
  "Out for Delivery",
  "Delivered",
];

export const ALL_ORDER_STATUSES = [...ORDER_STATUS_FLOW, "On Hold", "Cancelled"];

/**
 * Return the list of statuses the user is allowed to transition to,
 * given the current status.
 *
 * Rules:
 *  - Pending            → any forward status, plus On Hold / Cancelled
 *  - Confirmed/Processing/Ready for Shipment/Shipped/In Transit/Out for Delivery
 *                       → any *later* status in the flow, plus On Hold / Cancelled
 *  - On Hold            → all statuses strictly *after* the last real status the
 *                         order was in before going On Hold, plus Cancelled
 *  - Delivered          → nothing (terminal)
 *  - Cancelled          → nothing (terminal)
 *
 * The `history` param is the `orderStatusHistory` array (oldest first). It's used
 * only for On Hold to know where to "resume" from.
 */
export const getAllowedNextStatuses = (currentStatus, history = []) => {
  const current = currentStatus || "Pending";

  /* ── Terminal states ── */
  if (current === "Delivered" || current === "Cancelled") {
    return [];
  }

  /* ── On Hold: resume from where we paused ── */
  if (current === "On Hold") {
    // Walk backwards through history to find the last non-side status
    const realHistory = history.filter(
      (h) => h?.status && h.status !== "On Hold" && h.status !== "Cancelled"
    );
    const lastReal = realHistory[realHistory.length - 1]?.status || "Pending";
    const idx = ORDER_STATUS_FLOW.indexOf(lastReal);
    // Everything strictly after that point is allowed
    const forward =
      idx >= 0 ? ORDER_STATUS_FLOW.slice(idx + 1) : [...ORDER_STATUS_FLOW];
    return [...forward, "Cancelled"];
  }

  /* ── Normal linear flow ── */
  const idx = ORDER_STATUS_FLOW.indexOf(current);
  if (idx === -1) {
    // Unknown current → allow all non-terminal forward ones + On Hold / Cancelled
    return [...ORDER_STATUS_FLOW.slice(1), "On Hold", "Cancelled"];
  }

  const forward = ORDER_STATUS_FLOW.slice(idx + 1);
  // For Pending, allow staying in the flow; forward already excludes Pending.
  // Add side-statuses.
  return [...forward, "On Hold", "Cancelled"];
};

/**
 * Whether the transition `from → to` is allowed.
 */
export const isTransitionAllowed = (from, to, history = []) => {
  return getAllowedNextStatuses(from, history).includes(to);
};

/**
 * Ordered statuses for display of a progress pill (excludes side statuses).
 */
export const ORDER_STATUS_PROGRESS = ORDER_STATUS_FLOW;