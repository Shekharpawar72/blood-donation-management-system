import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  CheckCircle2,
  Droplets,
  Settings,
  ShieldAlert,
  Users,
  XCircle,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { StatCard } from '../../components/dashboard/StatCard';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { DataTable } from '../../components/common/DataTable';
import { ConfirmDialog } from '../../components/common/Modal';
import { BLOOD_GROUPS, formatDate } from '../../utils/constants';

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [eligibility, setEligibility] = useState(null);
  const [userFilterRole, setUserFilterRole] = useState('all');
  const [userSearch, setUserSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [confirmUser, setConfirmUser] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, usersRes, analyticsRes, eligRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/users', { params: { role: userFilterRole, search: userSearch || undefined } }),
        api.get('/admin/analytics'),
        api.get('/admin/eligibility'),
      ]);
      setDashboard(dashRes.data.data);
      setUsers(usersRes.data.data || []);
      setAnalytics(analyticsRes.data.data);
      setEligibility(eligRes.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load administrator dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [userFilterRole, userSearch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleVerifyHospital = async (hospitalId, verificationStatus) => {
    try {
      const res = await api.put(`/admin/hospitals/${hospitalId}/verify`, {
        verificationStatus,
        rejectionReason: verificationStatus === 'rejected' ? 'Incomplete licensing details' : '',
      });
      setFeedback(res.data.message);
      loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleConfirmToggleBlock = async () => {
    if (!confirmUser) return;
    try {
      const res = await api.put(`/admin/users/${confirmUser._id}/block`, {
        isBlocked: !confirmUser.isBlocked,
        blockedReason: !confirmUser.isBlocked ? 'Flagged by administrator' : '',
      });
      setFeedback(res.data.message);
      setConfirmUser(null);
      loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleSaveEligibility = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/admin/eligibility', eligibility);
      setFeedback(res.data.message);
      setEligibility(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const stats = dashboard?.stats || {};
  const navItems = [
    { key: 'overview', label: 'Overview & Verification', icon: Activity, badge: stats.pendingHospitalsCount || 0 },
    { key: 'users', label: 'User Management', icon: Users },
    { key: 'analytics', label: 'Analytics & Requests', icon: BarChart3 },
    { key: 'rules', label: 'Eligibility Rules', icon: Settings },
  ];

  return (
    <DashboardLayout
      title="Administrator Control Center"
      subtitle="Platform analytics, hospital verification, user moderation, and donor eligibility configuration"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {error && (
        <div className="mb-4">
          <AlertBanner type="error" message={error} onClose={() => setError('')} />
        </div>
      )}
      {feedback && (
        <div className="mb-4">
          <AlertBanner type="success" message={feedback} onClose={() => setFeedback('')} />
        </div>
      )}

      {loading && !dashboard ? (
        <LoadingState rows={5} message="Loading platform metrics..." />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="Total Users"
                  value={stats.totalUsers || 0}
                  subtitle={`${stats.totalDonors || 0} donors, ${stats.totalPatients || 0} patients`}
                  icon={Users}
                />
                <StatCard
                  title="Verified Hospitals"
                  value={stats.totalHospitals || 0}
                  subtitle={`${stats.pendingHospitalsCount || 0} pending review`}
                  icon={Building2}
                  accent="amber"
                />
                <StatCard
                  title="Blood Requests"
                  value={stats.totalRequests || 0}
                  subtitle={`${stats.pendingRequests || 0} active`}
                  icon={Droplets}
                  accent="red"
                />
                <StatCard
                  title="Completed Donations"
                  value={stats.completedDonations || 0}
                  subtitle={`${stats.totalInventoryUnits || 0} units in stock`}
                  icon={CheckCircle2}
                  accent="green"
                />
              </div>

              {/* Blood Group Availability */}
              <div className="card-surface p-6">
                <h2 className="text-base font-semibold text-[#1F2937]">
                  Platform Blood Group Availability
                </h2>
                <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-8">
                  {BLOOD_GROUPS.map((bg) => (
                    <div key={bg} className="rounded-lg border border-[#E5E7EB] p-3 text-center">
                      <div className="text-xs font-bold text-[#C62828]">{bg}</div>
                      <div className="mt-1 text-lg font-bold tabular-nums text-[#1F2937]">
                        {dashboard?.bloodGroupAvailability?.[bg] || 0}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pending Hospital Verification Queue */}
              <div className="card-surface p-6">
                <h2 className="mb-4 text-base font-semibold text-[#1F2937]">
                  Hospital Verification Queue
                </h2>
                {dashboard?.pendingHospitals?.length === 0 ? (
                  <p className="text-sm text-slate-500">All hospital applications have been processed.</p>
                ) : (
                  <div className="space-y-3">
                    {dashboard.pendingHospitals.map((h) => (
                      <div
                        key={h._id}
                        className="flex flex-col justify-between gap-4 rounded-xl border border-[#E5E7EB] p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <h3 className="text-sm font-semibold text-[#1F2937]">{h.name}</h3>
                          <p className="mt-0.5 text-xs text-[#64748B]">
                            Reg: {h.registrationNumber} &bull; License: {h.licenseNumber} &bull;{' '}
                            {h.city}, {h.state}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            Contact: {h.email} &bull; {h.phone}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleVerifyHospital(h._id, 'approved')}
                            className="btn-primary px-3 py-1.5 text-xs"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerifyHospital(h._id, 'rejected')}
                            className="btn-secondary px-3 py-1.5 text-xs"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-2">
                  {['all', 'donor', 'patient', 'hospital'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setUserFilterRole(r)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                        userFilterRole === r
                          ? 'bg-[#C62828] text-white'
                          : 'bg-slate-100 text-[#64748B] hover:text-[#1F2937]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, city..."
                  className="input-field max-w-xs"
                />
              </div>

              <DataTable
                rows={users}
                emptyMessage="No users matched the filter."
                columns={[
                  { key: 'name', label: 'Name' },
                  { key: 'email', label: 'Email' },
                  {
                    key: 'role',
                    label: 'Role',
                    render: (u) => <span className="capitalize font-medium">{u.role}</span>,
                  },
                  { key: 'city', label: 'City' },
                  {
                    key: 'status',
                    label: 'Status',
                    render: (u) => (
                      <StatusBadge label={u.isBlocked ? 'Blocked' : 'Available'} />
                    ),
                  },
                  {
                    key: 'action',
                    label: 'Moderation',
                    render: (u) =>
                      u.role !== 'admin' ? (
                        <button
                          type="button"
                          onClick={() => setConfirmUser(u)}
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            u.isBlocked ? 'text-emerald-700' : 'text-[#C62828]'
                          } hover:underline`}
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          {u.isBlocked ? 'Unblock' : 'Block User'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Protected</span>
                      ),
                  },
                ]}
              />
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="card-surface p-6">
                  <h2 className="text-base font-semibold text-[#1F2937]">Monthly Donation Activity</h2>
                  <div className="mt-4 space-y-2.5">
                    {analytics?.monthlyDonations?.length === 0 ? (
                      <p className="text-sm text-slate-500">No donations recorded in recent months.</p>
                    ) : (
                      analytics?.monthlyDonations?.map((m) => (
                        <div
                          key={`${m._id.year}-${m._id.month}`}
                          className="flex items-center justify-between rounded-lg border border-[#E5E7EB] px-4 py-2.5 text-sm"
                        >
                          <span className="font-medium">
                            {m._id.year}-{String(m._id.month).padStart(2, '0')}
                          </span>
                          <span className="tabular-nums text-[#64748B]">
                            {m.donations} donation(s) &bull; <strong className="text-[#1F2937]">{m.units} units</strong>
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="card-surface p-6">
                  <h2 className="text-base font-semibold text-[#1F2937]">Blood Requests by Group</h2>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {analytics?.requestsByGroup?.length === 0 ? (
                      <p className="text-sm text-slate-500">No blood requests yet.</p>
                    ) : (
                      analytics?.requestsByGroup?.map((g) => (
                        <div
                          key={g._id}
                          className="flex items-center justify-between rounded-lg border border-[#E5E7EB] p-3 text-sm"
                        >
                          <span className="font-bold text-[#C62828]">{g._id}</span>
                          <span className="text-xs text-[#64748B]">
                            {g.count} req ({g.totalUnits} u)
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="card-surface p-6">
                <h2 className="mb-4 text-base font-semibold text-[#1F2937]">Recent Blood Requests</h2>
                <DataTable
                  rows={dashboard?.recentRequests || []}
                  columns={[
                    { key: 'patientName', label: 'Patient' },
                    {
                      key: 'bloodGroup',
                      label: 'Group',
                      render: (r) => <span className="font-bold text-[#C62828]">{r.bloodGroup}</span>,
                    },
                    { key: 'unitsRequired', label: 'Units' },
                    { key: 'urgency', label: 'Urgency', render: (r) => <StatusBadge label={r.urgency} /> },
                    { key: 'status', label: 'Status', render: (r) => <StatusBadge label={r.status} /> },
                    { key: 'createdAt', label: 'Created', render: (r) => formatDate(r.createdAt) },
                  ]}
                />
              </div>
            </div>
          )}

          {activeTab === 'rules' && eligibility && (
            <div className="card-surface max-w-2xl p-6 sm:p-8">
              <h2 className="text-lg font-semibold text-[#1F2937]">
                Configure Donor Eligibility & Matching Rules
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Changes immediately invalidate Redis config cache and apply to all new smart donor matches.
              </p>

              <form onSubmit={handleSaveEligibility} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  { key: 'minAge', label: 'Minimum Donor Age' },
                  { key: 'maxAge', label: 'Maximum Donor Age' },
                  { key: 'minWeightKg', label: 'Minimum Weight (kg)' },
                  { key: 'donationCooldownDays', label: 'Donation Cooldown (days)' },
                  { key: 'minHemoglobinMale', label: 'Min Hemoglobin Male (g/dL)', step: '0.1' },
                  { key: 'minHemoglobinFemale', label: 'Min Hemoglobin Female (g/dL)', step: '0.1' },
                  { key: 'defaultSearchRadiusKm', label: 'Default Search Radius (km)' },
                  { key: 'maxSearchRadiusKm', label: 'Max Expansion Radius (km)' },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="mb-1 block text-xs font-medium text-[#1F2937]">{f.label}</label>
                    <input
                      type="number"
                      step={f.step || '1'}
                      value={eligibility[f.key]}
                      onChange={(e) =>
                        setEligibility({ ...eligibility, [f.key]: Number(e.target.value) })
                      }
                      className="input-field"
                    />
                  </div>
                ))}

                <div className="sm:col-span-2">
                  <button type="submit" className="btn-primary">
                    Save Eligibility Configuration
                  </button>
                </div>
              </form>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmUser)}
        onClose={() => setConfirmUser(null)}
        onConfirm={handleConfirmToggleBlock}
        title={confirmUser?.isBlocked ? 'Unblock User' : 'Block Suspicious User'}
        message={`Are you sure you want to ${
          confirmUser?.isBlocked ? 'unblock' : 'block'
        } ${confirmUser?.name} (${confirmUser?.email})?`}
        confirmText={confirmUser?.isBlocked ? 'Unblock' : 'Block User'}
      />
    </DashboardLayout>
  );
}



