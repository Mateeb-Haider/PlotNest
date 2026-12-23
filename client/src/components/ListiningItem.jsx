import { Link } from "react-router-dom";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import useFavorites from "../hooks/useFavorites";
import { useToast } from "./Toast";
import { formatPrice } from "../lib/api";

const isNew = (date) => date && Date.now() - new Date(date).getTime() < 7 * 24 * 60 * 60 * 1000;

const ListiningItem = ({ listing }) => {
  const { isFavorite, toggle } = useFavorites();
  const toast = useToast();
  const saved = isFavorite(listing._id);

  const onToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggle(listing);
    toast(added ? "Saved to your homes" : "Removed from saved homes", added ? "success" : "info");
  };

  const facts = [
    [listing.bedrooms, listing.bedrooms > 1 ? "beds" : "bed"],
    [listing.bathrooms, listing.bathrooms > 1 ? "baths" : "bath"],
    [null, listing.furnished ? "Furnished" : null],
    [null, listing.parking ? "Parking" : null],
  ].filter(([, label]) => label);

  return (
    <article className="group relative w-full">
      <Link to={`/listing/${listing._id}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-neutral-100">
          <img
            src={listing.imageUrls?.[0]}
            alt={listing.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute left-3 top-3 flex gap-1.5">
            <span className="tag bg-white text-ink shadow-sm">{listing.type === "rent" ? "For rent" : "For sale"}</span>
            {listing.offer && <span className="tag bg-[#c2410c] text-white">Price cut</span>}
            {!listing.offer && isNew(listing.createdAt) && <span className="tag bg-brand-700 text-white">New</span>}
          </div>
        </div>
        <div className="pt-3">
          <p className="flex items-baseline gap-2">
            <span className="text-xl font-bold tracking-tight text-ink">{formatPrice(listing)}</span>
            {listing.type === "rent" && <span className="text-sm text-neutral-600">/month</span>}
            {listing.offer && (
              <span className="text-sm text-neutral-400 line-through">
                ${Number(listing.regularPrice).toLocaleString("en-US")}
              </span>
            )}
          </p>
          <p className="mt-1 truncate text-sm text-ink">
            {facts.map(([num, label], i) => (
              <span key={label} className="whitespace-nowrap">
                {i > 0 && <span className="mx-1.5 text-neutral-300">|</span>}
                {num !== null && <b className="font-semibold">{num} </b>}
                {label}
              </span>
            ))}
          </p>
          <p className="mt-1 truncate text-sm text-neutral-600">{listing.address}</p>
          <p className="mt-0.5 truncate text-[13px] text-neutral-500">{listing.name}</p>
        </div>
      </Link>
      <button
        onClick={onToggle}
        aria-label={saved ? "Remove from saved homes" : "Save this home"}
        aria-pressed={saved}
        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm transition hover:bg-white"
      >
        {saved ? <FaHeart className="text-[#d92d20]" /> : <FaRegHeart className="text-ink" />}
      </button>
    </article>
  );
};

export default ListiningItem;
