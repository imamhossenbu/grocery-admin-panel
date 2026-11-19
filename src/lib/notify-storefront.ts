import 'server-only';
import type { OrderStatus } from '@/types/store';

/**
 * Ask the storefront to email shoppers that their order changed status
 * (it owns the mailer and the email templates). The storefront decides
 * which statuses are announced, checks the order really is in that status
 * and sends each order/status email at most once, so this can be called for
 * every change. Best effort: a failure is logged, never shown as a failed
 * status change.
 */
export async function notifyOrderStatus(ids: string[], status: OrderStatus): Promise<void> {
  const url = process.env.STOREFRONT_URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (!url || !secret || !ids.length) return;
  try {
    const res = await fetch(`${url.replace(/\/$/, '')}/api/notify/order-status`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids, status }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) console.error(`Order status notification failed: HTTP ${res.status}`);
  } catch (err) {
    console.error('Order status notification failed:', err instanceof Error ? err.message : err);
  }
}
