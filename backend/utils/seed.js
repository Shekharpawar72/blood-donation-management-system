require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connectDB, closeDB } = require('../config/db');
const User = require('../models/User');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');
const Inventory = require('../models/Inventory');
const BloodRequest = require('../models/BloodRequest');
const EligibilityConfig = require('../models/EligibilityConfig');
const DonationCamp = require('../models/DonationCamp');

const seedDatabase = async () => {
  await connectDB();

  const existingAdmin = await User.findOne({ email: 'admin@vitallink.org' });
  if (existingAdmin) {
    console.log('[Seed] Database already contains seeded users. Skipping duplicate insert.');
    await closeDB();
    return;
  }

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
  const passwordHash = await bcrypt.hash('Password123!', saltRounds);

  // 1. Default Eligibility Rules
  await EligibilityConfig.findOneAndUpdate(
    { key: 'default' },
    { key: 'default' },
    { upsert: true, new: true }
  );

  // 2. Admin User
  const adminUser = await User.create({
    name: 'Dr. Kavita Sharma',
    email: 'admin@vitallink.org',
    passwordHash,
    role: 'admin',
    phone: '9810000001',
    city: 'New Delhi',
    state: 'Delhi',
  });

  // 3. Verified Hospitals
  const hospUser1 = await User.create({
    name: 'Metro Central Blood Bank',
    email: 'hospital@vitallink.org',
    passwordHash,
    role: 'hospital',
    phone: '9810000002',
    city: 'New Delhi',
    state: 'Delhi',
  });

  const hospital1 = await Hospital.create({
    user: hospUser1._id,
    name: 'Metro Central Blood Bank & Hospital',
    registrationNumber: 'REG-DL-2024-101',
    licenseNumber: 'BB-LIC-88912',
    email: 'hospital@vitallink.org',
    phone: '9810000002',
    address: '14 Ansari Nagar, AIIMS Road',
    city: 'New Delhi',
    state: 'Delhi',
    location: { type: 'Point', coordinates: [77.21, 28.5672] },
    verificationStatus: 'approved',
    verifiedBy: adminUser._id,
    verifiedAt: new Date(),
    bedCount: 250,
  });

  const hospUser2 = await User.create({
    name: 'City Care Hematology Center',
    email: 'citycare@vitallink.org',
    passwordHash,
    role: 'hospital',
    phone: '9810000003',
    city: 'Gurugram',
    state: 'Haryana',
  });

  await Hospital.create({
    user: hospUser2._id,
    name: 'City Care Hematology Center',
    registrationNumber: 'REG-HR-2025-204',
    licenseNumber: 'BB-LIC-99104',
    email: 'citycare@vitallink.org',
    phone: '9810000003',
    address: 'Sector 44 Institutional Area',
    city: 'Gurugram',
    state: 'Haryana',
    location: { type: 'Point', coordinates: [77.0725, 28.4595] },
    verificationStatus: 'pending',
    bedCount: 120,
  });

  // 4. Inventory for verified hospital
  const now = new Date();
  const in25Days = new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000);
  const in4Days = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000);

  const batches = [
    { bloodGroup: 'O+', unitsAvailable: 14, batchNumber: 'MC-OP-001', expiryDate: in25Days },
    { bloodGroup: 'O-', unitsAvailable: 4, batchNumber: 'MC-ON-002', expiryDate: in4Days },
    { bloodGroup: 'A+', unitsAvailable: 11, batchNumber: 'MC-AP-003', expiryDate: in25Days },
    { bloodGroup: 'B+', unitsAvailable: 9, batchNumber: 'MC-BP-004', expiryDate: in25Days },
    { bloodGroup: 'AB+', unitsAvailable: 6, batchNumber: 'MC-ABP-005', expiryDate: in25Days },
  ];

  for (const b of batches) {
    await Inventory.create({
      hospital: hospital1._id,
      bloodGroup: b.bloodGroup,
      componentType: 'Whole Blood',
      batchNumber: b.batchNumber,
      unitsAvailable: b.unitsAvailable,
      collectionDate: now,
      expiryDate: b.expiryDate,
      transactions: [
        {
          type: 'ADD',
          unitsChange: b.unitsAvailable,
          previousUnits: 0,
          newUnits: b.unitsAvailable,
          reason: 'Initial blood bank stock',
          performedBy: hospUser1._id,
        },
      ],
    });
  }

  // 5. Donors
  const donorSeedData = [
    {
      name: 'Arjun Mehta',
      email: 'donor@vitallink.org',
      phone: '9810000010',
      bloodGroup: 'O-',
      age: 26,
      gender: 'Male',
      weightKg: 72,
      city: 'New Delhi',
      state: 'Delhi',
      coords: [77.215, 28.575],
      totalDonations: 4,
    },
    {
      name: 'Priya Nair',
      email: 'priya.donor@vitallink.org',
      phone: '9810000011',
      bloodGroup: 'A+',
      age: 29,
      gender: 'Female',
      weightKg: 58,
      city: 'New Delhi',
      state: 'Delhi',
      coords: [77.229, 28.612],
      totalDonations: 2,
    },
    {
      name: 'Rohan Verma',
      email: 'rohan.donor@vitallink.org',
      phone: '9810000012',
      bloodGroup: 'B+',
      age: 31,
      gender: 'Male',
      weightKg: 76,
      city: 'Noida',
      state: 'Uttar Pradesh',
      coords: [77.391, 28.535],
      totalDonations: 5,
    },
  ];

  const createdDonors = [];
  for (const d of donorSeedData) {
    const u = await User.create({
      name: d.name,
      email: d.email,
      passwordHash,
      role: 'donor',
      phone: d.phone,
      city: d.city,
      state: d.state,
    });
    const donor = await Donor.create({
      user: u._id,
      bloodGroup: d.bloodGroup,
      age: d.age,
      gender: d.gender,
      weightKg: d.weightKg,
      hemoglobinLevel: 14.2,
      isAvailable: true,
      totalDonations: d.totalDonations,
      city: d.city,
      state: d.state,
      location: { type: 'Point', coordinates: d.coords },
    });
    createdDonors.push({ u, donor });
  }

  // 6. Patient User & Sample Blood Request
  const patientUser = await User.create({
    name: 'Suresh Iyer',
    email: 'patient@vitallink.org',
    passwordHash,
    role: 'patient',
    phone: '9810000020',
    city: 'New Delhi',
    state: 'Delhi',
  });

  await BloodRequest.create({
    requesterUser: patientUser._id,
    requesterRole: 'patient',
    hospital: hospital1._id,
    patientName: 'Ananya Iyer',
    patientAge: 42,
    bloodGroup: 'A+',
    unitsRequired: 2,
    urgency: 'High',
    hospitalName: hospital1.name,
    contactPhone: '9810000020',
    city: 'New Delhi',
    reason: 'Scheduled orthopedic surgery support',
    location: { type: 'Point', coordinates: [77.21, 28.5672] },
    status: 'Matched',
    matchedDonors: [
      {
        donor: createdDonors[0].donor._id,
        user: createdDonors[0].u._id,
        distanceKm: 1.0,
        radiusKm: 25,
        responseStatus: 'Pending',
      },
      {
        donor: createdDonors[1].donor._id,
        user: createdDonors[1].u._id,
        distanceKm: 5.3,
        radiusKm: 25,
        responseStatus: 'Pending',
      },
    ],
  });

  // 7. Donation Camp
  await DonationCamp.create({
    hospital: hospital1._id,
    title: 'Annual Community Blood Drive 2026',
    description: 'Walk-in voluntary blood donation camp with free hemoglobin screening.',
    campDate: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
    startTime: '09:00 AM',
    endTime: '04:00 PM',
    venue: 'Community Medical Hall, South Extension',
    city: 'New Delhi',
    location: { type: 'Point', coordinates: [77.22, 28.57] },
    targetUnits: 80,
  });

  console.log('[Seed] Seeded Admin, Hospitals, Inventory, Donors, Patient, BloodRequest, and Camp.');
  console.log('[Seed] Demo credentials (Password: Password123!):');
  console.log('       Admin:    admin@vitallink.org');
  console.log('       Admin:    teamleadadmin@vitallink.org');
  console.log('       Hospital: hospital@vitallink.org');
  console.log('       Donor:    donor@vitallink.org');
  console.log('       Patient:  patient@vitallink.org');

  await closeDB();
};

seedDatabase().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
