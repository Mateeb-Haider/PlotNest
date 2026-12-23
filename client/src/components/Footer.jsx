import { Link } from "react-router-dom";
import Logo from "./Logo";

const columns = [
  {
    title: "Find a home",
    links: [
      ["Homes for sale", "/search?type=sale"],
      ["Homes for rent", "/search?type=rent"],
      ["Price cuts", "/search?offer=true"],
      ["All homes", "/all-listings"],
    ],
  },
  {
    title: "Cities",
    links: [
      ["Lahore", "/search?searchTerm=lahore"],
      ["Karachi", "/search?searchTerm=karachi"],
      ["Islamabad", "/search?searchTerm=islamabad"],
    ],
  },
  {
    title: "Owners",
    links: [
      ["List your property", "/create-listing"],
      ["Your listings", "/profile"],
      ["Saved homes", "/favorites"],
    ],
  },
  {
    title: "PlotNest",
    links: [
      ["About us", "/about"],
      ["Sign in", "/sign-in"],
      ["Create account", "/sign-up"],
    ],
  },
];

const Footer = () => (
  <footer className="border-t border-neutral-200 bg-neutral-50">
    <div className="page py-12">
      <div className="grid gap-10 md:grid-cols-[1.2fr_repeat(4,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-neutral-600">
            Buy, rent and list property directly with owners. No middlemen, no listing fees.
          </p>
          <div className="mt-5 space-y-1 text-sm text-neutral-600">
            <a href="mailto:info@plotnest.com" className="block hover:text-ink">info@plotnest.com</a>
            <a href="tel:+923235849545" className="block hover:text-ink">+92 323 5849545</a>
          </div>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <p className="text-sm font-semibold text-ink">{col.title}</p>
            <ul className="mt-3 space-y-2.5">
              {col.links.map(([label, to]) => (
                <li key={label}>
                  <Link to={to} className="text-sm text-neutral-600 hover:text-ink hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-12 flex flex-col gap-2 border-t border-neutral-200 pt-6 text-xs text-neutral-500 sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} PlotNest. All rights reserved.</p>
        <p>Prices and availability are set by owners and may change.</p>
      </div>
    </div>
  </footer>
);

export default Footer;
