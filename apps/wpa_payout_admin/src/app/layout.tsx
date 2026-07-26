'use client';

import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import 'bootstrap/dist/css/bootstrap.min.css';

export const metadata = {
  title: 'WPA Payout Admin',
  description: 'WPA Global Payout Management Console',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-light">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
