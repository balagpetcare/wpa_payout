'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/utils/apiClient';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function PortalDashboard() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [methods, setMethods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [withdrawalAmount, setWithdrawalAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const customerId = typeof window !== 'undefined' ? sessionStorage.getItem('WPA_CUSTOMER_ID') : null;

  useEffect(() => {
    if (!customerId) {
      router.push('/');
      return;
    }

    Promise.all([
      apiClient.get(`/portal-profile/${customerId}`),
      apiClient.get('/payout-methods')
    ])
      .then(([profileRes, methodsRes]) => {
        setProfile(profileRes.data);
        setMethods(methodsRes.data.methods || []);
        setLoading(false);
      })
      .catch((err) => {
        setError('Failed to load profile. Session might have expired.');
        setLoading(false);
      });
  }, [customerId, router]);

  const handleWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!withdrawalAmount || methods.length === 0) return;

    try {
      setError(null);
      setSuccess(null);
      
      const payload = {
        payoutMethodId: methods[0].id,
        amountMinor: Math.round(parseFloat(withdrawalAmount) * 100),
        currency: profile?.currency || 'BDT',
        idempotencyKey: 'key-' + Date.now(),
        debitAccountId: 'debit-mock',
        creditAccountId: 'credit-mock'
      };

      await apiClient.post('/withdrawals', payload);
      setSuccess('Withdrawal request successfully registered and reserved.');
      setWithdrawalAmount('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Withdrawal submission rejected.');
    }
  };

  if (loading) {
    return (
      <div className="d-flex align-items-center justify-content-center vh-100 bg-light">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow mb-4">
            <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
              <h4 className="mb-0">WPA Payout User Portal</h4>
              <span className="badge bg-light text-primary">Connected</span>
            </div>
            <div className="card-body">
              {profile && (
                <div className="row mb-4 text-muted">
                  <div className="col-sm-6">
                    <strong>Source App:</strong> {profile.sourceApplicationName}
                  </div>
                  <div className="col-sm-6">
                    <strong>Currency Scope:</strong> {profile.currency} ({profile.country})
                  </div>
                </div>
              )}

              {error && <div className="alert alert-danger">{error}</div>}
              {success && <div className="alert alert-success">{success}</div>}

              <div className="card mb-4 border-light shadow-sm">
                <div className="card-body">
                  <h5 className="card-title">Registered Payout Method</h5>
                  {methods.length > 0 ? (
                    methods.map((method: any) => (
                      <div key={method.id} className="d-flex justify-content-between align-items-center border p-3 rounded bg-light">
                        <div>
                          <span className="badge bg-secondary me-2">{method.type}</span>
                          <span className="font-monospace">{method.maskedValue}</span>
                        </div>
                        <span className="text-success small">Verified & Preferred</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-muted">No payout methods registered.</p>
                  )}
                </div>
              </div>

              <div className="card border-light shadow-sm">
                <div className="card-body">
                  <h5 className="card-title">Submit Withdrawal</h5>
                  <form onSubmit={handleWithdrawal}>
                    <div className="mb-3">
                      <label className="form-label">Withdrawal Amount ({profile?.currency || 'BDT'})</label>
                      <input
                        type="number"
                        step="0.01"
                        className="form-control"
                        placeholder="0.00"
                        value={withdrawalAmount}
                        onChange={(e) => setWithdrawalAmount(e.target.value)}
                        required
                      />
                    </div>
                    <button type="submit" className="btn btn-primary w-100" disabled={methods.length === 0}>
                      Submit Payout Request
                    </button>
                  </form>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
