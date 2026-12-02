import { randomBytes } from "node:crypto";
import type { ClientSession } from "mongoose";
import { earningStep, pointValue, referralBonus } from "../../rewards";
import { allocatedRefund } from "../../promotions";
import { connectDatabase } from "../database";
import { Order } from "../orders/model";
import { Ledger, Wallet } from "./models";

export class RewardsError extends Error {}

function duplicate(error: unknown) {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === 11000);
}

export async function ensureWallet(accountId: string) {
  await connectDatabase();
  await Wallet.init();
  try {
    await Wallet.updateOne({ _id: accountId }, { $setOnInsert: { balance: 0, hasOrdered: false } }, { upsert: true });
  } catch (error) {
    if (!duplicate(error)) throw error;
  }
}

export async function walletView(accountId: string) {
  await connectDatabase();
  const [wallet, ledger, hasOrder] = await Promise.all([
    Wallet.findById(accountId).lean(),
    Ledger.find({ accountId }).sort({ createdAt: -1, _id: -1 }).limit(40).lean(),
    Order.exists({ accountId }),
  ]);
  return { wallet, ledger, hasOrder: Boolean(hasOrder || wallet?.hasOrdered) };
}

export async function enableReferral(accountId: string) {
  await ensureWallet(accountId);
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await Wallet.updateOne({ _id: accountId, referralCode: { $exists: false } },
        { $set: { referralCode: "NX" + randomBytes(5).toString("hex").toUpperCase() } });
      return;
    } catch (error) {
      if (!duplicate(error)) throw error;
    }
  }
  throw new RewardsError("Could not create a referral code. Try again.");
}

export async function claimReferral(accountId: string, code: string) {
  await ensureWallet(accountId);
  const connection = await connectDatabase();
  await connection.transaction(async (session) => {
    const inviter = await Wallet.findOne({ referralCode: code }).select("_id").session(session);
    if (!inviter || inviter._id === accountId) throw new RewardsError("Use another customer's valid referral code.");
    if (await Order.exists({ accountId }).session(session)) throw new RewardsError("Enter a referral code before placing your first order.");
    const changed = await Wallet.updateOne({
      _id: accountId, hasOrdered: false, referredBy: { $exists: false },
    }, { $set: { referredBy: inviter._id } }, { session });
    if (!changed.modifiedCount) throw new RewardsError("This account already used a code or placed an order.");
  });
}

async function entry(accountId: string, orderId: string, points: number, reason: string, session: ClientSession) {
  await Ledger.create([{ accountId, orderId, points, reason, createdAt: new Date() }], { session });
}

async function credit(accountId: string, orderId: string, points: number, reason: string, session: ClientSession) {
  if (!points) return;
  const result = await Wallet.updateOne({ _id: accountId }, { $inc: { balance: points } }, { session });
  if (!result.matchedCount) throw new RewardsError("Rewards account unavailable.");
  await entry(accountId, orderId, points, reason, session);
}

export async function registerPurchase(accountId: string, orderId: string, points: number, session: ClientSession) {
  const updated = await Wallet.updateOne({
    _id: accountId, ...(points > 0 ? { balance: { $gte: points } } : {}),
  }, {
    $set: { hasOrdered: true }, ...(points > 0 ? { $inc: { balance: -points } } : {}),
  }, { session });
  if (!updated.matchedCount) throw new RewardsError("Your point balance changed. Review checkout and try again.");
  if (points) await entry(accountId, orderId, -points, "Applied at checkout", session);
}

type RewardState = { spent: number; restored: number; earned: number; referralReversed: boolean };
type RewardItem = { unitPrice: number; quantity: number; returnedQuantity: number; netPrice?: number | null; pointsValue?: number | null };

export async function restoreCancelledPoints(accountId: string, orderId: string, rewards: RewardState | null | undefined, session: ClientSession) {
  if (!rewards) return;
  await credit(accountId, orderId, rewards.spent - rewards.restored, "Points restored after cancellation", session);
  rewards.restored = rewards.spent;
}

export async function settleRewards(
  accountId: string, orderId: string, items: RewardItem[], rewards: RewardState | null | undefined, session: ClientSession,
) {
  if (!rewards) return;
  const totals = items.reduce((totals, item) => {
    const net = item.netPrice ?? item.unitPrice * item.quantity;
    const returned = item.returnedQuantity ?? 0;
    totals.retained += net - allocatedRefund(net, item.quantity, returned);
    totals.restoredValue += allocatedRefund(item.pointsValue ?? 0, item.quantity, returned);
    return totals;
  }, { retained: 0, restoredValue: 0 });

  const restore = Math.min(rewards.spent, Math.floor(totals.restoredValue / pointValue));
  if (restore > rewards.restored) {
    await credit(accountId, orderId, restore - rewards.restored, "Points restored for returned items", session);
    rewards.restored = restore;
  }
  const earned = Math.floor(totals.retained / earningStep);
  await credit(accountId, orderId, earned - rewards.earned,
    earned >= rewards.earned ? "Points earned on delivered items" : "Earned points adjusted after return", session);
  rewards.earned = earned;

  const wallet = await Wallet.findById(accountId).session(session);
  if (!wallet?.referredBy) return;
  if (!wallet.referralAwardOrder && totals.retained > 0) {
    wallet.referralAwardOrder = orderId;
    await wallet.save({ session });
    await credit(accountId, orderId, referralBonus, "Referral reward on first eligible delivery", session);
    await credit(wallet.referredBy, orderId, referralBonus, "Referral reward for an invited customer", session);
  } else if (wallet.referralAwardOrder === orderId && totals.retained === 0 && !rewards.referralReversed) {
    await credit(accountId, orderId, -referralBonus, "Referral reward reversed after return", session);
    await credit(wallet.referredBy, orderId, -referralBonus, "Referral reward reversed after return", session);
    rewards.referralReversed = true;
  }
}
