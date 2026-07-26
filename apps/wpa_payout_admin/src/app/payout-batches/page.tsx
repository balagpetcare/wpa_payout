'use client';

import React, { useEffect, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { Card, CardBody } from 'react-bootstrap';
import { apiClient } from '@/utils/apiClient';

export default function PayoutBatchesPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/payout-batches')
      .then(res => setData(res.data || []))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminShell pageTitle="Payout Batches">
      <Card className="border-0 shadow-sm">
        <div className="card-header bg-white border-0 py-3">
          <h5 className="mb-0 text-dark fw-bold">Payout Batches</h5>
        </div>
        <CardBody className="p-0">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status" />
            </div>
          ) : data.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <p className="mb-0">No active payout batches registered.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Batch Reference</th>
                    <th>Count</th>
                    <th>Total Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((batch) => (
                    <tr key={batch.id}>
                      <td><code>{batch.id}</code></td>
                      <td>{batch.count}</td>
                      <td>{batch.totalAmount}</td>
                      <td><span className="badge bg-primary">{batch.status}</span></td>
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
