import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { MapPin, Shield, Users } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { SearchFilterBar } from '../../components/common/SearchFilterBar';
import { AlertBanner } from '../../components/common/AlertBanner';
import { EmptyState, LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';

export function SearchBloodPage() {
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const [bloodGroup, setBloodGroup] = useState(searchParams.get('bloodGroup') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [compatible, setCompatible] = useState('true');
  const [donors, setDonors] = useState([]);
  const [cacheInfo, setCacheInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchDonors = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/donors', {
        params: {
          bloodGroup: bloodGroup || undefined,
          city: city || undefined,
          compatible,
          availableOnly: 'true',
        },
      });
      setDonors(res.data.data || []);
      setCacheInfo(res.data.meta?.cache || '');
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to search donors.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonors();
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2937]">Search Available Blood Donors</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Find eligible donors by blood group compatibility and city. Contact details remain protected until a request is accepted.
          </p>
        </div>
        {!isAuthenticated && (
          <Link to="/register?role=patient" className="btn-primary">
            Create Blood Request
          </Link>
        )}
      </div>

      <SearchFilterBar
        bloodGroup={bloodGroup}
        onBloodGroupChange={setBloodGroup}
        city={city}
        onCityChange={setCity}
        onSearch={fetchDonors}
        extraControls={
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Match Mode</label>
            <select
              value={compatible}
              onChange={(e) => setCompatible(e.target.value)}
              className="input-field"
            >
              <option value="true">Include Compatible Groups</option>
              <option value="false">Exact Blood Group Only</option>
            </select>
          </div>
        }
      />

      <div className="mt-4 flex items-center justify-between text-xs text-[#64748B]">
        <span className="flex items-center gap-1.5">
          <Shield className="h-3.5 w-3.5 text-[#C62828]" />
          Donor phone numbers are masked publicly for privacy. Raise a blood request to connect.
        </span>
        {cacheInfo && <span>Response source: Redis Cache {cacheInfo}</span>}
      </div>

      <div className="mt-6">
        {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
        {loading ? (
          <LoadingState rows={4} message="Searching eligible blood donors..." />
        ) : donors.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No matching donors found"
            description="Try clearing the city filter or including compatible blood groups."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {donors.map((donor) => (
              <div key={donor.id} className="card-surface p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1F2937]">{donor.name}</h3>
                    <p className="mt-1 flex items-center gap-1 text-xs text-[#64748B]">
                      <MapPin className="h-3.5 w-3.5" />
                      {donor.city}
                      {donor.state ? `, ${donor.state}` : ''}
                    </p>
                  </div>
                  <span className="rounded-lg bg-[#FEF2F2] px-2.5 py-1 text-sm font-bold text-[#C62828]">
                    {donor.bloodGroup}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E5E7EB] pt-3 text-xs">
                  <StatusBadge label={donor.isAvailable ? 'Available' : 'Unavailable'} />
                  <span className="text-[#64748B]">
                    Donations: <strong className="text-[#1F2937]">{donor.totalDonations}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
