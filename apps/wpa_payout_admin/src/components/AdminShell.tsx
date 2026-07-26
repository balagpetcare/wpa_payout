'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAdminAuth } from '@/context/AuthContext';
import { Button } from 'react-bootstrap';

interface AdminShellProps {
  children: React.ReactNode;
  pageTitle: string;
  requiredRole?: string;
  requiredCountry?: string;
}

export function AdminShell({ children, pageTitle, requiredRole, requiredCountry }: AdminShellProps) {
  const { user, loading, signOut } = useAdminAuth();
  const pathname = usePathname();

  if (loading) {
    return (
      <div className="vh-100 d-flex align-items-center justify-content-center bg-light">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status" />
          <p className="mt-2 text-muted small">Loading session authorization...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // AuthProvider handles redirect to /auth/sign-in
  }

  // Authorization Check
  if (requiredRole && !user.roles.includes(requiredRole) && !user.roles.includes('GLOBAL_SUPER_ADMIN')) {
    return (
      <AdminShell pageTitle={pageTitle}>
        <div className="alert alert-danger p-4 text-center my-5 shadow-sm">
          <h5 className="fw-bold">Permission Denied</h5>
          <p className="mb-0 small">Your assigned roles ({user.roles.join(', ')}) do not grant permission to view this module ({requiredRole} required).</p>
        </div>
      </AdminShell>
    );
  }

  if (requiredCountry && !user.countryScopes.includes(requiredCountry) && !user.countryScopes.includes('*')) {
    return (
      <AdminShell pageTitle={pageTitle}>
        <div className="alert alert-warning p-4 text-center my-5 shadow-sm">
          <h5 className="fw-bold">Country Scope Violation</h5>
          <p className="mb-0 small">Your country scopes ({user.countryScopes.join(', ')}) do not permit access to region {requiredCountry}.</p>
        </div>
      </AdminShell>
    );
  }

  const menuItems = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Withdrawals', path: '/withdrawals' },
    { label: 'Payout Orders', path: '/payout-orders' },
    { label: 'Payout Batches', path: '/payout-batches' },
    { label: 'Approvals', path: '/approvals' },
    { label: 'Beneficiaries', path: '/beneficiaries' },
    { label: 'Payout Methods', path: '/payout-methods' },
    { label: 'Compliance', path: '/compliance' },
    { label: 'Risk Reviews', path: '/risk-reviews' },
    { label: 'Schedules', path: '/schedules' },
    { label: 'Providers', path: '/providers' },
    { label: 'Provider Health', path: '/provider-health' },
    { label: 'Provider Credentials', path: '/provider-credentials' },
    { label: 'Country Routing', path: '/country-routing' },
    { label: 'Fees & Limits', path: '/fees-limits' },
    { label: 'Ledger', path: '/ledger' },
    { label: 'Reconciliation', path: '/reconciliation' },
    { label: 'Reports', path: '/reports' },
    { label: 'Notifications', path: '/notifications' },
    { label: 'Admin Users', path: '/admin-users' },
    { label: 'Roles & Permissions', path: '/roles-permissions' },
    { label: 'Audit Logs', path: '/audit-logs' },
    { label: 'Security Events', path: '/security-events' },
    { label: 'System Settings', path: '/system-settings' },
  ];

  return (
    <div className="d-flex vh-100 overflow-hidden">
      {/* Sidebar Navigation */}
      <div className="bg-dark text-white p-3 d-flex flex-column justify-content-between" style={{ width: '260px', minWidth: '260px' }}>
        <div className="overflow-auto">
          <div className="py-2 mb-3 border-bottom border-secondary text-center">
            <h5 className="fw-bold text-primary mb-0">WPA PAYOUT ADMIN</h5>
          </div>

          <ul className="nav nav-pills flex-column mb-auto">
            {menuItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <li key={item.path} className="nav-item mb-1">
                  <Link
                    href={item.path}
                    className={`nav-link text-truncate ${isActive ? 'active bg-primary text-white' : 'text-white-50'}`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Authenticated User Metadata Footer */}
        <div className="border-top border-secondary pt-3 mt-auto">
          <div className="d-flex align-items-center justify-content-between">
            <div className="small text-truncate me-2">
              <div className="fw-bold text-truncate">{user.name}</div>
              <div className="text-muted small text-truncate">{user.roles[0] || 'User'}</div>
              <div className="text-primary small" style={{ fontSize: '10px' }}>
                Scopes: {user.countryScopes.join(', ')} / {user.sourceAppScopes.join(', ')}
              </div>
            </div>
            <Button size="sm" variant="outline-danger" onClick={signOut}>Sign Out</Button>
          </div>
        </div>
      </div>

      {/* Header & Main Content */}
      <div className="flex-grow-1 d-flex flex-column overflow-auto">
        <header className="navbar navbar-expand-lg navbar-light bg-white border-bottom px-4 py-3 shadow-sm d-flex justify-content-between">
          <div>
            <h5 className="mb-0 fw-bold text-dark">{pageTitle}</h5>
          </div>
          <div className="text-muted small">
            Navigation: <span className="text-primary">{pageTitle}</span>
          </div>
        </header>

        <main className="p-4 flex-grow-1 bg-light">
          {children}
        </main>
      </div>
    </div>
  );
}
