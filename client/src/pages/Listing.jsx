import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Keyboard, Navigation, Pagination } from "swiper/modules";
import "swiper/css/bundle";
import { useSelector } from "react-redux";
import {
  FaArrowLeft,
  FaBath,
  FaBed,
  FaCalendarAlt,
  FaChair,
  FaEdit,
  FaHeart,
  FaHome,
  FaImages,
  FaMagic,
  FaMapMarkedAlt,
  FaParking,
  FaRegHeart,
  FaShareSquare,
  FaTimes,
} from "react-icons/fa";
import Contact from "../components/Contact";
import ListiningItem from "../components/ListiningItem";
import Spinner from "../components/Spinner";
import { useToast } from "../components/Toast";
import useFavorites from "../hooks/useFavorites";
import { api, formatPrice } from "../lib/api";

const VERDICT_STYLES = {
  "great value": "bg-brand-50 text-brand-800",
  fair: "bg-neutral-100 text-neutral-700",
  premium: "bg-[#fff4e5] text-[#9a4d00]",
};

const Insights = ({ listingId }) => {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api(`/api/ai/insights/${listingId}`)
      .then((data) => !cancelled && setInsights(data))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [listingId]);

  return (
    <section className="card p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <FaMagic className="text-sm text-brand-700" /> PlotNest insights
        </h2>
        {insights && <span className="text-xs text-neutral-500">{insights.ai ? "AI analysis" : "Automatic analysis"}</span>}
      </div>
      {loading && (
        <div className="mt-4 flex items-center gap-2 text-sm text-neutral-500">
          <Spinner className="h-4 w-4" /> Analysing this home…
        </div>
      )}
      {error && <p className="mt-3 text-sm text-neutral-500">Insights aren't available right now.</p>}
      {insights && (
        <div className="mt-4 space-y-5 text-[15px]">
          <p className="leading-relaxed text-neutral-700">{insights.summary}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-neutral-200 py-4">
            <div>
              <p className="eyebrow">Price</p>
              <span className={`tag mt-1 ${VERDICT_STYLES[insights.priceVerdict] || VERDICT_STYLES.fair}`}>{insights.priceVerdict}</span>
            </div>
            <div>
              <p className="eyebrow">Best for</p>
              <p className="mt-0.5 font-medium">{insights.bestFor}</p>
            </div>
            {insights.comparables?.count > 0 && (
              <div>
                <p className="eyebrow">Similar homes</p>
                <p className="mt-0.5 font-medium">
                  {insights.comparables.count} nearby, median ${insights.comparables.median?.toLocaleString("en-US")}
                </p>
              </div>
            )}
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="mb-2 font-semibold">Highlights</p>
              <ul className="space-y-1.5 text-neutral-700">
                {insights.highlights.map((h) => (
                  <li key={h} className="flex gap-2">
                    <span className="text-brand-700">+</span> {h}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-2 font-semibold">Worth checking</p>
              <ul className="space-y-1.5 text-neutral-700">
                {insights.considerations.map((c) => (
                  <li key={c} className="flex gap-2">
                    <span className="text-neutral-400">–</span> {c}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

// Full-screen photo viewer.
const Lightbox = ({ images, start, name, onClose }) => {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[90] flex flex-col bg-black" role="dialog" aria-modal="true" aria-label="Photos">
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <p className="truncate text-sm font-medium">{name}</p>
        <button onClick={onClose} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-white/10">
          <FaTimes /> Close
        </button>
      </div>
      <Swiper
        modules={[Navigation, Pagination, Keyboard]}
        navigation
        keyboard
        pagination={{ type: "fraction" }}
        initialSlide={start}
        className="gallery h-full w-full flex-1"
      >
        {images.map((url, i) => (
          <SwiperSlide key={url + i} className="!flex items-center justify-center p-4">
            <img src={url} alt={`${name} photo ${i + 1}`} className="max-h-full max-w-full object-contain" />
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
};

const PhotoGrid = ({ images, name, onOpen }) => {
  const shown = images.slice(0, 3);
  return (
    <div className="relative">
      <div
        className={`grid h-[300px] gap-2 overflow-hidden rounded-xl sm:h-[440px] ${
          shown.length >= 3 ? "sm:grid-cols-[2fr_1fr] sm:grid-rows-2" : shown.length === 2 ? "sm:grid-cols-2" : ""
        }`}
      >
        {shown.map((url, i) => (
          <button
            key={url + i}
            onClick={() => onOpen(i)}
            className={`group relative overflow-hidden bg-neutral-100 ${i === 0 && shown.length >= 3 ? "sm:row-span-2" : ""} ${i > 0 ? "hidden sm:block" : ""}`}
            aria-label={`Open photo ${i + 1}`}
          >
            <img src={url} alt={i === 0 ? name : ""} className="h-full w-full object-cover transition duration-300 group-hover:brightness-90" />
          </button>
        ))}
      </div>
      <button onClick={() => onOpen(0)} className="btn btn-sm absolute bottom-4 right-4 bg-white text-ink shadow-md hover:bg-neutral-100">
        <FaImages /> {images.length} {images.length === 1 ? "photo" : "photos"}
      </button>
    </div>
  );
};

export default function Listing() {
  const params = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { currentUser } = useSelector((state) => state.user);
  const { isFavorite, toggle } = useFavorites();

  const [listing, setListing] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [photo, setPhoto] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPhoto(null);
    Promise.all([
      api(`/api/listing/get/${params.listingId}`),
      api(`/api/listing/similar/${params.listingId}`).catch(() => []),
    ])
      .then(([data, sim]) => {
        if (cancelled) return;
        setListing(data);
        setSimilar(sim);
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [params.listingId]);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast("Link copied to clipboard");
      }
    } catch {
      // share sheet dismissed
    }
  };

  if (loading) {
    return (
      <div className="page py-6">
        <div className="skeleton h-5 w-32" />
        <div className="skeleton mt-4 h-[300px] rounded-xl sm:h-[440px]" />
        <div className="skeleton mt-8 h-9 w-48" />
        <div className="skeleton mt-3 h-5 w-72" />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="text-2xl font-bold">This home isn't available</h1>
        <p className="mt-2 text-neutral-600">{error || "It may have been removed by its owner."}</p>
        <Link to="/search" className="btn-primary mt-6">
          Browse other homes
        </Link>
      </div>
    );
  }

  const isOwner = currentUser && listing.userRef === currentUser._id;
  const saved = isFavorite(listing._id);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(listing.address)}`;
  const listed = new Date(listing.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const saving = listing.offer ? listing.regularPrice - listing.discountPrice : 0;

  const facts = [
    [<FaHome key="i" />, listing.type === "rent" ? "Rental" : "For sale", "Listing type"],
    [<FaBed key="i" />, listing.bedrooms, listing.bedrooms > 1 ? "Bedrooms" : "Bedroom"],
    [<FaBath key="i" />, listing.bathrooms, listing.bathrooms > 1 ? "Bathrooms" : "Bathroom"],
    [<FaParking key="i" />, listing.parking ? "Yes" : "No", "Parking"],
    [<FaChair key="i" />, listing.furnished ? "Furnished" : "Unfurnished", "Furnishing"],
    [<FaCalendarAlt key="i" />, listed, "Listed on"],
  ];

  return (
    <div>
      <div className="page py-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/search"))} className="btn-ghost btn-sm -ml-3">
            <FaArrowLeft className="text-xs" /> Back
          </button>
          <div className="flex gap-1">
            <button
              onClick={() => {
                const added = toggle(listing);
                toast(added ? "Saved to your homes" : "Removed from saved homes", added ? "success" : "info");
              }}
              aria-pressed={saved}
              className="btn-ghost btn-sm"
            >
              {saved ? <FaHeart className="text-[#d92d20]" /> : <FaRegHeart />} {saved ? "Saved" : "Save"}
            </button>
            <button onClick={share} className="btn-ghost btn-sm">
              <FaShareSquare /> Share
            </button>
          </div>
        </div>

        <PhotoGrid images={listing.imageUrls} name={listing.name} onOpen={setPhoto} />

        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px]">
          <div className="min-w-0 space-y-8">
            <div>
              <p className="flex items-center gap-2 text-sm font-medium">
                <span className={`h-2 w-2 rounded-full ${listing.type === "rent" ? "bg-[#7c3aed]" : "bg-[#d92d20]"}`} />
                {listing.type === "rent" ? "For rent" : "For sale"}
                {listing.offer && <span className="tag ml-1 bg-[#c2410c] text-white">${saving.toLocaleString("en-US")} price cut</span>}
              </p>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-3">
                <p className="text-4xl font-extrabold tracking-tight">{formatPrice(listing)}</p>
                {listing.type === "rent" && <span className="text-lg text-neutral-600">/month</span>}
                {listing.offer && (
                  <span className="text-lg text-neutral-400 line-through">${listing.regularPrice.toLocaleString("en-US")}</span>
                )}
              </div>
              <p className="mt-2 text-lg">
                <b>{listing.bedrooms}</b> bd <span className="mx-1.5 text-neutral-300">•</span>
                <b>{listing.bathrooms}</b> ba
                {listing.furnished && (
                  <>
                    <span className="mx-1.5 text-neutral-300">•</span>Furnished
                  </>
                )}
              </p>
              <h1 className="mt-3 text-xl font-semibold">{listing.name}</h1>
              <a href={mapsUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-neutral-600 underline-offset-2 hover:text-ink hover:underline">
                {listing.address}
              </a>
            </div>

            <section className="border-t border-neutral-200 pt-8">
              <h2 className="text-xl font-bold">About this home</h2>
              <p className="mt-3 whitespace-pre-line text-[16px] leading-7 text-neutral-700">{listing.description}</p>
            </section>

            <section className="border-t border-neutral-200 pt-8">
              <h2 className="text-xl font-bold">Facts and features</h2>
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {facts.map(([icon, value, label]) => (
                  <li key={label} className="flex items-center gap-3 rounded-lg bg-neutral-50 px-4 py-3">
                    <span className="text-neutral-500">{icon}</span>
                    <span>
                      <span className="block text-[15px] font-semibold">{value}</span>
                      <span className="block text-xs text-neutral-500">{label}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <Insights listingId={listing._id} />
          </div>

          <aside>
            <div className="card space-y-3 p-5 shadow-sm lg:sticky lg:top-24">
              <p className="text-sm text-neutral-600">
                {isOwner ? "This is your listing" : "Interested in this home?"}
              </p>
              {isOwner ? (
                <Link to={`/update-listing/${listing._id}`} className="btn-primary h-12 w-full text-[15px]">
                  <FaEdit /> Edit your listing
                </Link>
              ) : currentUser ? (
                <Contact listing={listing} />
              ) : (
                <Link to="/sign-in" state={{ from: location.pathname }} className="btn-primary h-12 w-full text-[15px]">
                  Sign in to contact the owner
                </Link>
              )}
              <a href={mapsUrl} target="_blank" rel="noreferrer" className="btn-outline h-12 w-full text-[15px]">
                <FaMapMarkedAlt /> View on map
              </a>
              <p className="pt-1 text-xs text-neutral-500">Listed {listed}. Contact goes straight to the owner.</p>
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="mt-16 border-t border-neutral-200 pt-10 pb-6">
            <h2 className="text-2xl font-bold tracking-tight">Similar homes</h2>
            <div className="mt-6 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {similar.slice(0, 4).map((l) => (
                <ListiningItem key={l._id} listing={l} />
              ))}
            </div>
          </section>
        )}
      </div>

      {photo !== null && <Lightbox images={listing.imageUrls} start={photo} name={listing.name} onClose={() => setPhoto(null)} />}
    </div>
  );
}
