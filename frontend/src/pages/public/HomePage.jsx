import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Droplets,
  HeartHandshake,
  Quote,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import api from "../../services/api";
import { BLOOD_GROUPS, COMPATIBILITY_TABLE } from "../../utils/constants";

const TESTIMONIALS = [
  {
    quote:
      "Having real-time expiry alerts and QR-verified appointment check-ins cut our donor processing errors and kept O-negative stock visible across wards.",
    author: "Dr. Meera Kulkarni",
    role: "Blood Bank Director, Metro Central",
    badge: "Verified Hospital",
    image: "/images/testimonial-doctor.jpg",
  },
  {
    quote:
      "When my father needed A-positive units before surgery, we tracked nearby compatible matches without making dozens of unverified phone calls.",
    author: "Suresh Iyer",
    role: "Patient Family Member",
    badge: "Patient Care",
    image: "/images/testimonial-patient.jpg",
  },
  {
    quote:
      "My contact number stays private until I accept a request, and the portal automatically tracks my 90-day recovery eligibility date.",
    author: "Arjun Mehta",
    role: "Regular O-Negative Donor",
    badge: "O- Voluntary Donor",
    image: "/images/testimonial-donor.jpg",
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const [searchGroup, setSearchGroup] = useState("O+");
  const [searchCity, setSearchCity] = useState("");
  const [selectedCompatGroup, setSelectedCompatGroup] = useState("A+");
  const [stats, setStats] = useState({
    totalDonors: 0,
    verifiedHospitals: 0,
    completedDonations: 0,
    activeRequests: 0,
    availableBloodGroups: {},
  });

  useEffect(() => {
    api
      .get("/admin/public-stats")
      .then((res) => {
        if (res.data?.data) setStats(res.data.data);
      })
      .catch(() => {
        // Keep zero-state if backend is offline
      });
  }, []);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchGroup) params.set("bloodGroup", searchGroup);
    if (searchCity.trim()) params.set("city", searchCity.trim());
    navigate(`/search-blood?${params.toString()}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-20">
          <div className="animate-fade-up lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C62828]/20 bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#C62828]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C62828] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#C62828]" />
              </span>
              <Activity className="h-3.5 w-3.5" />
              Real-Time Clinical Blood Coordination Network
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1F2937] sm:text-4xl lg:text-5xl">
              Connecting Blood Donors, Patients, and Hospitals When Every Minute
              Matters
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#64748B]">
              VitalLink streamlines emergency blood requests with smart ABO/Rh
              compatibility matching, verified blood bank inventory tracking,
              and QR-authenticated donation appointments.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/search-blood" className="btn-primary px-5 py-3">
                <Search className="h-4 w-4" />
                Search Available Blood
              </Link>
              <Link
                to="/register?role=donor"
                className="btn-secondary group px-5 py-3"
              >
                Become a Voluntary Donor
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-6 text-xs text-[#64748B]">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#C62828]" />
                Donor contact privacy protected
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Admin-verified blood banks
              </span>
            </div>
          </div>

          {/* Search Blood Card */}
          <div className="animate-fade-up animate-delay-100 lg:col-span-5">
            <div className="card-surface p-6 shadow-md">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
                <div>
                  <h2 className="text-base font-semibold text-[#1F2937]">
                    Find Compatible Donors
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Search registered, medically eligible donors by blood group
                    and city.
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#C62828]">
                  <Droplets className="h-5 w-5" />
                </div>
              </div>
              <form onSubmit={handleQuickSearch} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#1F2937]">
                    Required Blood Group
                  </label>
                  <select
                    value={searchGroup}
                    onChange={(e) => setSearchGroup(e.target.value)}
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
                  <label className="mb-1.5 block text-xs font-medium text-[#1F2937]">
                    City or District
                  </label>
                  <input
                    type="text"
                    value={searchCity}
                    onChange={(e) => setSearchCity(e.target.value)}
                    placeholder="e.g. New Delhi"
                    className="input-field"
                  />
                </div>
                <button type="submit" className="btn-primary w-full py-2.5">
                  <Search className="h-4 w-4" />
                  Search Compatible Donors
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Live Statistics Section */}

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-7 text-center">
          <h2 className="text-3xl font-extrabold text-[#1a355b] sm:text-3xl">
            VitalLink{" "}
            <span className="bg-gradient-to-r from-[#E45B64] to-[#A52A3A] bg-clip-text text-transparent">
              at a Glance
            </span>
          </h2>
          <p className="mt-2 text-sm text-[#64748B]">
            Making a difference through every donation and connection.
          </p>
        </div>

        {/* <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: "Registered Donors",
              value: stats.totalDonors,
              icon: Users,
            },
            {
              label: "Verified Blood Banks",
              value: stats.verifiedHospitals,
              icon: Building2,
            },
            {
              label: "Completed Donations",
              value: stats.completedDonations,
              icon: Droplets,
            },
            {
              label: "Active Blood Requests",
              value: stats.activeRequests,
              icon: Clock,
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                style={{ animationDelay: `${idx * 80}ms` }}
                className="card-interactive animate-fade-up p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#64748B]">
                    {item.label}
                  </span>
                  <div className="rounded-lg bg-[#FEF2F2] p-2 text-[#C62828]">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums text-[#1F2937]">
                  {item.value}
                </p>
              </div>
            );
          })}
        </div> */}

<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
  {[
    {
      label: "Registered Donors",
      value: stats.totalDonors,
      icon: Users,
    },
    {
      label: "Verified Blood Banks",
      value: stats.verifiedHospitals,
      icon: Building2,
    },
    {
      label: "Completed Donations",
      value: stats.completedDonations,
      icon: Droplets,
    },
    {
      label: "Active Blood Requests",
      value: stats.activeRequests,
      icon: Clock,
    },
  ].map((item, idx) => {
    const Icon = item.icon;
    return (
      <div
        key={item.label}
        style={{ animationDelay: `${idx * 80}ms` }}
        className="card-interactive animate-fade-up p-5 transition-all duration-300 ease-out hover:-translate-y-2 hover:border-[#E45B64] hover:shadow-xl hover:shadow-[#A52A3A]/15"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#64748B]">
            {item.label}
          </span>

          <div className="rounded-lg bg-[#FEF2F2] p-2 text-[#C62828] transition-all duration-300 group-hover:bg-gradient-to-br group-hover:from-[#E45B64] group-hover:to-[#A52A3A] group-hover:text-white">
            <Icon className="h-4 w-4" />
          </div>
        </div>

        <p className="mt-2 text-2xl font-bold tabular-nums text-[#1F2937]">
          {item.value}
        </p>
      </div>
    );
  })}
</div>




      </section>

      {/* Available Blood Groups & Compatibility */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="card-surface animate-fade-up p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E5E7EB] pb-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-[#1F2937]">
                Live Blood Bank Stock by Group
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Select any blood group to inspect aggregated units and RBC
                compatibility rules.
              </p>
            </div>
            <Link
              to="/blood-banks"
              className="text-sm font-semibold text-[#C62828] hover:underline"
            >
              View All Blood Banks &rarr;
            </Link>
          </div>

          <div className=" mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8 ">
            {BLOOD_GROUPS.map((bg) => {
              const units = stats.availableBloodGroups?.[bg] || 0;
              const selected = selectedCompatGroup === bg;
              return (
                <button
                  key={bg}
                  type="button"
                  onClick={() => setSelectedCompatGroup(bg)}
                  className={`card-interactive animate-fade-up p-5 transition-all duration-300 ease-out hover:-translate-y-2 hover:border-[#E45B64] hover:shadow-xl hover:shadow-[#A52A3A]/15 rounded-xl border  text-left   ${
                    selected
                      ? "-translate-y-0.5 border-[#C62828] bg-[#FEF2F2] shadow-sm ring-1 ring-[#C62828]/20"
                      : "border-[#E5E7EB] bg-white hover:-translate-y-0.5 hover:bg-slate-50"
                  }`}
                >
                  <div className="text-base font-bold text-[#C62828]">{bg}</div>
                  <div className="mt-1 text-xs font-medium tabular-nums text-[#1F2937]">
                    {units} unit{units === 1 ? "" : "s"}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            key={selectedCompatGroup}
            className="animate-fade-up mt-5 rounded-lg border border-[#E5E7EB] bg-slate-50 p-4 text-sm"
          >
            <span className="font-semibold text-[#1F2937]">
              {selectedCompatGroup} Compatibility:{" "}
            </span>
            <span className="text-[#64748B]">
              Can receive red blood cells from{" "}
              <strong className="text-[#1F2937]">
                {COMPATIBILITY_TABLE[selectedCompatGroup].receiveFrom.join(
                  ", ",
                )}
              </strong>{" "}
              &bull; Can donate to{" "}
              <strong className="text-[#1F2937]">
                {COMPATIBILITY_TABLE[selectedCompatGroup].donateTo.join(", ")}
              </strong>
              .
            </span>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          {/* <h2 className="text-xl font-bold text-[#1F2937]">How VitalLink Works</h2> */}
          <h2 className="text-3xl font-bold text-[#1F2937]">
            How{" "}
            <span className="bg-gradient-to-r from-[#E45B64] to-[#A52A3A] bg-clip-text text-transparent">
              VitalLink
            </span>{" "}
            Works
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Structured clinical workflow from emergency request to verified
            donation.
          </p>
        </div>
        {/* <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Create a Verified Request',
              desc: 'Patients or hospitals submit blood group, required units, urgency level, and hospital location.',
            },
            {
              step: '02',
              title: 'Smart Donor Matching',
              desc: 'The engine evaluates RBC compatibility, eligibility cooldowns, and Haversine distance to alert nearest donors.',
            },
            {
              step: '03',
              title: 'QR Appointment & Certificate',
              desc: 'Donors accept and book a slot. Hospitals scan the single-use QR pass to record donation and update inventory.',
            },
          ].map((item, idx) => (
            <div
              key={item.step}
              style={{ animationDelay: `${idx * 100}ms` }}
              className="card-interactive animate-fade-up group p-6"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-[#FEF2F2] px-2.5 py-1 text-xs font-bold tracking-wider text-[#C62828]">
                  STEP {item.step}
                </span>
                <ArrowRight className="h-4 w-4 text-slate-300 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#C62828]" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#1F2937]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{item.desc}</p>
            </div>
          ))}
        </div> */}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Create a Verified Request",
              desc: "Patients or hospitals submit blood group, required units, urgency level, and hospital location.",
            },
            {
              step: "02",
              title: "Smart Donor Matching",
              desc: "The engine evaluates RBC compatibility, eligibility cooldowns, and Haversine distance to alert nearest donors.",
            },
            {
              step: "03",
              title: "QR Appointment & Certificate",
              desc: "Donors accept and book a slot. Hospitals scan the single-use QR pass to record donation and update inventory.",
            },
          ].map((item, idx) => (
            <div
              key={item.step}
              style={{ animationDelay: `${idx * 120}ms` }}
              className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 ease-out hover:-translate-y-2 hover:border-[#E45B64] hover:shadow-xl hover:shadow-[#A52A3A]/15 animate-fade-up"
            >
              {/* Top Gradient Line */}
              <div className="absolute left-0 top-0 h-1 w-0 bg-gradient-to-r from-[#E45B64] to-[#A52A3A] transition-all duration-500 group-hover:w-full" />

              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-gradient-to-r from-[#E45B64] to-[#A52A3A] px-3 py-1.5 text-xs font-bold tracking-wider text-white shadow-sm transition-transform duration-300 group-hover:scale-105">
                  STEP {item.step}
                </span>

                <ArrowRight className="h-5 w-5 text-slate-300 transition-all duration-300 group-hover:translate-x-2 group-hover:text-[#A52A3A]" />
              </div>

              <h3 className="mt-5 text-lg font-bold text-[#1F2937] transition-colors duration-300 group-hover:text-[#A52A3A]">
                {item.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-[#64748B] transition-colors duration-300 group-hover:text-slate-600">
                {item.desc}
              </p>

              {/* Bottom Decorative Gradient */}
              <div className="mt-5 h-0.5 w-10 rounded-full bg-gradient-to-r from-[#E45B64] to-[#A52A3A] transition-all duration-500 group-hover:w-20" />
            </div>
          ))}
        </div>
      </section>

      {/* Why Donate & Become a Donor CTA */}
      <section className="border-y border-[#E5E7EB] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
          <div className="animate-fade-up">
            <h2 className="text-3xl font-bold text-[#1F2937]">
              Why{" "}
              <span className="bg-gradient-to-r from-[#E45B64] to-[#A52A3A] bg-clip-text text-transparent">
                Voluntary Blood Donation
              </span>{" "}
              Matters
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
              Blood cannot be manufactured. Whole blood has a limited shelf life
              and depends on a reliable network of screened voluntary donors.
            </p>
            <ul className="mt-5 space-y-3 text-sm text-[#1F2937]">
              {[
                "One whole blood donation can support up to three clinical components (RBC, plasma, platelets).",
                "Pre-donation screening checks hemoglobin, blood pressure, and safe 90-day recovery intervals.",
                "Instant digital certificates and complete donation history in your donor portal.",
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C62828]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card-interactive animate-fade-up animate-delay-100 border-[#C62828]/20 bg-[#FEF2F2]/40 p-7">
            <div className="flex items-center gap-2 text-[#C62828]">
              <HeartHandshake className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Join the Registry
              </span>
            </div>
            <h3 className="mt-2 text-lg font-bold text-[#1F2937]">
              Become a Verified Blood Donor
            </h3>
            <p className="mt-2 text-sm text-[#64748B]">
              Set your availability anytime, receive nearby emergency alerts
              only when eligible, and book appointments at verified blood banks.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/register?role=donor" className="btn-primary">
                Register as Donor
              </Link>
              <Link to="/register?role=hospital" className="btn-secondary">
                Register Hospital / Blood Bank
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials with Portraits */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <span className="text-lg font-semibold uppercase tracking-wider text-[#C62828]">
              Community Impact
            </span>
            <h2 className="mt-1 text-3xl font-bold text-[#1F2937]">
              Trusted by Hospitals, Patients & Donors
            </h2>
          </div>
          <p className="text-xs text-[#64748B]">
            Verified feedback across our clinical network
          </p>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, idx) => (
            <div
              key={t.author}
              style={{ animationDelay: `${idx * 100}ms` }}
              className="card-interactive animate-fade-up group flex flex-col justify-between p-6"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <Quote className="h-5 w-5 text-[#C62828]/40 transition-colors group-hover:text-[#C62828]" />
                  <span className="rounded-full border border-[#E5E7EB] bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]">
                    {t.badge}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#1F2937]">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>

              <div className="mt-6 flex items-center gap-3.5 border-t border-[#E5E7EB] pt-4">
                <img
                  src={t.image}
                  alt={t.author}
                  loading="lazy"
                  className="h-12 w-12 shrink-0 rounded-full border border-[#E5E7EB] object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1F2937]">
                    {t.author}
                  </p>
                  <p className="truncate text-xs text-[#64748B]">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
