export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const URGENCY_LEVELS = ['Critical', 'High', 'Normal'];

export const TIME_SLOTS = [
  '09:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:00 AM - 12:00 PM',
  '02:00 PM - 03:00 PM',
  '03:00 PM - 04:00 PM',
  '04:00 PM - 05:00 PM',
];

export const COMPATIBILITY_TABLE = {
  'A+': { receiveFrom: ['A+', 'A-', 'O+', 'O-'], donateTo: ['A+', 'AB+'] },
  'A-': { receiveFrom: ['A-', 'O-'], donateTo: ['A+', 'A-', 'AB+', 'AB-'] },
  'B+': { receiveFrom: ['B+', 'B-', 'O+', 'O-'], donateTo: ['B+', 'AB+'] },
  'B-': { receiveFrom: ['B-', 'O-'], donateTo: ['B+', 'B-', 'AB+', 'AB-'] },
  'AB+': { receiveFrom: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], donateTo: ['AB+'] },
  'AB-': { receiveFrom: ['A-', 'B-', 'AB-', 'O-'], donateTo: ['AB+', 'AB-'] },
  'O+': { receiveFrom: ['O+', 'O-'], donateTo: ['O+', 'A+', 'B+', 'AB+'] },
  'O-': { receiveFrom: ['O-'], donateTo: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
};

export const formatDate = (value) => {
  if (!value) return 'N/A';
  return new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (value) => {
  if (!value) return 'N/A';
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getStatusBadgeClass = (status) => {
  const map = {
    Critical: 'bg-red-50 text-red-700 border-red-200',
    High: 'bg-amber-50 text-amber-700 border-amber-200',
    Normal: 'bg-slate-100 text-slate-700 border-slate-200',
    Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Low: 'bg-amber-50 text-amber-700 border-amber-200',
    Expired: 'bg-red-50 text-red-700 border-red-200',
    Depleted: 'bg-slate-100 text-slate-600 border-slate-200',
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    Matched: 'bg-blue-50 text-blue-700 border-blue-200',
    Accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Rejected: 'bg-red-50 text-red-700 border-red-200',
    Partially_Fulfilled: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Fulfilled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
    Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
    approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    rejected: 'bg-red-50 text-red-700 border-red-200',
  };
  return map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
};

export const downloadCertificateHtml = (cert) => {
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Blood Donation Certificate - ${cert.certificateNumber}</title>
  <style>
    body { font-family: Inter, Arial, sans-serif; background: #f8fafc; margin: 0; padding: 32px; color: #1f2937; }
    .cert { max-width: 760px; margin: 0 auto; background: #fff; border: 2px solid #c62828; border-radius: 12px; padding: 40px; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e5e7eb; padding-bottom: 18px; }
    .brand { color: #c62828; font-size: 22px; font-weight: 700; }
    .cert-id { font-size: 13px; color: #64748b; }
    h1 { font-size: 28px; margin: 28px 0 8px; color: #111827; }
    .subtitle { color: #64748b; font-size: 14px; margin-bottom: 24px; }
    .donor-name { font-size: 26px; font-weight: 700; color: #c62828; margin: 16px 0; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-top: 24px; background: #f8fafc; padding: 20px; border-radius: 8px; border: 1px solid #e5e7eb; }
    .label { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; }
    .val { font-size: 15px; font-weight: 600; margin-top: 4px; }
    .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e5e7eb; display: flex; justify-content: space-between; font-size: 13px; color: #64748b; }
  </style>
</head>
<body>
  <div class="cert">
    <div class="header">
      <div class="brand">VitalLink Blood Donation Network</div>
      <div class="cert-id">Certificate #: <strong>${cert.certificateNumber}</strong></div>
    </div>
    <h1>Certificate of Voluntary Blood Donation</h1>
    <p class="subtitle">Awarded in grateful recognition of a life-saving contribution to clinical care.</p>
    <p>This certifies that</p>
    <div class="donor-name">${cert.donorName || 'Voluntary Donor'}</div>
    <p>voluntarily donated <strong>${cert.unitsDonated} unit(s)</strong> of <strong>${cert.bloodGroup}</strong> blood at <strong>${cert.hospitalName}</strong>.</p>
    <div class="grid">
      <div><div class="label">Donation Date</div><div class="val">${formatDate(cert.donationDate)}</div></div>
      <div><div class="label">Blood Group</div><div class="val">${cert.bloodGroup}</div></div>
      <div><div class="label">Blood Bank / Hospital</div><div class="val">${cert.hospitalName} (${cert.hospitalCity || ''})</div></div>
      <div><div class="label">License Number</div><div class="val">${cert.hospitalLicense || 'Verified Facility'}</div></div>
    </div>
    <div class="footer">
      <div>Verified By: ${cert.verifiedByStaffName || 'Authorized Medical Staff'}</div>
      <div>Issued: ${formatDate(cert.issuedAt || cert.donationDate)}</div>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${cert.certificateNumber}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
