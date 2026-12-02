export const pointValue = 100;
export const earningStep = 10_000;
export const referralBonus = 50;

export function redeemablePoints(balance: number, merchandise: number) {
  return Math.max(0, Math.min(balance, Math.floor(merchandise / (2 * pointValue))));
}
