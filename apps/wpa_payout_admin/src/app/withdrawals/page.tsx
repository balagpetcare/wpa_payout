'use client';

import React, { useEffect, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { Card, CardBody, Button } from 'react-bootstrap';
import { apiClient } from '@/utils/apiClient';

export default function WithdrawalsPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/withdrawals')
      .then(res => setData(res.data || []))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminShell pageTitle="Withdrawals">
      <Card className="border-0 shadow-sm">
        <div className="card-header bg-white border-0 py-3">
          <h5 className="mb-0 text-dark fw-bold">Withdrawal Requests</h5>
        </div>
        <CardBody className="p-0">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status" />
            </div>
          ) : data.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <p className="mb-0">No withdrawal requests found in database.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>ID / Idempotency Key</th>
                    <th>Payout Method ID</th>
                    <th>Amount</th>
                    <th>Currency</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item) => (
                    <tr key={item.id}>
                      <td><code>{item.idempotencyKey}</code></td>
                      <td>{item.payoutMethodId}</td>
                      <td>{(item.amountMinor / 100).toFixed(2)}</td>
                      <td><span className="badge bg-info">{item.currency}</span></td>
                      <td><span className="badge bg-success">{item.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </AdminShell>
  );
}
