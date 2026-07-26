'use client';

import React, { useEffect, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { Card, CardBody } from 'react-bootstrap';
import { apiClient } from '@/utils/apiClient';

export default function SecurityEventsPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/security/events')
      .then(res => setData(res.data || []))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminShell pageTitle="Security Events">
      <Card className="border-0 shadow-sm border-warning">
        <div className="card-header bg-soft-warning border-0 py-3">
          <h5 className="mb-0 text-dark fw-bold">Security & Escalation Events</h5>
        </div>
        <CardBody className="p-0">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-warning" role="status" />
            </div>
          ) : data.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <p className="mb-0">No security events or escalation alerts recorded.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Event Action</th>
                    <th>Actor ID</th>
                    <th>Timestamp</th>
                    <th>Metadata</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item) => (
                    <tr key={item.id}>
                      <td><span className="badge bg-danger">{item.action}</span></td>
                      <td><code>{item.actorId}</code></td>
                      <td>{new Date(item.createdAt).toLocaleString()}</td>
                      <td><pre className="mb-0 small">{JSON.stringify(item.metadata)}</pre></td>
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
