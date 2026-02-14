export type PlanId = 'monthly' | 'annual';

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  price: string;
  pricePerMonth: string;
  trialDays: number;
  revenueCatProductId: string;
}

export const PLANS: Record<PlanId, SubscriptionPlan> = {
  monthly: {
    id: 'monthly',
    name: 'Monthly',
    price: '$4.99/month',
    pricePerMonth: '$4.99',
    trialDays: 7,
    revenueCatProductId: 'brightsprouts_monthly',
  },
  annual: {
    id: 'annual',
    name: 'Annual',
    price: '$39.99/year',
    pricePerMonth: '$3.33',
    trialDays: 7,
    revenueCatProductId: 'brightsprouts_annual',
  },
};
