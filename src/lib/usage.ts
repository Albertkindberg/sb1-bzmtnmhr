import { supabase } from './supabase';

export interface LogUsageArgs {
  orgId: string;
  userId: string;
  metric: 'api_call' | 'postcode_lookup';
  qty: number;
  source: 'bulk_ui' | 'api' | 'widget';
}

// Duplicate guard: prevent logging identical events within 2 seconds
const recentEvents = new Map<string, number>();
const DUPLICATE_WINDOW_MS = 2000;

function createEventKey(args: LogUsageArgs): string {
  const timeBucket = Math.floor(Date.now() / DUPLICATE_WINDOW_MS);
  return `${args.orgId}|${args.userId}|${args.metric}|${args.qty}|${timeBucket}`;
}

export async function logUsage(args: LogUsageArgs): Promise<void> {
  try {
    // Duplicate guard
    const eventKey = createEventKey(args);
    if (recentEvents.has(eventKey)) {
      console.log('Skipping duplicate usage event:', args);
      return;
    }
    recentEvents.set(eventKey, Date.now());

    // Clean up old entries periodically
    const now = Date.now();
    for (const [key, timestamp] of recentEvents.entries()) {
      if (now - timestamp > DUPLICATE_WINDOW_MS * 2) {
        recentEvents.delete(key);
      }
    }

    // Log usage event via RPC
    const { error } = await supabase.rpc('log_usage_event', {
      p_org_id: args.orgId,
      p_metric: args.metric,
      p_qty: args.qty,
      p_source: args.source,
      p_api_key_id: null,
      p_user_id: args.userId
    });

    if (error) {
      throw error;
    }

    console.log('Usage logged:', args);
  } catch (error) {
    console.warn('Failed to log usage:', error, args);
    // Fire-and-forget: don't throw, just warn
  }
}