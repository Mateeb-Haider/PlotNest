// Fills a development database with demo users and listings.
// Usage: npm run seed            (adds demo data if the demo user doesn't exist)
//        npm run seed -- --reset (removes the demo data first)
//
// Demo accounts (development only):
//   demo@plotnest.test  / demo1234
//   sara@plotnest.test  / demo1234
import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "./models/user.model.js";
import Listing from "./models/listing.model.js";

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`;

const DEMO_USERS = [
  { username: "demo", email: "demo@plotnest.test" },
  { username: "sara", email: "sara@plotnest.test" },
];

const LISTINGS = [
  {
    name: "Sunny 2-Bed Apartment in DHA Phase 5",
    description:
      "Bright corner apartment with large windows, an open kitchen and a balcony overlooking the park. Walking distance to cafes and the main boulevard.",
    address: "DHA Phase 5, Lahore",
    regularPrice: 1200, discountPrice: 1050, bathrooms: 2, bedrooms: 2,
    furnished: true, parking: true, type: "rent", offer: true,
    imageUrls: [img("photo-1502672260266-1c1ef2d93688"), img("photo-1522708323590-d24dbb6b0267")],
  },
  {
    name: "Family Home with Garden in Bahria Town",
    description:
      "Spacious four-bedroom house with a private lawn, servant quarter and a two-car porch. Quiet street close to schools and the mosque.",
    address: "Bahria Town, Lahore",
    regularPrice: 285000, discountPrice: 0, bathrooms: 4, bedrooms: 4,
    furnished: false, parking: true, type: "sale", offer: false,
    imageUrls: [img("photo-1564013799919-ab600027ffc6"), img("photo-1600596542815-ffad4c1539a9")],
  },
  {
    name: "Modern Studio near Clifton Beach",
    description:
      "Compact, fully furnished studio with sea breeze and a kitchenette. Ideal for a single professional; utilities included in rent.",
    address: "Clifton Block 2, Karachi",
    regularPrice: 650, discountPrice: 0, bathrooms: 1, bedrooms: 1,
    furnished: true, parking: false, type: "rent", offer: false,
    imageUrls: [img("photo-1505691938895-1758d7feb511")],
  },
  {
    name: "Luxury Villa with Pool in E-7",
    description:
      "Five-bedroom contemporary villa with a heated pool, home theatre and mountain views. Smart-home wiring and solar backup throughout.",
    address: "Sector E-7, Islamabad",
    regularPrice: 920000, discountPrice: 860000, bathrooms: 6, bedrooms: 5,
    furnished: true, parking: true, type: "sale", offer: true,
    imageUrls: [img("photo-1613490493576-7fde63acd811"), img("photo-1600585154340-be6161a56a0c")],
  },
  {
    name: "Cozy 3-Bed Townhouse in Gulberg",
    description:
      "Three-level townhouse with a rooftop terrace and a renovated kitchen. Close to MM Alam Road shops and restaurants.",
    address: "Gulberg III, Lahore",
    regularPrice: 1800, discountPrice: 0, bathrooms: 3, bedrooms: 3,
    furnished: false, parking: true, type: "rent", offer: false,
    imageUrls: [img("photo-1570129477492-45c003edd2be")],
  },
  {
    name: "Affordable 1-Bed Flat in G-11",
    description:
      "Neat first-floor flat with a separate lounge and good natural light. Markaz, metro bus and grocery stores are a short walk away.",
    address: "Sector G-11, Islamabad",
    regularPrice: 480, discountPrice: 420, bathrooms: 1, bedrooms: 1,
    furnished: false, parking: false, type: "rent", offer: true,
    imageUrls: [img("photo-1493809842364-78817add7ffb")],
  },
  {
    name: "Corner Plot House in Johar Town",
    description:
      "Double-storey corner house on a 10-marla plot with a wide frontage, three bedrooms and a basement. Easy access to the canal road.",
    address: "Johar Town, Lahore",
    regularPrice: 175000, discountPrice: 0, bathrooms: 3, bedrooms: 3,
    furnished: false, parking: true, type: "sale", offer: false,
    imageUrls: [img("photo-1568605114967-8130f3a36994")],
  },
  {
    name: "Furnished 2-Bed Condo with Gym Access",
    description:
      "High-rise condo with a gym, rooftop lounge and 24/7 security. Comes furnished with modern appliances and fibre internet.",
    address: "Shahrah-e-Faisal, Karachi",
    regularPrice: 1400, discountPrice: 0, bathrooms: 2, bedrooms: 2,
    furnished: true, parking: true, type: "rent", offer: false,
    imageUrls: [img("photo-1560448204-e02f11c3d0e2")],
  },
  {
    name: "Starter Home in Model Town",
    description:
      "Charming two-bedroom bungalow with a front garden and mature trees. A great first home in one of the city's greenest neighbourhoods.",
    address: "Model Town, Lahore",
    regularPrice: 120000, discountPrice: 110000, bathrooms: 2, bedrooms: 2,
    furnished: false, parking: true, type: "sale", offer: true,
    imageUrls: [img("photo-1583608205776-bfd35f0d9f83")],
  },
  {
    name: "Penthouse with City Views in Blue Area",
    description:
      "Top-floor penthouse with floor-to-ceiling glass, a wraparound terrace and two parking bays. Steps from offices and the Centaurus.",
    address: "Blue Area, Islamabad",
    regularPrice: 3200, discountPrice: 2900, bathrooms: 3, bedrooms: 3,
    furnished: true, parking: true, type: "rent", offer: true,
    imageUrls: [img("photo-1512917774080-9991f1c4c750")],
  },
  {
    name: "Spacious 5-Bed House in F-10",
    description:
      "Large family home with five bedrooms, a drawing room and a separate dining area. Near F-10 Markaz and Fatima Jinnah Park.",
    address: "Sector F-10, Islamabad",
    regularPrice: 540000, discountPrice: 0, bathrooms: 5, bedrooms: 5,
    furnished: false, parking: true, type: "sale", offer: false,
    imageUrls: [img("photo-1600047509807-ba8f99d2cdde")],
  },
  {
    name: "Shared-Friendly 3-Bed Flat near University",
    description:
      "Three equal bedrooms make this flat ideal for students sharing. Furnished common area and a short ride to campus.",
    address: "Gulshan-e-Iqbal, Karachi",
    regularPrice: 900, discountPrice: 0, bathrooms: 2, bedrooms: 3,
    furnished: true, parking: false, type: "rent", offer: false,
    imageUrls: [img("photo-1484154218962-a197022b5858")],
  },
];

const run = async () => {
  if (!process.env.MONGO) throw new Error("Set MONGO in api/.env first");
  await mongoose.connect(process.env.MONGO);
  const reset = process.argv.includes("--reset");

  const emails = DEMO_USERS.map((u) => u.email);
  const existing = await User.find({ email: { $in: emails } });

  if (existing.length && !reset) {
    console.log("Demo data already present. Use `npm run seed -- --reset` to recreate it.");
    return;
  }
  if (existing.length) {
    await Listing.deleteMany({ userRef: { $in: existing.map((u) => String(u._id)) } });
    await User.deleteMany({ email: { $in: emails } });
  }

  const password = bcrypt.hashSync("demo1234", 10);
  const users = await User.insertMany(DEMO_USERS.map((u) => ({ ...u, password })));

  const now = Date.now();
  const listings = LISTINGS.map((l, i) => ({
    ...l,
    userRef: String(users[i % users.length]._id),
    createdAt: new Date(now - i * 36e5),
    updatedAt: new Date(now - i * 36e5),
  }));
  await Listing.insertMany(listings, { timestamps: false });

  console.log(`Seeded ${users.length} demo users and ${listings.length} listings.`);
};

run()
  .catch((err) => {
    console.error("Seeding failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
