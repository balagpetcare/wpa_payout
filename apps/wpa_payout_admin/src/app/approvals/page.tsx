'use client';

import React from 'react';
import { AdminShell } from '@/components/AdminShell';
import { Card, CardBody } from 'react-bootstrap';

export default function ApprovalsPage() {
  return (
    <AdminShell pageTitle="Approvals" requiredRole="CHECKER_APPROVER">
      <Card className="border-0 shadow-sm">
        <div className="card-header bg-white border-0 py-3">
          <h5 className="mb-0 text-dark fw-bold">Maker-Checker Payout Approval Queue</h5>
        </div>
        <CardBody className="py-5 text-center text-muted">
          <p className="mb-0">No pending payout batches awaiting checker approval.</p>
        </CardBody>
      </Card>
    </AdminShell>
  );
}
