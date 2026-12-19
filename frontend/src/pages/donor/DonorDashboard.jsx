import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Award,
  Calendar,
  Check,
  Download,
  Droplets,
  HeartPulse,
  MapPin,
  QrCode,
  UserCheck,
  X,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { StatCard } from '../../components/dashboard/StatCard';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState, EmptyState } from '../../components/common/LoadingState';
import { Modal } from '../../components/common/Modal';
import { DataTable } from '../../components/common/DataTable';
import { useSocket } from '../../hooks/useSocket';
import {
  BLOOD_GROUPS,
  TIME_SLOTS,
  downloadCertificateHtml,
  formatDate,
} from '../../utils/constants';

export function DonorDashboard() {
  const { socket } = useSocket();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [camps, setCamps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Modals & forms
  const [qrModal, setQrModal] = useState(null);
  const [bookForm, setBookForm] = useState({
    hospitalId: '',
    bloodRequestId: '',
    scheduledDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    timeSlot: TIME_SLOTS[0],
    notes: '',
  });
  const [profileForm, setProfileForm] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, hospRes, campRes] = await Promise.all([
        api.get('/donors/me/dashboard'),
        api.get('/hospitals'),
        api.get('/hospitals/camps'),
      ]);
      const data = dashRes.data.data;
      setDashboard(data);
      setHospitals(hospRes.data.data || []);
      setCamps(campRes.data.data || []);

      if (hospRes.data.data?.length > 0 && !bookForm.hospitalId) {
        setBookForm((prev) => ({ ...prev, hospitalId: hospRes.data.data[0]._id }));
      }
      if (data?.donor) {
        setProfileForm({
          name: data.donor.user?.name || '',
          phone: data.donor.user?.phone || '',
          bloodGroup: data.donor.bloodGroup,
          age: data.donor.age,
          weightKg: data.donor.weightKg,
          hemoglobinLevel: data.donor.hemoglobinLevel,
          city: data.donor.city,
          state: data.donor.state,
          address: data.donor.address,
        });
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load donor dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return undefined;
    const onNewAlert = () => loadData();
    socket.on('notification:new', onNewAlert);
    return () => socket.off('notification:new', onNewAlert);
  }, [socket, loadData]);

  const handleToggleAvailability = async () => {
    try {
      const res = await api.put('/donors/availability', {});
      setFeedback(res.data.message);
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleRespondRequest = async (requestId, responseStatus) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await api.put(`/requests/${requestId}/respond`, { responseStatus });
      setFeedback(res.data.message);
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/appointments', {
        ...bookForm,
        bloodRequestId: bookForm.bloodRequestId || null,
      });
      setFeedback('Appointment confirmed! Your QR pass is ready.');
      setQrModal({
        ...res.data.data.appointment,
        qrVerificationPayload: res.data.data.qrVerificationPayload,
      });
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadCertificate = async (donationId) => {
    try {
      const res = await api.get(`/appointments/donations/${donationId}/certificate`);
      downloadCertificateHtml(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await api.put('/donors/profile', profileForm);
      setFeedback(res.data.message);
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterCamp = async (campId) => {
    try {
      const res = await api.post(`/hospitals/camps/${campId}/register`);
      setFeedback(res.data.message);
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const stats = dashboard?.stats || {};
  const navItems = [
    { key: 'overview', label: 'Overview', icon: Activity },
    {
      key: 'requests',
      label: 'Blood Requests',
      icon: HeartPulse,
      badge: stats.pendingRequestsCount || 0,
    },
    { key: 'appointments', label: 'Appointments & QR', icon: Calendar },
    { key: 'history', label: 'Donations & Certificates', icon: Award },
    { key: 'profile', label: 'Profile & Camps', icon: UserCheck },
  ];

  return (
    <DashboardLayout
      title="Donor Dashboard"
      subtitle="Manage availability, respond to nearby blood alerts, and track donation eligibility"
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
        <LoadingState rows={5} message="Loading donor portal..." />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="Blood Group"
                  value={stats.bloodGroup || 'N/A'}
                  subtitle="Verified RBC Type"
                  icon={Droplets}
                  accent="red"
                />
                <StatCard
                  title="Total Donations"
                  value={stats.totalDonations || 0}
                  subtitle="Lifetime completed units"
                  icon={Award}
                  accent="green"
                />
                <StatCard
                  title="Next Eligible Date"
                  value={
                    stats.nextEligibleDate && new Date(stats.nextEligibleDate) > new Date()
                      ? formatDate(stats.nextEligibleDate)
                      : 'Eligible Now'
                  }
                  subtitle="90-day medical cooldown"
                  icon={Calendar}
                />
                <div className="card-surface flex flex-col justify-between p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
                      Availability
                    </span>
                    <StatusBadge label={stats.isAvailable ? 'Available' : 'Unavailable'} />
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleAvailability}
                    className={`mt-3 w-full rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                      stats.isAvailable
                        ? 'border border-[#E5E7EB] bg-slate-50 text-[#1F2937] hover:bg-slate-100'
                        : 'bg-[#C62828] text-white hover:bg-[#A51D1D]'
                    }`}
                  >
                    {stats.isAvailable ? 'Pause Availability' : 'Mark Available to Donate'}
                  </button>
                </div>
              </div>

              {/* Pending Matched Requests */}
              <div className="card-surface p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-[#1F2937]">
                      Pending Blood Alerts Matched to You
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Accepting shares your contact only with that requester so a donation can be coordinated.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('requests')}
                    className="text-xs font-semibold text-[#C62828] hover:underline"
                  >
                    View All Requests
                  </button>
                </div>

                {dashboard?.pendingRequests?.length === 0 ? (
                  <EmptyState
                    icon={HeartPulse}
                    title="No pending matched alerts"
                    description="You will receive real-time alerts here when a compatible blood request arises nearby."
                  />
                ) : (
                  <div className="space-y-3">
                    {dashboard.pendingRequests.map((req) => (
                      <div
                        key={req._id}
                        className="flex flex-col justify-between gap-4 rounded-xl border border-[#E5E7EB] p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-[#FEF2F2] px-2 py-0.5 text-xs font-bold text-[#C62828]">
                              {req.bloodGroup}
                            </span>
                            <StatusBadge label={req.urgency} />
                            <span className="text-sm font-semibold text-[#1F2937]">
                              {req.patientName} ({req.unitsRequired} unit{req.unitsRequired > 1 ? 's' : ''})
                            </span>
                          </div>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-[#64748B]">
                            <MapPin className="h-3.5 w-3.5" />
                            {req.hospitalName}, {req.city}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleRespondRequest(req._id, 'Accepted')}
                            className="btn-primary px-3 py-1.5 text-xs"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Accept
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleRespondRequest(req._id, 'Rejected')}
                            className="btn-secondary px-3 py-1.5 text-xs"
                          >
                            <X className="h-3.5 w-3.5" />
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'requests' && (
            <div className="space-y-6">
              <div className="card-surface p-6">
                <h2 className="text-base font-semibold text-[#1F2937]">Accepted Requests</h2>
                <p className="mb-4 text-xs text-[#64748B]">
                  Requests you accepted. Book an appointment slot to receive your QR pass.
                </p>
                {dashboard?.acceptedRequests?.length === 0 ? (
                  <p className="text-sm text-slate-500">No accepted requests yet.</p>
                ) : (
                  <div className="space-y-3">
                    {dashboard.acceptedRequests.map((req) => (
                      <div
                        key={req._id}
                        className="flex flex-col justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/40 p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#C62828]">{req.bloodGroup}</span>
                            <span className="text-sm font-semibold text-[#1F2937]">
                              {req.patientName} &bull; {req.hospitalName}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#64748B]">
                            Contact: {req.contactPhone} &bull; {req.city}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setBookForm((prev) => ({ ...prev, bloodRequestId: req._id }));
                            setActiveTab('appointments');
                          }}
                          className="btn-primary text-xs"
                        >
                          Book Appointment
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card-surface p-6">
                <h2 className="mb-4 text-base font-semibold text-[#1F2937]">
                  Nearby Open Blood Requests (50 km)
                </h2>
                <DataTable
                  rows={dashboard?.nearbyRequests || []}
                  emptyMessage="No active blood requests nearby."
                  columns={[
                    {
                      key: 'bloodGroup',
                      label: 'Blood Group',
                      render: (r) => <span className="font-bold text-[#C62828]">{r.bloodGroup}</span>,
                    },
                    { key: 'patientName', label: 'Patient' },
                    { key: 'hospitalName', label: 'Hospital' },
                    { key: 'unitsRequired', label: 'Units' },
                    { key: 'urgency', label: 'Urgency', render: (r) => <StatusBadge label={r.urgency} /> },
                    {
                      key: 'actions',
                      label: 'Action',
                      render: (r) => (
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(r._id, 'Accepted')}
                          className="text-xs font-semibold text-[#C62828] hover:underline"
                        >
                          Volunteer / Accept
                        </button>
                      ),
                    },
                  ]}
                />
              </div>
            </div>
          )}

          {activeTab === 'appointments' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="card-surface p-6 lg:col-span-5">
                <h2 className="text-base font-semibold text-[#1F2937]">Book Donation Appointment</h2>
                <p className="mt-1 text-xs text-[#64748B]">
                  Generates a unique single-use QR pass verified by hospital staff on arrival.
                </p>

                <form onSubmit={handleBookAppointment} className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#1F2937]">
                      Verified Hospital / Blood Bank
                    </label>
                    <select
                      required
                      value={bookForm.hospitalId}
                      onChange={(e) => setBookForm({ ...bookForm, hospitalId: e.target.value })}
                      className="input-field"
                    >
                      <option value="">Select a blood bank</option>
                      {hospitals.map((h) => (
                        <option key={h._id} value={h._id}>
                          {h.name} ({h.city})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#1F2937]">Date</label>
                    <input
                      required
                      type="date"
                      value={bookForm.scheduledDate}
                      onChange={(e) => setBookForm({ ...bookForm, scheduledDate: e.target.value })}
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#1F2937]">Time Slot</label>
                    <select
                      value={bookForm.timeSlot}
                      onChange={(e) => setBookForm({ ...bookForm, timeSlot: e.target.value })}
                      className="input-field"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#1F2937]">Notes (Optional)</label>
                    <input
                      type="text"
                      value={bookForm.notes}
                      onChange={(e) => setBookForm({ ...bookForm, notes: e.target.value })}
                      placeholder="Linked request or special note"
                      className="input-field"
                    />
                  </div>

                  <button type="submit" disabled={submitting} className="btn-primary w-full">
                    <QrCode className="h-4 w-4" />
                    {submitting ? 'Booking...' : 'Confirm & Generate QR Pass'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7">
                <DataTable
                  rows={dashboard?.appointments || []}
                  emptyMessage="No donation appointments scheduled yet."
                  columns={[
                    { key: 'appointmentCode', label: 'Code' },
                    {
                      key: 'hospital',
                      label: 'Hospital',
                      render: (a) => a.hospital?.name || 'Blood Bank',
                    },
                    {
                      key: 'scheduledDate',
                      label: 'Date & Slot',
                      render: (a) => (
                        <div>
                          <div className="font-medium">{formatDate(a.scheduledDate)}</div>
                          <div className="text-xs text-[#64748B]">{a.timeSlot}</div>
                        </div>
                      ),
                    },
                    { key: 'status', label: 'Status', render: (a) => <StatusBadge label={a.status} /> },
                    {
                      key: 'qr',
                      label: 'QR Pass',
                      render: (a) => (
                        <button
                          type="button"
                          onClick={() => setQrModal(a)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#C62828] hover:underline"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          View QR
                        </button>
                      ),
                    },
                  ]}
                />
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#1F2937]">
                  Donation History & Certificates
                </h2>
              </div>
              <DataTable
                rows={dashboard?.donations || []}
                emptyMessage="No completed donations recorded yet."
                columns={[
                  { key: 'certificateNumber', label: 'Certificate #' },
                  {
                    key: 'hospital',
                    label: 'Hospital',
                    render: (d) => `${d.hospital?.name || ''} (${d.hospital?.city || ''})`,
                  },
                  {
                    key: 'bloodGroup',
                    label: 'Blood Group',
                    render: (d) => <span className="font-bold text-[#C62828]">{d.bloodGroup}</span>,
                  },
                  { key: 'unitsDonated', label: 'Units' },
                  {
                    key: 'donationDate',
                    label: 'Date',
                    render: (d) => formatDate(d.donationDate),
                  },
                  {
                    key: 'download',
                    label: 'Certificate',
                    render: (d) => (
                      <button
                        type="button"
                        onClick={() => handleDownloadCertificate(d._id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#C62828] hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </button>
                    ),
                  },
                ]}
              />
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {profileForm && (
                <div className="card-surface p-6 lg:col-span-6">
                  <h2 className="text-base font-semibold text-[#1F2937]">Update Donor Profile</h2>
                  <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="mb-1 block text-xs font-medium">Name</label>
                        <input
                          required
                          value={profileForm.name}
                          onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                          className="input-field"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">Phone</label>
                        <input
                          required
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                          className="input-field"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="mb-1 block text-xs font-medium">Blood Group</label>
                        <select
                          value={profileForm.bloodGroup}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, bloodGroup: e.target.value })
                          }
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
                        <label className="mb-1 block text-xs font-medium">Weight (kg)</label>
                        <input
                          type="number"
                          value={profileForm.weightKg}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, weightKg: Number(e.target.value) })
                          }
                          className="input-field"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">Hemoglobin</label>
                        <input
                          type="number"
                          step="0.1"
                          value={profileForm.hemoglobinLevel}
                          onChange={(e) =>
                            setProfileForm({
                              ...profileForm,
                              hemoglobinLevel: Number(e.target.value),
                            })
                          }
                          className="input-field"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="mb-1 block text-xs font-medium">City</label>
                        <input
                          value={profileForm.city}
                          onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                          className="input-field"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">State</label>
                        <input
                          value={profileForm.state}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, state: e.target.value })
                          }
                          className="input-field"
                        />
                      </div>
                    </div>
                    <button type="submit" disabled={submitting} className="btn-primary">
                      Save Profile Changes
                    </button>
                  </form>
                </div>
              )}

              <div className="card-surface p-6 lg:col-span-6">
                <h2 className="text-base font-semibold text-[#1F2937]">Upcoming Blood Donation Camps</h2>
                <div className="mt-4 space-y-3">
                  {camps.length === 0 ? (
                    <p className="text-sm text-slate-500">No upcoming donation camps scheduled.</p>
                  ) : (
                    camps.map((camp) => (
                      <div key={camp._id} className="rounded-lg border border-[#E5E7EB] p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-[#1F2937]">{camp.title}</h3>
                            <p className="text-xs text-[#64748B]">
                              {formatDate(camp.campDate)} &bull; {camp.startTime} - {camp.endTime}
                            </p>
                            <p className="mt-1 text-xs text-[#64748B]">
                              {camp.venue}, {camp.city}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRegisterCamp(camp._id)}
                            className="btn-secondary px-3 py-1.5 text-xs"
                          >
                            Register
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* QR Pass Modal */}
      <Modal
        open={Boolean(qrModal)}
        onClose={() => setQrModal(null)}
        title={`Appointment QR Pass: ${qrModal?.appointmentCode || ''}`}
      >
        {qrModal && (
          <div className="flex flex-col items-center text-center">
            <img
              src={qrModal.qrCodeDataUrl}
              alt="Donation Appointment QR"
              className="h-52 w-52 rounded-lg border border-[#E5E7EB] p-2"
            />
            <p className="mt-3 text-sm font-semibold text-[#1F2937]">
              Code: {qrModal.appointmentCode}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Present this QR pass at the hospital blood bank counter. It can only be verified once.
            </p>
            {qrModal.qrVerificationPayload && (
              <div className="mt-4 w-full rounded-lg border border-[#E5E7EB] bg-slate-50 p-3 text-left">
                <p className="text-[11px] font-semibold text-[#64748B]">
                  QR Payload (for scanner / hospital verification testing):
                </p>
                <code className="mt-1 block break-all text-[11px] text-[#1F2937]">
                  {qrModal.qrVerificationPayload}
                </code>
              </div>
            )}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
