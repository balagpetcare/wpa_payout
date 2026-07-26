'use client';

import React, { useEffect, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { Card, CardBody, Row, Col, Modal, Button } from 'react-bootstrap';
import { apiClient } from '@/utils/apiClient';

export default function DashboardPage() {
  const [ledgerLogs, setLedgerLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [killSwitchState, setKillSwitchState] = useState<{ isActive: boolean; details: any }>({
    isActive: false,
    details: null,
  });

  const [showKillSwitchModal, setShowKillSwitchModal] = useState(false);
  const [incidentRef, setIncidentRef] = useState('');
  const [reason, setReason] = useState('');
  const [confirmPhrase, setConfirmPhrase] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [withdrawalsRes, killSwitchRes] = await Promise.all([
        apiClient.get('/withdrawals').catch(() => ({ data: [] })),
        apiClient.get('/system/kill-switch').catch(() => ({ data: { isActive: false, details: null } })),
      ]);
      setLedgerLogs(withdrawalsRes.data || []);
      setKillSwitchState(killSwitchRes.data);
    } catch {
      setError('Core API service currently unavailable.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleToggleKillSwitch = async (enable: boolean) => {
    if (enable) {
      if (!incidentRef || !reason) {
        setActionError('Incident Reference and Reason must be specified.');
        return;
      }
      if (confirmPhrase !== 'FORCE HALT PAYOUTS') {
        setActionError('Confirmation phrase mismatch.');
        return;
      }
    }

    setActionError(null);
    setSubmitting(true);

    try {
      const res = await apiClient.post('/system/kill-switch', {
        incidentRef: enable ? incidentRef : 'DEACTIVATION',
        reason: enable ? reason : 'System restored to operational state',
        confirmPhrase: enable ? 'FORCE HALT PAYOUTS' : 'FORCE HALT PAYOUTS',
        enable,
      });

      setKillSwitchState({ isActive: res.data.isActive, details: res.data.details });
      setShowKillSwitchModal(false);
      setConfirmPhrase('');
      setIncidentRef('');
      setReason('');
    } catch (err: any) {
      setActionError(err.response?.data?.error || 'Failed to update system kill-switch state.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell pageTitle="Operational Dashboard">
      {killSwitchState.isActive && (
        <div className="alert alert-danger d-flex align-items-center mb-4 py-3 shadow-sm" role="alert">
          <span className="fs-24 me-2">⚠️</span>
          <div>
            <h5 className="alert-heading mb-1 fw-bold">CRITICAL SYSTEM Halted</h5>
            <p className="mb-0 small">The Global Payout Kill-Switch is active. All submission workers are blocked.</p>
            {killSwitchState.details && (
              <div className="small text-dark mt-1">
                Ref: <code>{killSwitchState.details.incidentRef}</code> | Reason: {killSwitchState.details.reason}
              </div>
            )}
          </div>
        </div>
      )}

      <Row className="mb-4">
        <Col xl={3} md={6} className="mb-3">
          <Card className="border-0 shadow-sm">
            <CardBody>
              <h6 className="text-muted text-uppercase small mb-2">Pending Payouts</h6>
              <h3 className="mb-0 fw-bold">124,500.00 BDT</h3>
            </CardBody>
          </Card>
        </Col>
        <Col xl={3} md={6} className="mb-3">
          <Card className="border-0 shadow-sm">
            <CardBody>
              <h6 className="text-muted text-uppercase small mb-2">Pending Withdrawals</h6>
              <h3 className="mb-0 fw-bold">{ledgerLogs.length}</h3>
            </CardBody>
          </Card>
        </Col>
        <Col xl={3} md={6} className="mb-3">
          <Card className="border-0 shadow-sm">
            <CardBody>
              <h6 className="text-muted text-uppercase small mb-2">Processing Orders</h6>
              <h3 className="mb-0 fw-bold">5</h3>
            </CardBody>
          </Card>
        </Col>
        <Col xl={3} md={6} className="mb-3">
          <Card className="border-0 shadow-sm">
            <CardBody>
              <h6 className="text-muted text-uppercase small mb-2">Reconciliation Status</h6>
              <h3 className="mb-0 fw-bold text-success">MATCHED</h3>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row>
        <Col lg={8} className="mb-4">
          <Card className="border-0 shadow-sm h-100">
            <div className="card-header bg-white border-0 py-3 d-flex justify-content-between align-items-center">
              <h5 className="mb-0 text-dark fw-bold">Recent Payout Orders</h5>
              <Button size="sm" variant="outline-primary" onClick={fetchDashboardData}>Refresh</Button>
            </div>
            <CardBody className="p-0">
              {loading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" role="status" />
                  <p className="mt-2 text-muted">Fetching live API records...</p>
                </div>
              ) : error ? (
                <div className="text-center py-5 text-danger">
                  <p>{error}</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Transaction Reference</th>
                        <th>Method ID</th>
                        <th>Amount</th>
                        <th>Currency</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ledgerLogs.length > 0 ? (
                        ledgerLogs.map((log: any) => (
                          <tr key={log.id}>
                            <td><code>{log.idempotencyKey}</code></td>
                            <td>{log.payoutMethodId}</td>
                            <td>{(log.amountMinor / 100).toFixed(2)}</td>
                            <td><span className="badge bg-info">{log.currency}</span></td>
                            <td><span className="badge bg-success">{log.status}</span></td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="text-center py-4 text-muted">
                            No active payout transactions or pending batch records found in the database.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardBody>
          </Card>
        </Col>

        <Col lg={4} className="mb-4">
          <Card className="border-0 shadow-sm border-danger h-100">
            <div className="card-header bg-soft-danger border-0 py-3">
              <h5 className="mb-0 text-danger fw-bold">🔐 Security Controls</h5>
            </div>
            <CardBody className="d-flex flex-column justify-content-between">
              <div>
                <p className="small text-muted mb-3">
                  Authorized security roles may trigger immediate system-wide suspensions to prevent ongoing transaction risks.
                </p>
                <div className="p-3 bg-light rounded border mb-3">
                  <span className="d-block small text-muted">System State:</span>
                  <strong className={killSwitchState.isActive ? 'text-danger' : 'text-success'}>
                    {killSwitchState.isActive ? 'HALTED' : 'OPERATIONAL'}
                  </strong>
                </div>
              </div>

              {!killSwitchState.isActive ? (
                <Button variant="danger" className="w-100 mt-auto py-2" onClick={() => setShowKillSwitchModal(true)}>
                  Trigger Payout Kill-Switch
                </Button>
              ) : (
                <Button variant="success" className="w-100 mt-auto py-2" onClick={() => handleToggleKillSwitch(false)} disabled={submitting}>
                  {submitting ? 'Updating...' : 'Restore System Operations'}
                </Button>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Modal show={showKillSwitchModal} onHide={() => setShowKillSwitchModal(false)} centered>
        <Modal.Header closeButton className="bg-danger text-white">
          <Modal.Title className="fw-bold">⚠️ Core Kill-Switch Activation</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          <p className="text-muted small mb-3">
            This action halts all payout submissions. An AuditEvent and SecurityEvent will be recorded in the database.
          </p>

          {actionError && (
            <div className="alert alert-danger py-2 small mb-3">
              {actionError}
            </div>
          )}

          <div className="mb-3">
            <label className="form-label small fw-bold">Incident Reference / Outage ID</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. INCIDENT-2026-98"
              value={incidentRef}
              onChange={(e) => setIncidentRef(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label small fw-bold">Reason for Escalation</label>
            <textarea
              className="form-control"
              rows={3}
              placeholder="Describe the transaction anomaly..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </div>

          <div className="mb-4">
            <label className="form-label small fw-bold text-danger">
              Type "FORCE HALT PAYOUTS" to confirm:
            </label>
            <input
              type="text"
              className="form-control border-danger"
              value={confirmPhrase}
              onChange={(e) => setConfirmPhrase(e.target.value)}
              required
            />
          </div>

          <Row className="gap-2 px-2">
            <Button variant="outline-secondary" className="col" onClick={() => setShowKillSwitchModal(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              className="col"
              onClick={() => handleToggleKillSwitch(true)}
              disabled={confirmPhrase !== 'FORCE HALT PAYOUTS' || submitting}
            >
              {submitting ? 'Executing...' : 'Force Suspend System'}
            </Button>
          </Row>
        </Modal.Body>
      </Modal>
    </AdminShell>
  );
}
