import { ORDERS, type OrderDef } from '../data/orders';
import { orderAchievable } from './scoring';

/**
 * Picks a random order the player can do well with what is unlocked,
 * avoiding the most recently served ones when there is a choice.
 */
export function pickOrder(unlocked: string[], recent: string[], rand: () => number = Math.random): OrderDef {
  const doable = ORDERS.filter((o) => orderAchievable(o, unlocked));
  const pool = doable.length ? doable : ORDERS;
  const fresh = pool.filter((o) => !recent.includes(o.id));
  const from = fresh.length ? fresh : pool;
  return from[Math.floor(rand() * from.length)];
}
