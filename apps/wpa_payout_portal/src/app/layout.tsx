import { type ReactNode } from 'react';

export const metadata = {
  title: 'WPA Payout Portal',
  description: 'Secure customer payout panel',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
