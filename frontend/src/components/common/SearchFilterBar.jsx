import { Search } from 'lucide-react';
import { BLOOD_GROUPS } from '../../utils/constants';

export function SearchFilterBar({
  bloodGroup,
  onBloodGroupChange,
  city,
  onCityChange,
  onSearch,
  extraControls = null,
  buttonLabel = 'Search',
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
      className="card-surface grid grid-cols-1 gap-3 p-4 sm:grid-cols-12 sm:items-end"
    >
      <div className="sm:col-span-3">
        <label className="mb-1 block text-xs font-medium text-[#64748B]">Blood Group</label>
        <select
          value={bloodGroup}
          onChange={(e) => onBloodGroupChange(e.target.value)}
          className="input-field"
        >
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map((bg) => (
            <option key={bg} value={bg}>
              {bg}
            </option>
          ))}
        </select>
      </div>

      <div className="sm:col-span-4">
        <label className="mb-1 block text-xs font-medium text-[#64748B]">City / Location</label>
        <input
          type="text"
          value={city}
          onChange={(e) => onCityChange(e.target.value)}
          placeholder="e.g. New Delhi, Mumbai"
          className="input-field"
        />
      </div>

      {extraControls && <div className="sm:col-span-3">{extraControls}</div>}

      <div className={extraControls ? 'sm:col-span-2' : 'sm:col-span-5 sm:flex sm:justify-end'}>
        <button type="submit" className="btn-primary w-full sm:w-auto">
          <Search className="h-4 w-4" />
          {buttonLabel}
        </button>
      </div>
    </form>
  );
}
