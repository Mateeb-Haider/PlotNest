import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css/bundle";
import { Navigation, Pagination, Autoplay } from "swiper/modules";
import {
  FaSearch,
  FaHome,
  FaKey,
  FaTags,
  FaShieldAlt,
  FaBolt,
  FaImages,
  FaArrowRight,
  FaMapMarkerAlt,
} from "react-icons/fa";
import ListiningItem from "../components/ListiningItem";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const fetchListings = async (query) => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/listing/get?${query}`);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.log(error);
    return [];
  }
};

const categories = [
  {
    title: "Buy a home",
    text: "Browse homes and plots for sale with verified details.",
    icon: <FaHome />,
    to: "/search?type=sale",
  },
  {
    title: "Rent a place",
    text: "Find apartments and houses for rent that fit your budget.",
    icon: <FaKey />,
    to: "/search?type=rent",
  },
  {
    title: "Hot offers",
    text: "Discounted listings from sellers ready to close fast.",
    icon: <FaTags />,
    to: "/search?offer=true",
  },
];

const features = [
  {
    title: "Secure accounts",
    text: "Cookie-based JWT sign-in keeps your listings and profile safe.",
    icon: <FaShieldAlt />,
  },
  {
    title: "Smart search",
    text: "Filter by type, offer, parking and furnishing, then sort in one click.",
    icon: <FaBolt />,
  },
  {
    title: "Rich galleries",
    text: "Upload multiple photos per listing so buyers see every corner.",
    icon: <FaImages />,
  },
];

const steps = [
  { n: "01", title: "Create an account", text: "Sign up in seconds with email or Google." },
  { n: "02", title: "List or explore", text: "Post your property with photos, or search with filters." },
  { n: "03", title: "Connect & close", text: "Contact the owner directly and make the deal." },
];

const SkeletonCard = () => (
  <div className="w-full sm:w-[330px] rounded-2xl overflow-hidden bg-white border border-emerald-100 animate-pulse">
    <div className="h-[220px] bg-emerald-100/70" />
    <div className="p-4 space-y-3">
      <div className="h-5 bg-emerald-100/70 rounded w-3/4" />
      <div className="h-4 bg-emerald-50 rounded w-1/2" />
      <div className="h-4 bg-emerald-50 rounded" />
      <div className="h-5 bg-emerald-100/70 rounded w-1/3" />
    </div>
  </div>
);

const ListingSection = ({ title, subtitle, linkText, linkTo, listings, loading }) => {
  if (!loading && listings.length === 0) return null;
  return (
    <section>
      <div className="mb-6 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-emerald-900 tracking-tight">
            {title}
          </h2>
          <p className="text-slate-600 mt-1">{subtitle}</p>
        </div>
        <Link
          to={linkTo}
          className="group inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-900"
        >
          {linkText}
          <FaArrowRight className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
      <div className="flex flex-wrap gap-6">
        {loading
          ? [1, 2, 3].map((i) => <SkeletonCard key={i} />)
          : listings.map((listing) => (
              <ListiningItem listing={listing} key={listing._id} />
            ))}
      </div>
    </section>
  );
};

const Home = () => {
  const [offerListings, setOfferListings] = useState([]);
  const [saleListings, setSaleListings] = useState([]);
  const [rentListings, setRentListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      const [offers, rents, sales] = await Promise.all([
        fetchListings("offer=true&limit=6"),
        fetchListings("type=rent&limit=6"),
        fetchListings("type=sale&limit=6"),
      ]);
      setOfferListings(offers);
      setRentListings(rents);
      setSaleListings(sales);
      setLoading(false);
    };
    load();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set("searchTerm", searchTerm.trim());
    navigate(`/search?${params.toString()}`);
  };

  const totalListings = offerListings.length + rentListings.length + saleListings.length;

  return (
    <div className="bg-gradient-to-b from-emerald-50 via-white to-emerald-50/40 min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-emerald-300/30 blur-3xl" />
        <div className="pointer-events-none absolute top-20 -right-24 h-80 w-80 rounded-full bg-teal-200/40 blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-6 pt-24 pb-16 sm:pt-28 lg:px-8 lg:pt-32 lg:pb-24">
          <div className="flex flex-col lg:flex-row items-center gap-14">
            <div className="lg:w-1/2 space-y-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-4 py-1.5 text-sm font-medium text-emerald-700 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                New listings added every day
              </span>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold leading-[1.1] tracking-tight text-emerald-950">
                Find a place
                <br />
                you&apos;ll love to{" "}
                <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
                  call home
                </span>
              </h1>
              <p className="text-lg text-slate-600 leading-relaxed max-w-lg">
                PlotNest makes buying, renting and listing property simple.
                Search verified homes and plots, compare offers, and connect
                directly with owners.
              </p>

              <form
                onSubmit={handleSearch}
                className="flex items-center gap-2 bg-white rounded-2xl p-2 shadow-xl shadow-emerald-900/5 border border-emerald-100 max-w-xl"
              >
                <FaMapMarkerAlt className="ml-3 text-emerald-600 shrink-0" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by city, area or property name"
                  className="flex-1 min-w-0 bg-transparent px-2 py-3 text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-colors"
                >
                  <FaSearch />
                  <span className="hidden sm:inline">Search</span>
                </button>
              </form>

              <div className="flex flex-wrap gap-3 text-sm">
                <span className="text-slate-500">Popular:</span>
                {[
                  ["For sale", "/search?type=sale"],
                  ["For rent", "/search?type=rent"],
                  ["Furnished", "/search?furnished=true"],
                  ["With parking", "/search?parking=true"],
                ].map(([label, to]) => (
                  <Link
                    key={label}
                    to={to}
                    className="px-3 py-1 rounded-full bg-emerald-100/70 text-emerald-800 hover:bg-emerald-200 transition-colors"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="lg:w-1/2 w-full">
              <div className="relative">
                <div className="relative rounded-3xl overflow-hidden shadow-2xl ring-1 ring-emerald-900/10">
                  <img
                    src="https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1000&q=80"
                    alt="Modern home with a pool"
                    className="w-full h-[380px] sm:h-[460px] object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/50 via-transparent to-transparent" />
                </div>
                <div className="absolute -bottom-6 -left-4 sm:-left-8 bg-white rounded-2xl shadow-xl p-4 flex items-center gap-3 border border-emerald-100">
                  <div className="h-11 w-11 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
                    <FaShieldAlt />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-emerald-950">Trusted owners</p>
                    <p className="text-xs text-slate-500">Direct contact, no middlemen</p>
                  </div>
                </div>
                <div className="absolute -top-5 -right-3 sm:-right-6 bg-white rounded-2xl shadow-xl px-5 py-3 border border-emerald-100">
                  <p className="text-2xl font-extrabold text-emerald-700">
                    {loading ? "…" : totalListings > 0 ? `${totalListings}+` : "New"}
                  </p>
                  <p className="text-xs text-slate-500">Fresh listings</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {categories.map(({ title, text, icon, to }) => (
            <Link
              key={title}
              to={to}
              className="group rounded-2xl bg-white border border-emerald-100 p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
            >
              <div className="h-12 w-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-lg shadow-md shadow-emerald-600/30">
                {icon}
              </div>
              <h3 className="mt-4 text-lg font-bold text-emerald-950">{title}</h3>
              <p className="mt-1 text-slate-600 text-sm leading-6">{text}</p>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
                Explore
                <FaArrowRight className="transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured offers carousel */}
      {offerListings.length > 0 && (
        <section className="px-4 sm:px-6 lg:px-8 pb-6">
          <Swiper
            modules={[Navigation, Pagination, Autoplay]}
            navigation
            pagination={{ clickable: true }}
            autoplay={{ delay: 5000, disableOnInteraction: true }}
            loop={offerListings.length > 1}
            className="premium-swiper max-w-7xl mx-auto rounded-3xl overflow-hidden shadow-2xl"
          >
            {offerListings.map((listing) => (
              <SwiperSlide key={listing._id}>
                <Link to={`/listing/${listing._id}`} className="block relative">
                  <div
                    style={{
                      background: `url(${listing.imageUrls?.[0]}) center no-repeat`,
                      backgroundSize: "cover",
                    }}
                    className="h-[320px] sm:h-[420px] lg:h-[500px]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10 text-white">
                    <span className="inline-block rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold uppercase tracking-wide">
                      Special offer
                    </span>
                    <h3 className="mt-3 text-2xl sm:text-3xl font-bold truncate">
                      {listing.name}
                    </h3>
                    <p className="mt-1 flex items-center gap-2 text-white/85 truncate">
                      <FaMapMarkerAlt /> {listing.address}
                    </p>
                    <p className="mt-2 text-xl font-semibold">
                      ${Number(listing.discountPrice ?? listing.regularPrice).toLocaleString("en-US")}
                      {listing.type === "rent" && (
                        <span className="text-sm font-normal text-white/80"> / month</span>
                      )}
                    </p>
                  </div>
                </Link>
              </SwiperSlide>
            ))}
          </Swiper>
        </section>
      )}

      {/* Listings */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col gap-16">
        <ListingSection
          title="Recent offers"
          subtitle="Limited-time deals from motivated sellers."
          linkText="Show more offers"
          linkTo="/search?offer=true"
          listings={offerListings}
          loading={loading}
        />
        <ListingSection
          title="Places for rent"
          subtitle="Move-in ready homes and apartments."
          linkText="Show more rentals"
          linkTo="/search?type=rent"
          listings={rentListings}
          loading={loading}
        />
        <ListingSection
          title="Properties for sale"
          subtitle="Homes and plots waiting for their next owner."
          linkText="Show more properties"
          linkTo="/search?type=sale"
          listings={saleListings}
          loading={loading}
        />

        {!loading && totalListings === 0 && (
          <div className="text-center rounded-3xl border border-dashed border-emerald-200 bg-white/70 py-16 px-6">
            <h2 className="text-2xl font-bold text-emerald-900">No listings yet</h2>
            <p className="mt-2 text-slate-600">
              Be the first to list a property on PlotNest.
            </p>
            <Link
              to="/create-listing"
              className="mt-6 inline-flex px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors"
            >
              Create a listing
            </Link>
          </div>
        )}
      </div>

      {/* Why PlotNest */}
      <section className="bg-white border-y border-emerald-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600">
              Why PlotNest
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-emerald-950">
              Everything you need to move with confidence
            </h2>
          </div>
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map(({ title, text, icon }) => (
              <div key={title} className="text-center px-4">
                <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center text-xl">
                  {icon}
                </div>
                <h3 className="mt-5 text-lg font-bold text-emerald-950">{title}</h3>
                <p className="mt-2 text-slate-600 leading-7">{text}</p>
              </div>
            ))}
          </div>

          <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map(({ n, title, text }) => (
              <div
                key={n}
                className="rounded-2xl bg-gradient-to-br from-emerald-50 to-white border border-emerald-100 p-6"
              >
                <span className="text-4xl font-extrabold text-emerald-200">{n}</span>
                <h3 className="mt-2 text-lg font-bold text-emerald-950">{title}</h3>
                <p className="mt-1 text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-700 to-teal-600 px-8 py-14 sm:px-14 text-white shadow-2xl">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-white/10" />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="text-3xl sm:text-4xl font-bold">
                Have a property to sell or rent?
              </h2>
              <p className="mt-3 text-emerald-50/90 text-lg">
                List it on PlotNest in minutes and reach buyers and tenants
                looking right now.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/create-listing"
                className="px-7 py-3.5 rounded-xl bg-white text-emerald-800 font-semibold hover:bg-emerald-50 transition-colors text-center"
              >
                List your property
              </Link>
              <Link
                to="/search"
                className="px-7 py-3.5 rounded-xl border border-white/60 text-white font-semibold hover:bg-white/10 transition-colors text-center"
              >
                Browse listings
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
