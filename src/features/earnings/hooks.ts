'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys, useApi } from '@/shared/api';
import type { Money, RedirectUrl, WithdrawInput, WithdrawalSpeed } from '@/shared/api';

/** Hands the browser to a hosted Stripe page (payout setup, checkout, card entry). */
function openHostedPage({ url }: RedirectUrl) {
  window.location.assign(url);
}

export function useWallet() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.wallet, queryFn: () => api.getWallet() });
}

export function useLedger() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.ledger, queryFn: () => api.getLedger() });
}

/** Sends the brand to Stripe Checkout to add money to their wallet. */
export function useTopUpWallet() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (amount: Money) => api.topUpWallet(amount),
    onSuccess: (topUp) => {
      if (topUp.checkoutUrl) {
        window.location.assign(topUp.checkoutUrl);
        return;
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.brandBilling });
      void queryClient.invalidateQueries({ queryKey: queryKeys.brandLedger });
    },
  });
}

export function useConnectPayout() {
  const api = useApi();
  return useMutation({
    mutationFn: () => api.connectPayout(),
    onSuccess: openHostedPage,
  });
}

export function useRequestWithdrawal() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: WithdrawInput) => api.requestWithdrawal(input),
    onSuccess: () => {
      // The wallet key prefixes the ledger, tier and quote keys too.
      queryClient.invalidateQueries({ queryKey: queryKeys.wallet });
    },
  });
}

/** The creator's withdrawal tier, what unlocks the next one and the limits left. */
export function useKycStatus() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.kyc, queryFn: () => api.getKycStatus() });
}

/**
 * The fee and remaining limits for a withdrawal, from the server (the client never
 * computes money). Off until there is an amount to price.
 */
export function useWithdrawalQuote(amount: Money | null, speed: WithdrawalSpeed) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.withdrawalQuote(amount?.minorUnits ?? 0, amount?.currency ?? '', speed),
    queryFn: () => api.quoteWithdrawal({ amount: amount!, speed }),
    enabled: amount !== null && amount.minorUnits > 0,
    retry: false,
  });
}

/**
 * The company's billing. Just back from Stripe Checkout, `pollUntilPerks` reads it every
 * few seconds until Stripe has confirmed Zeyoo Perks (for up to a minute).
 */
export function useBrandBilling({ pollUntilPerks = false }: { pollUntilPerks?: boolean } = {}) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.brandBilling,
    queryFn: () => api.getBrandBilling(),
    refetchInterval: (query) =>
      pollUntilPerks && query.state.data?.perksPlan !== 'active' && query.state.dataUpdateCount < 20 ? 3000 : false,
  });
}

export function useBrandLedger() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.brandLedger, queryFn: () => api.getBrandLedger() });
}

/** Subscribes to Zeyoo Perks: the browser goes to Stripe Checkout to pay. */
export function useSubscribeToPerks() {
  const api = useApi();
  return useMutation({
    mutationFn: () => api.subscribeToPerks(),
    onSuccess: (change) => {
      if (change.checkoutUrl) window.location.assign(change.checkoutUrl);
    },
  });
}

export function useCancelBillingPlan() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.cancelBillingPlan(),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.brandBilling }),
  });
}

export function useResumeBillingPlan() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.resumeBillingPlan(),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.brandBilling }),
  });
}

export function useAddPaymentMethod() {
  const api = useApi();
  return useMutation({
    mutationFn: () => api.setBrandPaymentMethod(),
    onSuccess: openHostedPage,
  });
}
