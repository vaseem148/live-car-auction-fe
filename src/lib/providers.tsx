'use client';

import { isServer, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { type ReactNode, useState } from 'react';
import { Toaster } from 'sonner';
import { ApiError } from './api/client';
import { AuthProvider } from './auth/auth-provider';
import { RealtimeBridge } from './realtime/realtime-bridge';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 20_000,
        refetchOnWindowFocus: false,
        // Client errors (404, 403, validation) will not fix themselves.
        retry: (count, error) =>
          !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;
const getQueryClient = () =>
  isServer ? makeQueryClient() : (browserQueryClient ??= makeQueryClient());

export function Providers({ children, dir }: { children: ReactNode; dir: 'ltr' | 'rtl' }) {
  const [queryClient] = useState(getQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MotionConfig reducedMotion="user">
          <RealtimeBridge />
          {children}
          <Toaster
            theme="dark"
            position={dir === 'rtl' ? 'bottom-left' : 'bottom-right'}
            dir={dir}
            richColors
            closeButton
          />
        </MotionConfig>
      </AuthProvider>
    </QueryClientProvider>
  );
}
