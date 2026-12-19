import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  ClipboardList,
  PlusCircle,
  Radio,
  Search,
  Users,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { StatCard } from '../../components/dashboard/StatCard';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState, EmptyState } from '../../components/common/LoadingState';
import { Modal } from '../../components/common/Modal';
import { SearchFilterBar } from '../../components/common/SearchFilterBar';
import { useSocket } from '../../hooks/useSocket';
import { BLOOD_GROUPS, URGENCY_LEVELS, formatDate } from '../../utils/constants';

export function PatientDashboard() {
  const { socket } = useSocket();
  const [activeTab, setActiveTab] = useState('requests');
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [donors, setDonors] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [searchGroup, setSearchGroup] = useState('');
  const [searchCity, setSearchCity] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [form, setForm] = useState({
    patientName: '',
    patientAge: '',
    bloodGroup: 'A+',
    unitsRequired: '1',
    urgency: 'High',
    hospitalName: '',
    contactPhone: '',
    city: 'New Delhi',
    address: '',
    reason: '',
    lat: '28.6139',
    lng: '77.2090',
  });

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, hospRes] = await Promise.all([api.get('/requests'), api.get('/hospitals')]);
      setRequests(reqRes.data.data || []);
      setHospitals(hospRes.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const searchAvailableDonors = useCallback(async () => {
    try {
      const res = await api.get('/donors', {
        params: {
          bloodGroup: searchGroup || undefined,
          city: searchCity || undefined,
          compatible: 'true',
        },
      });
      setDonors(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }, [searchGroup, searchCity]);

  useEffect(() => {
    loadRequests();
    searchAvailableDonors();
  }, [loadRequests]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadRequests();
    socket.on('request:updated', refresh);
    socket.on('notification:new', refresh);
    return () => {
      socket.off('request:updated', refresh);
      socket.off('notification:new', refresh);
    };
  }, [socket, loadRequests]);

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      const res = await api.post('/requests', {
        ...form,
        patientAge: form.patientAge ? Number(form.patientAge) : undefined,
        unitsRequired: Number(form.unitsRequired),
        lat: Number(form.lat),
        lng: Number(form.lng),
      });
      setFeedback(res.data.message);
      setForm({
        ...form,
        patientName: '',
        patientAge: '',
        reason: '',
      });
      setActiveTab('requests');
      loadRequests();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleInspectRequest = async (id) => {
    try {
      const res = await api.get(`/requests/${id}`);
      setSelectedRequest(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleExpandRadius = async (id) => {
    try {
      const res = await api.post(`/requests/${id}/expand`);
      setFeedback(res.data.message);
      loadRequests();
      if (selectedRequest?._id === id) handleInspectRequest(id);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await api.put(`/requests/${id}/status`, { status });
      setFeedback(`Request marked as ${status}.`);
      loadRequests();
      setSelectedRequest(null);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const activeRequests = requests.filter(
    (r) => !['Fulfilled', 'Cancelled', 'Expired'].includes(r.status)
  );
  const historyRequests = requests.filter((r) =>
    ['Fulfilled', 'Cancelled', 'Expired'].includes(r.status)
  );

  const navItems = [
    { key: 'requests', label: 'Active Requests', icon: ClipboardList, badge: activeRequests.length },
    { key: 'create', label: 'Create Blood Request', icon: PlusCircle },
    { key: 'search', label: 'Search Donors & Banks', icon: Search },
    { key: 'history', label: 'Request History', icon: Activity },
  ];

  return (
    <DashboardLayout
      title="Patient / Blood Seeker Portal"
      subtitle="Create emergency blood requests, track donor acceptance, and browse blood banks"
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

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Active Requests"
          value={activeRequests.length}
          subtitle="Awaiting or coordinating donors"
          icon={Radio}
          accent="red"
        />
        <StatCard
          title="Fulfilled / Past"
          value={historyRequests.length}
          subtitle="Completed or closed requests"
          icon={ClipboardList}
          accent="green"
        />
        <StatCard
          title="Verified Blood Banks"
          value={hospitals.length}
          subtitle="Available in network"
          icon={Building2}
        />
      </div>

      {activeTab === 'requests' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#1F2937]">Active Blood Requests</h2>
            <button type="button" onClick={() => setActiveTab('create')} className="btn-primary text-xs">
              <PlusCircle className="h-4 w-4" />
              New Request
            </button>
          </div>

          {loading ? (
            <LoadingState rows={3} />
          ) : activeRequests.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No active blood requests"
              description="Create a blood request to automatically match and alert nearby eligible donors."
              action={
                <button type="button" onClick={() => setActiveTab('create')} className="btn-primary">
                  Create Blood Request
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {activeRequests.map((req) => (
                <div key={req._id} className="card-surface p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#FEF2F2] px-2.5 py-0.5 text-sm font-bold text-[#C62828]">
                          {req.bloodGroup}
                        </span>
                        <StatusBadge label={req.urgency} />
                        <StatusBadge label={req.status} />
                      </div>
                      <h3 className="mt-2 text-sm font-semibold text-[#1F2937]">
                        Patient: {req.patientName} ({req.unitsFulfilled}/{req.unitsRequired} units)
                      </h3>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {req.hospitalName}, {req.city} &bull; Radius: {req.searchRadiusKm} km
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-3">
                    <button
                      type="button"
                      onClick={() => handleInspectRequest(req._id)}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      Track Matches ({req.matchedDonors?.length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExpandRadius(req._id)}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      Expand Radius
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(req._id, 'Fulfilled')}
                      className="btn-primary px-3 py-1.5 text-xs"
                    >
                      Mark Fulfilled
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'create' && (
        <div className="card-surface max-w-2xl p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-[#1F2937]">Create Emergency Blood Request</h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Our smart matching algorithm immediately alerts compatible donors near your hospital location.
          </p>

          <form onSubmit={handleCreateRequest} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Patient Full Name</label>
                <input
                  required
                  value={form.patientName}
                  onChange={(e) => setForm({ ...form, patientName: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Patient Age</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={form.patientAge}
                  onChange={(e) => setForm({ ...form, patientAge: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Required Blood Group</label>
                <select
                  value={form.bloodGroup}
                  onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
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
                <label className="mb-1 block text-xs font-medium">Units Required</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={20}
                  value={form.unitsRequired}
                  onChange={(e) => setForm({ ...form, unitsRequired: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Urgency Level</label>
                <select
                  value={form.urgency}
                  onChange={(e) => setForm({ ...form, urgency: e.target.value })}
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Hospital Name</label>
                <input
                  required
                  value={form.hospitalName}
                  onChange={(e) => setForm({ ...form, hospitalName: e.target.value })}
                  placeholder="Hospital where patient is admitted"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Attendant Contact Phone</label>
                <input
                  required
                  value={form.contactPhone}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium">City</label>
                <input
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={form.lat}
                  onChange={(e) => setForm({ ...form, lat: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={form.lng}
                  onChange={(e) => setForm({ ...form, lng: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Clinical Reason / Notes</label>
              <textarea
                rows={2}
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                className="input-field"
                placeholder="Surgery, trauma, thalassemia support..."
              />
            </div>

            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Medical Notice: Automated donor matching identifies potential candidates only. Final
              compatibility cross-matching must be performed by qualified hospital laboratory staff.
            </p>

            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Matching & Alerting Donors...' : 'Submit Blood Request'}
            </button>
          </form>
        </div>
      )}

      {activeTab === 'search' && (
        <div className="space-y-6">
          <SearchFilterBar
            bloodGroup={searchGroup}
            onBloodGroupChange={setSearchGroup}
            city={searchCity}
            onCityChange={setSearchCity}
            onSearch={searchAvailableDonors}
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {donors.map((d) => (
              <div key={d.id} className="card-surface p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#1F2937]">{d.name}</span>
                  <span className="rounded bg-[#FEF2F2] px-2 py-0.5 text-xs font-bold text-[#C62828]">
                    {d.bloodGroup}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">
                  {d.city} &bull; {d.totalDonations} donations
                </p>
              </div>
            ))}
          </div>

          <div className="card-surface p-6">
            <h3 className="mb-3 text-base font-semibold text-[#1F2937]">Available Blood Banks</h3>
            <div className="space-y-3">
              {hospitals.map((h) => (
                <div
                  key={h._id}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-[#E5E7EB] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1F2937]">{h.name}</p>
                    <p className="text-xs text-[#64748B]">
                      {h.address}, {h.city} &bull; {h.phone}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#C62828]">
                    {h.totalUnits || 0} units in stock
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-[#1F2937]">Request History</h2>
          {historyRequests.length === 0 ? (
            <EmptyState icon={Users} title="No past requests" description="Closed requests appear here." />
          ) : (
            historyRequests.map((req) => (
              <div key={req._id} className="card-surface flex items-center justify-between p-4">
                <div>
                  <p className="text-sm font-semibold text-[#1F2937]">
                    {req.patientName} &mdash; {req.bloodGroup} ({req.unitsRequired} u)
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {req.hospitalName} &bull; {formatDate(req.createdAt)}
                  </p>
                </div>
                <StatusBadge label={req.status} />
              </div>
            ))
          )}
        </div>
      )}

      {/* Request Match Tracking Modal */}
      <Modal
        open={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        title={`Matched Donors: ${selectedRequest?.patientName || ''}`}
        maxWidth="max-w-2xl"
      >
        {selectedRequest && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3 text-xs">
              <span>
                Required: <strong>{selectedRequest.bloodGroup}</strong> ({selectedRequest.unitsRequired} u)
              </span>
              <span>Search Radius: {selectedRequest.searchRadiusKm} km</span>
              <StatusBadge label={selectedRequest.status} />
            </div>

            {selectedRequest.matchedDonors?.length === 0 ? (
              <p className="text-sm text-slate-500">
                No donors matched yet. Try expanding the search radius.
              </p>
            ) : (
              <div className="divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB]">
                {selectedRequest.matchedDonors.map((m, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 text-sm">
                    <div>
                      <p className="font-medium text-[#1F2937]">
                        {m.donorName} ({m.bloodGroup})
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {m.city} &bull; {m.distanceKm} km away
                      </p>
                      {m.phone && (
                        <p className="mt-1 text-xs font-semibold text-emerald-700">
                          Accepted Contact: {m.phone} ({m.email})
                        </p>
                      )}
                    </div>
                    <StatusBadge label={m.responseStatus} />
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => handleUpdateStatus(selectedRequest._id, 'Cancelled')}
                className="btn-secondary text-xs"
              >
                Cancel Request
              </button>
              <button
                type="button"
                onClick={() => handleExpandRadius(selectedRequest._id)}
                className="btn-primary text-xs"
              >
                Expand Search Radius
              </button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
