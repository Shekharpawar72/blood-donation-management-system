import { Link } from 'react-router-dom';
import { BellRing, QrCode, SearchCheck, UserPlus, Warehouse } from 'lucide-react';

export function HowItWorksPage() {
  const steps = [
    {
      icon: UserPlus,
      title: '1. Role-Based Registration',
      desc: 'Donors provide blood group, age, weight, hemoglobin, and city. Patients register to raise blood requests. Hospitals submit license details for admin verification.',
    },
    {
      icon: SearchCheck,
      title: '2. Smart Matching & Radius Expansion',
      desc: 'When a blood request is created, the matching service identifies compatible RBC donor groups, checks 90-day cooldown eligibility, and sorts nearby donors using the Haversine formula.',
    },
    {
      icon: BellRing,
      title: '3. Real-Time Socket.IO Alerts',
      desc: 'Matched donors receive immediate alerts inside their dashboard and notification tray, allowing one-click acceptance or rejection.',
    },
    {
      icon: QrCode,
      title: '4. Appointment & Single-Use QR Verification',
      desc: 'Donors book an appointment slot and receive a unique QR pass. Hospital staff scan/verify the QR code once to complete the donation and prevent duplicate records.',
    },
    {
      icon: Warehouse,
      title: '5. Inventory Update & Certificate',
      desc: 'Confirmed donations automatically increment hospital stock with expiry tracking, compute the donor’s next eligible date, and generate a downloadable certificate.',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#C62828]">Workflow</span>
        <h1 className="mt-1 text-2xl font-bold text-[#1F2937] sm:text-3xl">How VitalLink Works</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          End-to-end lifecycle of blood requests, donor matching, and hospital inventory management.
        </p>
      </div>

      <div className="space-y-4">
        {steps.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.title} className="card-surface flex flex-col gap-4 p-6 sm:flex-row sm:items-start">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#C62828]">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#1F2937]">{s.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">{s.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/register" className="btn-primary">
          Get Started
        </Link>
        <Link to="/search-blood" className="btn-secondary">
          Search Blood Availability
        </Link>
      </div>
    </div>
  );
}
