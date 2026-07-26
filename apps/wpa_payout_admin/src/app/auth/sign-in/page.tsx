'use client';

import React, { useState } from 'react';
import { useAdminAuth } from '@/context/AuthContext';
import { Card, CardBody, Button } from 'react-bootstrap';

export default function SignInPage() {
  const { signIn } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Authentication failed. Please verify credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="vh-100 d-flex align-items-center justify-content-center bg-light">
      <Card className="border-0 shadow-lg p-4" style={{ width: '420px' }}>
        <CardBody>
          <div className="text-center mb-4">
            <h4 className="fw-bold text-primary mb-1">WPA PAYOUT ADMIN</h4>
            <p className="text-muted small">Central Sign-In Console</p>
          </div>

          {error && (
            <div className="alert alert-danger py-2 small mb-3 text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label small fw-bold">Admin Email</label>
              <input
                type="email"
                className="form-control"
                placeholder="admin@wpa.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="mb-4">
              <label className="form-label small fw-bold">Password</label>
              <input
                type="password"
                className="form-control"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-100 py-2 fw-bold"
              disabled={submitting}
            >
              {submitting ? 'Authenticating...' : 'Sign In to Console'}
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
