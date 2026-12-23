import { Link } from "react-router-dom";

const Logo = ({ light = false, className = "" }) => (
  <Link to="/" className={`inline-flex items-center gap-2 shrink-0 ${className}`} aria-label="PlotNest home">
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill={light ? "#fff" : "#0b6545"} />
      <path d="M8 16.5 16 9l8 7.5V24h-5.5v-5h-5v5H8z" fill={light ? "#0b6545" : "#fff"} />
    </svg>
    <span className={`text-[19px] font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`}>
      PlotNest
    </span>
  </Link>
);

export default Logo;
