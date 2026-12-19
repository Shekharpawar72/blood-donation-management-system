import { ShieldCheck, Activity, Lock, HeartPulse } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card-surface p-8">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#C62828]">About VitalLink</span>
        <h1 className="mt-2 text-2xl font-bold text-[#1F2937] sm:text-3xl">
          Reliable Digital Infrastructure for Blood Availability
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#64748B]">
          VitalLink is a centralized Blood Donation Management System built to bridge the gap
          between voluntary blood donors, patients in urgent need, and licensed hospital blood banks.
          Instead of fragmented spreadsheets and unverified social media posts, VitalLink brings
          compatibility-aware matching, verified inventory tracking, and appointment accountability
          into one secure clinical platform.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {[
            {
              icon: Activity,
              title: 'Smart Compatibility Matching',
              desc: 'Evaluates all 8 ABO/Rh blood groups, medical eligibility thresholds, and Haversine distance with automatic radius expansion.',
            },
            {
              icon: Lock,
              title: 'Donor Privacy by Design',
              desc: 'Donor phone numbers and emails are never exposed publicly and are shared only after explicit request acceptance.',
            },
            {
              icon: ShieldCheck,
              title: 'Verified Facilities Only',
              desc: 'Every hospital and blood bank undergoes administrator license verification before managing inventory or confirming donations.',
            },
            {
              icon: HeartPulse,
              title: 'Clinical Safety Disclaimer',
              desc: 'Digital matching identifies potential donors only. Qualified medical personnel always confirm final screening and cross-matching.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-xl border border-[#E5E7EB] bg-slate-50 p-5">
                <Icon className="h-5 w-5 text-[#C62828]" />
                <h2 className="mt-3 text-sm font-semibold text-[#1F2937]">{item.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
