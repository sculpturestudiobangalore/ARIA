'use client';

import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { PropsWithChildren } from 'react';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MantineProvider
      theme={{
        primaryColor: 'emerald',
        fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif',
        colors: {
          emerald: [
            '#ecfdf5', '#d1fae5', '#a7f3d0', '#6ee7b7', '#34d399',
            '#10b981', '#059669', '#047857', '#065f46', '#064e3b',
          ],
        },
      }}
    >
      {children}
      <Notifications position="top-right" autoClose={4000} />
    </MantineProvider>
  );
}