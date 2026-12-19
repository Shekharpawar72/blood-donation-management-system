import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Droplets,
  FileCheck2,
  Plus,
  QrCode,
  Tent,
  Trash2,
  Warehouse,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { StatCard } from '../../components/dashboard/StatCard';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { useSocket } from '../../hooks/useSocket';
import { BLOOD_GROUPS, URGENCY_LEVELS, formatDate } from '../../utils/constants';

export function HospitalDashboard() {
  const { socket } = useSocket();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Add Inventory Batch form
  const [invForm, setInvForm] = useState({
    bloodGroup: 'O+',
    componentType: 'Whole Blood',
    batchNumber: '',
    unitsAvailable: '5',
    collectionDate: new Date().toISOString().split('T')[0],
    expiryDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
  });

  // QR Verification form
  const [qrForm, setQrForm] = useState({
    qrPayload: '',
    appointmentCode: '',
    qrToken: '',
    unitsDonated: '1',
    hemoglobinAtDonation: '13.8',
    bloodPressure: '120/80 mmHg',
    verifiedByStaffName: 'Blood Bank Medical Officer',
  });

  // Urgent Request form
  const [reqForm, setReqForm] = useState({
    patientName: '',
    bloodGroup: 'O-',
    unitsRequired: '2',
    urgency: 'Critical',
    reason: '',
  });

  // Donation Camp form
  const [campForm, setCampForm] = useState({
    title: '',
    campDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    startTime: '09:00 AM',
    endTime: '04:00 PM',
    venue: '',
    targetUnits: '50',
  });

  const [txModalItem, setTxModalItem] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/hospitals/dashboard');
      setDashboard(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load hospital dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadData();
    socket.on('notification:new', refresh);
    return () => socket.off('notification:new', refresh);
  }, [socket, loadData]);

  const handleAddInventory = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/inventory', {
        ...invForm,
        unitsAvailable: Number(invForm.unitsAvailable),
      });
      setFeedback(`Added batch ${invForm.batchNumber} (${invForm.bloodGroup}).`);
      setInvForm((prev) => ({ ...prev, batchNumber: '' }));
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdjustStock = async (id, unitsDelta) => {
    try {
      await api.put(`/inventory/${id}`, {
        unitsDelta,
        action: unitsDelta > 0 ? 'ADD' : 'ISSUE',
        reason: unitsDelta > 0 ? 'Quick stock addition' : 'Clinical unit issued',
      });
      setFeedback('Inventory updated.');
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleDeleteInventory = async (id) => {
    try {
      await api.delete(`/inventory/${id}`);
      setFeedback('Inventory batch removed.');
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleVerifyQr = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/appointments/verify-qr', {
        ...qrForm,
        unitsDonated: Number(qrForm.unitsDonated),
        hemoglobinAtDonation: Number(qrForm.hemoglobinAtDonation),
      });
      setFeedback(res.data.message);
      setQrForm((prev) => ({ ...prev, qrPayload: '', appointmentCode: '', qrToken: '' }));
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateUrgentRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const hosp = dashboard.hospital;
      const res = await api.post('/requests', {
        ...reqForm,
        unitsRequired: Number(reqForm.unitsRequired),
        hospitalName: hosp.name,
        contactPhone: hosp.phone,
        city: hosp.city,
        address: hosp.address,
        coordinates: hosp.location?.coordinates,
      });
      setFeedback(res.data.message);
      setReqForm((prev) => ({ ...prev, patientName: '', reason: '' }));
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCamp = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/hospitals/camps', campForm);
      setFeedback('Donation camp scheduled.');
      setCampForm((prev) => ({ ...prev, title: '', venue: '' }));
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const stats = dashboard?.stats || {};
  const navItems = [
    { key: 'overview', label: 'Overview', icon: Warehouse },
    { key: 'inventory', label: 'Blood Inventory', icon: Droplets },
    { key: 'verify-qr', label: 'QR Verification', icon: QrCode, badge: stats.upcomingAppointmentsCount || 0 },
    { key: 'requests', label: 'Requests & Camps', icon: Tent },
    { key: 'donations', label: 'Donation Records', icon: FileCheck2 },
  ];

  return (
    <DashboardLayout
      title={dashboard?.hospital?.name || 'Hospital Blood Bank Portal'}
      subtitle="Manage blood stock, expiry alerts, QR donation verification, and urgent requests"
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
        <LoadingState rows={5} message="Loading hospital portal..." />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="Total Blood Stock"
                  value={`${stats.totalStockUnits || 0} u`}
                  subtitle="Non-expired units"
                  icon={Droplets}
                  accent="red"
                />
                <StatCard
                  title="Upcoming Appointments"
                  value={stats.upcomingAppointmentsCount || 0}
                  subtitle="Scheduled donor visits"
                  icon={Calendar}
                />
                <StatCard
                  title="Completed Donations"
                  value={stats.completedDonationsCount || 0}
                  subtitle="QR-verified units"
                  icon={FileCheck2}
                  accent="green"
                />
                <StatCard
                  title="Stock & Expiry Alerts"
                  value={(stats.lowStockAlertCount || 0) + (stats.expiryAlertCount || 0)}
                  subtitle={`${stats.lowStockAlertCount || 0} low, ${stats.expiryAlertCount || 0} expiring`}
                  icon={AlertTriangle}
                  accent="amber"
                />
              </div>

              {/* Blood Group Stock Grid */}
              <div className="card-surface p-6">
                <h2 className="text-base font-semibold text-[#1F2937]">Blood Group-Wise Stock</h2>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                  {BLOOD_GROUPS.map((bg) => {
                    const units = dashboard?.groupWiseStock?.[bg] || 0;
                    const isLow = units <= 5;
                    return (
                      <div
                        key={bg}
                        className={`rounded-xl border p-4 ${
                          isLow ? 'border-amber-200 bg-amber-50/50' : 'border-[#E5E7EB] bg-white'
                        }`}
                      >
                        <div className="text-sm font-bold text-[#C62828]">{bg}</div>
                        <div className="mt-1 text-xl font-bold tabular-nums text-[#1F2937]">
                          {units}
                        </div>
                        <div className="text-[11px] text-[#64748B]">
                          {isLow ? 'Low stock' : 'Healthy'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Alerts */}
              {dashboard?.expiryAlerts?.length > 0 && (
                <div className="card-surface border-amber-200 bg-amber-50/40 p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-700" />
                    Batches Expiring Within 7 Days
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {dashboard.expiryAlerts.map((item) => (
                      <div
                        key={item._id}
                        className="flex items-center justify-between rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs"
                      >
                        <span>
                          <strong>{item.batchNumber}</strong> ({item.bloodGroup}) &bull;{' '}
                          {item.unitsAvailable} u
                        </span>
                        <span className="font-medium text-amber-700">
                          Expires {formatDate(item.expiryDate)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="space-y-6">
              <div className="card-surface p-6">
                <h2 className="text-base font-semibold text-[#1F2937]">Add Blood Stock Batch</h2>
                <form
                  onSubmit={handleAddInventory}
                  className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-6"
                >
                  <div>
                    <label className="mb-1 block text-xs font-medium">Blood Group</label>
                    <select
                      value={invForm.bloodGroup}
                      onChange={(e) => setInvForm({ ...invForm, bloodGroup: e.target.value })}
                      className="input-field"
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Component</label>
                    <select
                      value={invForm.componentType}
                      onChange={(e) => setInvForm({ ...invForm, componentType: e.target.value })}
                      className="input-field"
                    >
                      {['Whole Blood', 'Packed RBC', 'Platelets', 'Plasma'].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Batch #</label>
                    <input
                      required
                      value={invForm.batchNumber}
                      onChange={(e) => setInvForm({ ...invForm, batchNumber: e.target.value })}
                      placeholder="MC-OP-102"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Units</label>
                    <input
                      required
                      type="number"
                      min={1}
                      value={invForm.unitsAvailable}
                      onChange={(e) => setInvForm({ ...invForm, unitsAvailable: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Expiry Date</label>
                    <input
                      required
                      type="date"
                      value={invForm.expiryDate}
                      onChange={(e) => setInvForm({ ...invForm, expiryDate: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div className="flex items-end">
                    <button type="submit" disabled={submitting} className="btn-primary w-full">
                      <Plus className="h-4 w-4" />
                      Add Batch
                    </button>
                  </div>
                </form>
              </div>

              <DataTable
                rows={dashboard?.inventoryItems || []}
                emptyMessage="No inventory batches added yet."
                columns={[
                  { key: 'batchNumber', label: 'Batch #' },
                  {
                    key: 'bloodGroup',
                    label: 'Group',
                    render: (r) => <span className="font-bold text-[#C62828]">{r.bloodGroup}</span>,
                  },
                  { key: 'componentType', label: 'Component' },
                  { key: 'unitsAvailable', label: 'Units' },
                  { key: 'expiryDate', label: 'Expires', render: (r) => formatDate(r.expiryDate) },
                  { key: 'status', label: 'Status', render: (r) => <StatusBadge label={r.status} /> },
                  {
                    key: 'actions',
                    label: 'Stock Actions',
                    render: (r) => (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(r._id, 1)}
                          className="rounded border border-[#E5E7EB] px-2 py-1 text-xs font-semibold hover:bg-slate-50"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(r._id, -1)}
                          className="rounded border border-[#E5E7EB] px-2 py-1 text-xs font-semibold hover:bg-slate-50"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => setTxModalItem(r)}
                          className="text-xs font-medium text-[#C62828] hover:underline"
                        >
                          History
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteInventory(r._id)}
                          className="text-slate-400 hover:text-red-600"
                          title="Delete batch"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ),
                  },
                ]}
              />
            </div>
          )}

          {activeTab === 'verify-qr' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="card-surface p-6 lg:col-span-5">
                <h2 className="flex items-center gap-2 text-base font-semibold text-[#1F2937]">
                  <QrCode className="h-5 w-5 text-[#C62828]" />
                  Verify Donor QR & Confirm Donation
                </h2>
                <p className="mt-1 text-xs text-[#64748B]">
                  Single-use cryptographic verification prevents duplicate donations and auto-updates inventory.
                </p>

                <form onSubmit={handleVerifyQr} className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      Paste Scanned QR JSON Payload (or enter code/token below)
                    </label>
                    <textarea
                      rows={2}
                      value={qrForm.qrPayload}
                      onChange={(e) => setQrForm({ ...qrForm, qrPayload: e.target.value })}
                      placeholder='{"appointmentCode":"APT-...","qrToken":"..."}'
                      className="input-field font-mono text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium">Appointment Code</label>
                      <input
                        value={qrForm.appointmentCode}
                        onChange={(e) => setQrForm({ ...qrForm, appointmentCode: e.target.value })}
                        placeholder="APT-XXXX"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">QR Token</label>
                      <input
                        value={qrForm.qrToken}
                        onChange={(e) => setQrForm({ ...qrForm, qrToken: e.target.value })}
                        className="input-field"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium">Units Donated</label>
                      <input
                        type="number"
                        min={1}
                        max={2}
                        value={qrForm.unitsDonated}
                        onChange={(e) => setQrForm({ ...qrForm, unitsDonated: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">Hemoglobin (g/dL)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={qrForm.hemoglobinAtDonation}
                        onChange={(e) =>
                          setQrForm({ ...qrForm, hemoglobinAtDonation: e.target.value })
                        }
                        className="input-field"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Verified By Staff</label>
                    <input
                      value={qrForm.verifiedByStaffName}
                      onChange={(e) => setQrForm({ ...qrForm, verifiedByStaffName: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <button type="submit" disabled={submitting} className="btn-primary w-full">
                    {submitting ? 'Verifying QR...' : 'Verify QR & Complete Donation'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7">
                <DataTable
                  rows={dashboard?.appointments || []}
                  emptyMessage="No donor appointments scheduled."
                  columns={[
                    { key: 'appointmentCode', label: 'Code' },
                    {
                      key: 'donor',
                      label: 'Donor',
                      render: (a) => (
                        <div>
                          <div className="font-medium">{a.donorUser?.name}</div>
                          <div className="text-xs text-[#C62828]">{a.donor?.bloodGroup}</div>
                        </div>
                      ),
                    },
                    {
                      key: 'scheduledDate',
                      label: 'Date & Slot',
                      render: (a) => `${formatDate(a.scheduledDate)} (${a.timeSlot})`,
                    },
                    { key: 'status', label: 'Status', render: (a) => <StatusBadge label={a.status} /> },
                  ]}
                />
              </div>
            </div>
          )}

          {activeTab === 'requests' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="card-surface p-6 lg:col-span-6">
                <h2 className="text-base font-semibold text-[#1F2937]">
                  Create Urgent Hospital Blood Request
                </h2>
                <form onSubmit={handleCreateUrgentRequest} className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Patient / Ward Reference</label>
                    <input
                      required
                      value={reqForm.patientName}
                      onChange={(e) => setReqForm({ ...reqForm, patientName: e.target.value })}
                      className="input-field"
                      placeholder="ICU Ward 3 - Trauma Case"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium">Blood Group</label>
                      <select
                        value={reqForm.bloodGroup}
                        onChange={(e) => setReqForm({ ...reqForm, bloodGroup: e.target.value })}
                        className="input-field"
                      >
                        {BLOOD_GROUPS.map((bg) => (
                          <option key={bg} value={bg}>
                            {bg}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">Units</label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={reqForm.unitsRequired}
                        onChange={(e) => setReqForm({ ...reqForm, unitsRequired: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">Urgency</label>
                      <select
                        value={reqForm.urgency}
                        onChange={(e) => setReqForm({ ...reqForm, urgency: e.target.value })}
                        className="input-field"
                      >
                        {URGENCY_LEVELS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Notes</label>
                    <input
                      value={reqForm.reason}
                      onChange={(e) => setReqForm({ ...reqForm, reason: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <button type="submit" disabled={submitting} className="btn-primary">
                    Broadcast & Match Nearby Donors
                  </button>
                </form>
              </div>

              <div className="card-surface p-6 lg:col-span-6">
                <h2 className="text-base font-semibold text-[#1F2937]">
                  Organize Blood Donation Camp
                </h2>
                <form onSubmit={handleCreateCamp} className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Camp Title</label>
                    <input
                      required
                      value={campForm.title}
                      onChange={(e) => setCampForm({ ...campForm, title: e.target.value })}
                      className="input-field"
                      placeholder="University Voluntary Blood Drive"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium">Date</label>
                      <input
                        required
                        type="date"
                        value={campForm.campDate}
                        onChange={(e) => setCampForm({ ...campForm, campDate: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">Target Units</label>
                      <input
                        type="number"
                        min={5}
                        value={campForm.targetUnits}
                        onChange={(e) => setCampForm({ ...campForm, targetUnits: e.target.value })}
                        className="input-field"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Venue</label>
                    <input
                      required
                      value={campForm.venue}
                      onChange={(e) => setCampForm({ ...campForm, venue: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <button type="submit" disabled={submitting} className="btn-secondary">
                    Schedule Donation Camp
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'donations' && (
            <DataTable
              rows={dashboard?.donations || []}
              emptyMessage="No completed donations logged at this hospital yet."
              columns={[
                { key: 'certificateNumber', label: 'Certificate #' },
                { key: 'donor', label: 'Donor', render: (d) => d.donorUser?.name || 'Donor' },
                {
                  key: 'bloodGroup',
                  label: 'Blood Group',
                  render: (d) => <span className="font-bold text-[#C62828]">{d.bloodGroup}</span>,
                },
                { key: 'unitsDonated', label: 'Units' },
                { key: 'donationDate', label: 'Date', render: (d) => formatDate(d.donationDate) },
                { key: 'verifiedByStaffName', label: 'Verified By' },
              ]}
            />
          )}
        </>
      )}

      {/* Stock Transaction History Modal */}
      <Modal
        open={Boolean(txModalItem)}
        onClose={() => setTxModalItem(null)}
        title={`Stock History: ${txModalItem?.batchNumber || ''} (${txModalItem?.bloodGroup || ''})`}
      >
        {txModalItem && (
          <div className="space-y-2">
            {(txModalItem.transactions || []).map((tx, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-lg border border-[#E5E7EB] p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#1F2937]">
                    {tx.type} ({tx.unitsChange > 0 ? `+${tx.unitsChange}` : tx.unitsChange} u)
                  </p>
                  <p className="text-[#64748B]">{tx.reason}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">
                    {tx.previousUnits} &rarr; {tx.newUnits} u
                  </p>
                  <p className="text-[#64748B]">{formatDate(tx.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
