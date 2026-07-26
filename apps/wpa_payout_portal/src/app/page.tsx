'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiClient } from '@/utils/apiClient';
import 'bootstrap/dist/css/bootstrap.min.css';

function HandoffContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const launchCode = searchParams.get('launchCode');
    if (!launchCode) {
      setError('Handoff launchCode missing in URL parameters.');
      setLoading(false);
      return;
    }

    apiClient.post('/handoff/exchange', { launchCode })
      .then((res) => {
        sessionStorage.setItem('WPA_PORTAL_SESSION_ID', res.data.sessionId);
        sessionStorage.setItem('WPA_CUSTOMER_ID', res.data.payoutCustomerId);
        
        // Clean URL parameter and redirect to dashboard
        router.replace('/dashboard');
      })
      .catch((err) => {
        setError(err.response?.data?.error || 'Handoff authentication failed. Replay or expired code.');
        setLoading(false);
      });
  }, [searchParams, router]);

  if (loading) {
    return (
      <div className="d-flex align-items-center justify-content-center vh-100 bg-light">
        <div className="text-center">
          <div className="spinner-border text-primary mb-3" role="status" />
          <h5 className="text-muted">Establishing secure handoff session...</h5>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container vh-100 d-flex align-items-center justify-content-center">
        <div className="card shadow-lg border-danger" style={{ maxWidth: '450px', width: '100%' }}>
          <div className="card-header bg-danger text-white text-center">
            <h4 className="mb-0">Security Failure</h4>
          </div>
          <div className="card-body text-center p-4">
            <p className="text-danger font-weight-bold">{error}</p>
            <p className="small text-muted">Please relaunch the payout platform from the source application dashboard.</p>
            <button className="btn btn-outline-danger w-100 mt-2" onClick={() => window.close()}>
              Close Portal
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default function PayoutPortalPage() {
  return (
    <Suspense fallback={
      <div className="d-flex align-items-center justify-content-center vh-100 bg-light">
        <div className="spinner-border text-primary" role="status" />
      </div>
    }>
      <HandoffContent />
    </Suspense>
  );
}
