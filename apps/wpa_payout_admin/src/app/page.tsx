'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function RootIndexRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard');
  }, [router]);

  return (
    <div className="vh-100 d-flex align-items-center justify-content-center bg-light">
      <div className="spinner-border text-primary" role="status" />
    </div>
  );
}
