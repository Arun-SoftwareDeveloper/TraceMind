'use client';

import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api';

interface Plan {
  tier: string;
  name: string;
  priceUsd: number;
  priceInr: number;
  features: string[];
}

export default function PricingPage() {
  const plansQuery = useQuery({
    queryKey: ['billing-plans'],
    queryFn: () => apiRequest<{ data: Plan[] }>('/billing/plans'),
  });

  return (
    <div className="min-h-screen bg-background px-6 py-16 text-foreground">
      <div className="mx-auto max-w-5xl">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">Simple, Transparent SaaS Pricing</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Local development and the 6-scenario Incident Simulator are always free.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(plansQuery.data?.data ?? []).map((plan) => (
            <div
              key={plan.tier}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-5"
            >
              <div>
                <div className="text-sm font-semibold">{plan.name}</div>
                <div className="mt-2 text-2xl font-bold">
                  ${plan.priceUsd}
                  <span className="text-xs font-normal text-muted-foreground">/mo</span>
                </div>
                <div className="text-[11px] text-muted-foreground">₹{plan.priceInr}/mo (India)</div>
                <ul className="mt-4 space-y-2 text-xs">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/register"
                className="mt-6 block rounded-md bg-primary py-2 text-center text-xs font-medium text-primary-foreground hover:opacity-90"
              >
                Get Started
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
