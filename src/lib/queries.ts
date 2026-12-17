'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { api, newIdempotencyKey } from './api/client';
import type {
  AdminAuctionRow,
  AdminOverview,
  AdminUser,
  AuctionCard,
  AuctionDetail,
  BidResult,
  BrowseTab,
  CardIn,
  CatalogMake,
  DepositSummary,
  EstimateIn,
  FlagOut,
  FlagStatus,
  Invoice,
  ListingIn,
  ListingOut,
  MakeCount,
  MarketStats,
  MeSummary,
  MyBid,
  NotificationList,
  Page,
  PriceEstimate,
  ReviewItem,
  Role,
  SellerDashboard,
  UploadOut,
} from './api/types';
import { useAuth } from './auth/auth-provider';

/* ----------------------------------------------------------------------------------------------
 * Auctions (public)
 * --------------------------------------------------------------------------------------------*/

export interface BrowseParams {
  tab: BrowseTab;
  make?: string;
  bodyType?: string;
  emirate?: string;
  spec?: string;
  minPrice?: number;
  maxPrice?: number;
  yearFrom?: number;
  maxMileage?: number;
  q?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}

export function useAuctions(params: BrowseParams) {
  return useQuery({
    queryKey: ['auctions', 'list', params],
    queryFn: ({ signal }) => api<Page<AuctionCard>>('/auctions', { query: { ...params }, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useMarketStats() {
  return useQuery({
    queryKey: ['auctions', 'stats'],
    queryFn: ({ signal }) => api<MarketStats>('/auctions/stats', { signal }),
    refetchInterval: 30_000,
  });
}

export function useMakes() {
  return useQuery({
    queryKey: ['auctions', 'makes'],
    queryFn: ({ signal }) => api<MakeCount[]>('/auctions/makes', { signal }),
    staleTime: 5 * 60_000,
  });
}

/** Keyed by user so the personalised `me` block never leaks across sign-ins. */
export function useAuctionDetail(id: string) {
  const { user, status } = useAuth();
  return useQuery({
    queryKey: ['auctions', 'detail', id, user?.id ?? null],
    queryFn: ({ signal }) => api<AuctionDetail>(`/auctions/${id}`, { signal }),
    enabled: status !== 'loading',
  });
}

export function useWatch(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (watching: boolean) =>
      api<{ watching: boolean }>(`/auctions/${id}/watch`, { method: watching ? 'PUT' : 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['auctions', 'detail', id] });
      void queryClient.invalidateQueries({ queryKey: ['me'] });
    },
  });
}

export function usePlaceBid(id: string) {
  return useMutation({
    mutationFn: (amount: number) =>
      api<BidResult>(`/auctions/${id}/bids`, {
        method: 'POST',
        body: { amount },
        idempotencyKey: newIdempotencyKey(),
      }),
  });
}

export function useSetMaxBid(id: string) {
  return useMutation({
    mutationFn: (maxAmount: number) =>
      api<BidResult>(`/auctions/${id}/max-bid`, {
        method: 'PUT',
        body: { maxAmount },
        idempotencyKey: newIdempotencyKey(),
      }),
  });
}

/* ----------------------------------------------------------------------------------------------
 * Signed-in user
 * --------------------------------------------------------------------------------------------*/

function useMeQuery<T>(key: QueryKey, path: string, refetchInterval?: number) {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: ['me', user?.id, ...key],
    queryFn: ({ signal }) => api<T>(path, { signal }),
    enabled: status === 'authenticated',
    refetchInterval,
  });
}

export const useMeSummary = () => useMeQuery<MeSummary>(['summary'], '/me/summary', 30_000);
export const useMyBids = () => useMeQuery<MyBid[]>(['bids'], '/me/bids');
export const useWatchlist = () => useMeQuery<AuctionCard[]>(['watchlist'], '/me/watchlist');
export const useDeposits = () => useMeQuery<DepositSummary>(['deposits'], '/me/deposits');
export const useInvoices = () => useMeQuery<Invoice[]>(['invoices'], '/me/invoices');
export const useNotifications = () =>
  useMeQuery<NotificationList>(['notifications'], '/me/notifications');

function useMeMutation<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['me'] }),
  });
}

export const useCreateDeposit = () =>
  useMeMutation((input: { amount: number; card: CardIn }) =>
    api('/me/deposits', { method: 'POST', body: input, idempotencyKey: newIdempotencyKey() }),
  );

export const useReleaseDeposit = () =>
  useMeMutation((id: string) => api(`/me/deposits/${id}/release`, { method: 'POST' }));

export const usePayInvoice = () =>
  useMeMutation((input: { id: string; applyDeposit: boolean; card?: CardIn }) =>
    api<Invoice>(`/invoices/${input.id}/pay`, {
      method: 'POST',
      body: { applyDeposit: input.applyDeposit, card: input.card },
      idempotencyKey: newIdempotencyKey(),
    }),
  );

export const useReadAllNotifications = () =>
  useMeMutation(() => api('/me/notifications/read-all', { method: 'POST' }));

/* ----------------------------------------------------------------------------------------------
 * Seller
 * --------------------------------------------------------------------------------------------*/

export const useSellerDashboard = () =>
  useMeQuery<SellerDashboard>(['seller', 'dashboard'], '/seller/dashboard', 15_000);

export function useListing(id: string | undefined) {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: ['me', user?.id, 'seller', 'listing', id],
    queryFn: ({ signal }) => api<ListingOut>(`/seller/auctions/${id}`, { signal }),
    enabled: status === 'authenticated' && !!id,
  });
}

export const useSaveListing = () =>
  useMeMutation((input: { id?: string; listing: ListingIn }) =>
    input.id
      ? api<ListingOut>(`/seller/auctions/${input.id}`, { method: 'PUT', body: input.listing })
      : api<ListingOut>('/seller/auctions', { method: 'POST', body: input.listing }),
  );

export const useSellerAction = () =>
  useMeMutation((input: { id: string; action: 'submit' | 'accept' | 'relist' }) =>
    api<ListingOut>(`/seller/auctions/${input.id}/${input.action}`, { method: 'POST' }),
  );

export function useUploadImage() {
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return api<UploadOut>('/uploads/images', { method: 'POST', body: form });
    },
  });
}

export function useCatalog() {
  return useQuery({
    queryKey: ['pricing', 'catalog'],
    queryFn: ({ signal }) => api<CatalogMake[]>('/pricing/catalog', { signal }),
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function useEstimate(input: EstimateIn | null) {
  return useQuery({
    queryKey: ['pricing', 'estimate', input],
    queryFn: ({ signal }) =>
      api<PriceEstimate>('/pricing/estimate', { method: 'POST', body: input, signal }),
    enabled: !!input,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/* ----------------------------------------------------------------------------------------------
 * Admin
 * --------------------------------------------------------------------------------------------*/

export const useAdminOverview = () =>
  useMeQuery<AdminOverview>(['admin', 'overview'], '/admin/overview', 5_000);
export const useReviewQueue = () =>
  useMeQuery<ReviewItem[]>(['admin', 'review'], '/admin/review-queue');
export const useSettlementQueue = () =>
  useMeQuery<AdminAuctionRow[]>(['admin', 'settlement'], '/admin/auctions/settlement');

export function useFraudFlags(status: FlagStatus | 'all') {
  const { status: authStatus, user } = useAuth();
  return useQuery({
    queryKey: ['me', user?.id, 'admin', 'flags', status],
    queryFn: ({ signal }) =>
      api<FlagOut[]>('/admin/fraud/flags', {
        query: { status: status === 'all' ? undefined : status },
        signal,
      }),
    enabled: authStatus === 'authenticated',
  });
}

export function useAdminUsers(role: Role | 'all', q: string) {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: ['me', user?.id, 'admin', 'users', role, q],
    queryFn: ({ signal }) =>
      api<AdminUser[]>('/admin/users', {
        query: { role: role === 'all' ? undefined : role, q },
        signal,
      }),
    enabled: status === 'authenticated',
    placeholderData: keepPreviousData,
  });
}

export const useAdminAction = () =>
  useMeMutation((input: { path: string; body?: unknown }) =>
    api(input.path, { method: 'POST', body: input.body ?? {} }),
  );
