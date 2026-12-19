import { getStatusBadgeClass } from '../../utils/constants';

export function StatusBadge({ label, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClass(
        label
      )} ${className}`}
    >
      {String(label).replace(/_/g, ' ')}
    </span>
  );
}
