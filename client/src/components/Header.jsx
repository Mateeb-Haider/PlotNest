import { useEffect, useState } from "react";
import { FaBars, FaRegHeart, FaSearch, FaTimes } from "react-icons/fa";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import useFavorites from "../hooks/useFavorites";
import { DEFAULT_AVATAR } from "../lib/api";
import Logo from "./Logo";

const links = [
  { to: "/search?type=sale", label: "Buy", match: (p, q) => p === "/search" && q.get("type") === "sale" },
  { to: "/search?type=rent", label: "Rent", match: (p, q) => p === "/search" && q.get("type") === "rent" },
  { to: "/create-listing", label: "Sell", match: (p) => p === "/create-listing" },
  { to: "/all-listings", label: "All homes", match: (p) => p === "/all-listings" },
  { to: "/about", label: "About", match: (p) => p === "/about" },
];

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useSelector((state) => state.user);
  const { favorites } = useFavorites();
  const [searchTerm, setSearchTerm] = useState("");
  const [open, setOpen] = useState(false);
  const query = new URLSearchParams(location.search);

  const handleSubmit = (e) => {
    e.preventDefault();
    const urlParams = new URLSearchParams();
    if (searchTerm.trim()) urlParams.set("searchTerm", searchTerm.trim());
    navigate(`/search?${urlParams.toString()}`);
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    setSearchTerm(urlParams.get("searchTerm") || "");
    setOpen(false);
  }, [location.pathname, location.search]);

  const avatar = currentUser?.avatar || `${DEFAULT_AVATAR}${encodeURIComponent(currentUser?.username || "U")}`;

  const searchBox = (
    <form onSubmit={handleSubmit} className="relative w-full" role="search">
      <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-neutral-500" />
      <input
        onChange={(e) => setSearchTerm(e.target.value)}
        value={searchTerm}
        type="text"
        placeholder="City, area or address"
        aria-label="Search listings"
        className="h-10 w-full rounded-full border border-neutral-300 bg-neutral-50 pl-9 pr-4 text-sm placeholder:text-neutral-500 hover:border-neutral-400 focus:border-ink focus:bg-white focus:outline-none"
      />
    </form>
  );

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-neutral-200 bg-white">
      <div className="page flex h-16 items-center gap-6">
        <Logo />

        <nav className="hidden lg:flex h-full items-center gap-1 text-[15px]" aria-label="Main">
          {links.map((l) => {
            const active = l.match(location.pathname, query);
            return (
              <Link
                key={l.label}
                to={l.to}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-full items-center px-3 font-medium transition-colors ${
                  active ? "text-ink" : "text-neutral-600 hover:text-ink"
                }`}
              >
                {l.label}
                {active && <span className="absolute inset-x-3 bottom-0 h-0.5 bg-ink" />}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:block flex-1 max-w-sm ml-auto">{searchBox}</div>

        <div className="ml-auto md:ml-0 flex items-center gap-1">
          <Link
            to="/favorites"
            className="relative inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
            aria-label={`Saved homes (${favorites.length})`}
          >
            <FaRegHeart className="text-base" />
            <span className="hidden sm:inline">Saved</span>
            {favorites.length > 0 && (
              <span className="rounded-full bg-ink px-1.5 text-[11px] font-bold leading-[18px] text-white">
                {favorites.length}
              </span>
            )}
          </Link>
          {currentUser ? (
            <Link to="/profile" className="ml-1 shrink-0 rounded-full" aria-label="Your account">
              <img
                src={avatar}
                alt=""
                onError={(e) => {
                  e.currentTarget.src = `${DEFAULT_AVATAR}${encodeURIComponent(currentUser.username || "U")}`;
                }}
                className="h-9 w-9 rounded-full object-cover ring-1 ring-neutral-200"
              />
            </Link>
          ) : (
            <Link to="/sign-in" className="btn-dark btn-sm ml-1 hidden sm:inline-flex">
              Sign in
            </Link>
          )}
          <button
            className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink hover:bg-neutral-100"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <FaTimes /> : <FaBars />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-neutral-200 bg-white">
          <div className="page py-4 space-y-3">
            <div className="md:hidden">{searchBox}</div>
            <nav className="flex flex-col" aria-label="Mobile">
              {[...links, { to: "/favorites", label: "Saved homes" }, ...(currentUser ? [{ to: "/profile", label: "Your account" }] : [{ to: "/sign-in", label: "Sign in" }])].map((l) => (
                <Link key={l.label} to={l.to} className="border-b border-neutral-100 py-3 text-[15px] font-medium text-ink last:border-0">
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
