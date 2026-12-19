const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

/**
 * Red Blood Cell (RBC) compatibility rules:
 * Key = Recipient blood group
 * Value = Array of compatible Donor blood groups
 */
const RECIPIENT_COMPATIBILITY_MAP = {
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'A-': ['A-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  'AB-': ['A-', 'B-', 'AB-', 'O-'],
  'O+': ['O+', 'O-'],
  'O-': ['O-'],
};

const getCompatibleDonorGroups = (recipientBloodGroup) => {
  return RECIPIENT_COMPATIBILITY_MAP[recipientBloodGroup] || [];
};

const isBloodCompatible = (donorBloodGroup, recipientBloodGroup) => {
  const compatible = getCompatibleDonorGroups(recipientBloodGroup);
  return compatible.includes(donorBloodGroup);
};

const toRadians = (deg) => (deg * Math.PI) / 180;

/**
 * Calculate great-circle distance in kilometers between two coordinates using Haversine formula.
 */
const calculateHaversineDistanceKm = (lat1, lon1, lat2, lon2) => {
  if (
    typeof lat1 !== 'number' ||
    typeof lon1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lon2 !== 'number' ||
    Number.isNaN(lat1) ||
    Number.isNaN(lon1) ||
    Number.isNaN(lat2) ||
    Number.isNaN(lon2)
  ) {
    return null;
  }

  const EARTH_RADIUS_KM = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
};

module.exports = {
  BLOOD_GROUPS,
  RECIPIENT_COMPATIBILITY_MAP,
  getCompatibleDonorGroups,
  isBloodCompatible,
  calculateHaversineDistanceKm,
};
