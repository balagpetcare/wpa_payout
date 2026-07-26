'use client';

import React from 'react';
import { AdminShell } from '@/components/AdminShell';
import { Card, CardBody } from 'react-bootstrap';

export default function GenericModulePage({ pageTitle }: { pageTitle: string }) {
  return (
    <AdminShell pageTitle={pageTitle}>
      <Card className="border-0 shadow-sm">
        <div className="card-header bg-white border-0 py-3">
          <h5 className="mb-0 text-dark fw-bold">{pageTitle}</h5>
        </div>
        <CardBody className="py-5 text-center text-muted">
          <p className="mb-0">No active {pageTitle.toLowerCase()} records found in current database scope.</p>
        </CardBody>
      </Card>
    </AdminShell>
  );
}
