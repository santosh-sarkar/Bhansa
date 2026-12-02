import { prisma } from '@/lib/prisma';

export interface PublicPlan {
  id: string;
  code: string;
  name: string;
  price_monthly: string;
  currency: string;
  max_outlets: number;
  max_staff: number | null;
  max_menu_items: number | null;
  multi_outlet_enabled: boolean;
  features: Record<string, unknown>;
}

export async function listPublicPlans(): Promise<PublicPlan[]> {
  const plans = await prisma.plan.findMany({
    where: { is_public: true, price_monthly: { gt: 0 } },
    orderBy: [{ price_monthly: 'asc' }, { name: 'asc' }],
    select: {
      id: true,
      code: true,
      name: true,
      price_monthly: true,
      currency: true,
      max_outlets: true,
      max_staff: true,
      max_menu_items: true,
      multi_outlet_enabled: true,
      features: true,
    },
  });

  return plans.map((plan) => ({
    ...plan,
    price_monthly: plan.price_monthly.toString(),
    features: (plan.features as Record<string, unknown>) ?? {},
  }));
}
