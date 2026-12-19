import { useEffect, useState } from 'react';
import { Building2, Clock, MapPin, Phone } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { SearchFilterBar } from '../../components/common/SearchFilterBar';
import { AlertBanner } from '../../components/common/AlertBanner';
import { EmptyState, LoadingState } from '../../components/common/LoadingState';
import { BLOOD_GROUPS } from '../../utils/constants';

export function BloodBanksPage() {
  const [bloodGroup, setBloodGroup] = useState('');
  const [city, setCity] = useState('');
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHospitals = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/hospitals', {
        params: {
          bloodGroup: bloodGroup || undefined,
          city: city || undefined,
        },
      });
      setHospitals(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load verified blood banks.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHospitals();
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#1F2937]">Available Blood Banks & Hospitals</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Admin-verified hospitals and licensed blood banks with live unit counts.
        </p>
      </div>

      <SearchFilterBar
        bloodGroup={bloodGroup}
        onBloodGroupChange={setBloodGroup}
        city={city}
        onCityChange={setCity}
        onSearch={fetchHospitals}
        buttonLabel="Filter Blood Banks"
      />

      <div className="mt-6">
        {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
        {loading ? (
          <LoadingState rows={4} message="Loading verified blood banks..." />
        ) : hospitals.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No verified blood banks matched"
            description="Adjust your blood group or city filter to see all verified facilities."
          />
        ) : (
          <div className="space-y-4">
            {hospitals.map((h) => (
              <div key={h._id} className="card-surface p-6">
                <div className="flex flex-col justify-between gap-4 border-b border-[#E5E7EB] pb-4 md:flex-row md:items-center">
                  <div>
                    <h2 className="text-lg font-semibold text-[#1F2937]">{h.name}</h2>
                    <div className="mt-1 flex flex-wrap gap-4 text-xs text-[#64748B]">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {h.address}, {h.city}, {h.state}
                      </span>
                      <span className="flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" />
                        {h.phone}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {h.operatingHours}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#FEF2F2] px-4 py-2 text-right">
                    <div className="text-[11px] font-medium text-[#64748B]">Total Stock</div>
                    <div className="text-lg font-bold tabular-nums text-[#C62828]">
                      {h.totalUnits || 0} Units
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {BLOOD_GROUPS.map((bg) => {
                    const qty = h.stockSummary?.[bg] || 0;
                    return (
                      <div
                        key={bg}
                        className={`rounded-lg border p-2.5 text-center ${
                          qty > 0
                            ? 'border-emerald-200 bg-emerald-50/50'
                            : 'border-[#E5E7EB] bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#1F2937]">{bg}</div>
                        <div className="mt-0.5 text-xs tabular-nums text-[#64748B]">{qty} u</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
