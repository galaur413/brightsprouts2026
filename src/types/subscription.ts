export type PlanId = 'monthly' | 'annual';

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  price: string;
  pricePerMonth: string;
  productId: string;
}

export const PLANS: Record<PlanId, SubscriptionPlan> = {
  monthly: {
    id: 'monthly',
    name: 'Monthly',
    price: '$4.99/month',
    pricePerMonth: '$4.99',
    productId: 'brightsprouts_monthly',
  },
  annual: {
    id: 'annual',
    name: 'Annual',
    price: '$47.99/year',
    pricePerMonth: '$4.00',
    productId: 'brightsprouts_annual',
  },
};
