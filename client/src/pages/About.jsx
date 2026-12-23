import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";

const steps = {
  "Looking for a home": [
    ["Search", "Filter by city, budget, bedrooms and features, or describe what you want in a sentence."],
    ["Save", "Heart the homes you like and compare them later on the Saved page."],
    ["Contact", "Sign in and message the owner directly. There's no agent in between."],
  ],
  "Listing a property": [
    ["Add the basics", "Type, address, rooms and a few photos. It takes about five minutes."],
    ["Get help with the words", "PlotNest can write the title and description and suggest a price from similar homes."],
    ["Hear from people", "Interested buyers and tenants email you directly. Edit or remove the listing any time."],
  ],
};

const About = () => {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    api("/api/listing/stats").then(setStats).catch(() => {});
  }, []);

  return (
    <div>
      <section className="page grid gap-12 py-16 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="eyebrow">About PlotNest</p>
          <h1 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            A simpler way to find, rent and sell homes in Pakistan.
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-neutral-600">
            PlotNest connects people looking for a home with the owners who have one. Owners list for free,
            and buyers and renters contact them directly, so there are no agent fees and no waiting for a callback.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/search" className="btn-primary">Start searching</Link>
            <Link to="/create-listing" className="btn-outline">List your property</Link>
          </div>
        </div>
        <img
          src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=80"
          alt="Keys handed over in front of a house"
          className="aspect-[4/3] w-full rounded-xl object-cover"
        />
      </section>

      {stats && (
        <section className="border-y border-neutral-200 bg-neutral-50">
          <dl className="page grid grid-cols-2 gap-6 py-10 md:grid-cols-4">
            {[
              [stats.total, "Homes listed"],
              [stats.forRent, "For rent"],
              [stats.forSale, "For sale"],
              [stats.offers, "With a price cut"],
            ].map(([n, label]) => (
              <div key={label}>
                <dt className="text-sm text-neutral-600">{label}</dt>
                <dd className="mt-1 text-3xl font-bold tracking-tight">{n}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="page grid gap-12 py-16 md:grid-cols-2">
        {Object.entries(steps).map(([title, list]) => (
          <div key={title}>
            <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
            <ol className="mt-6 space-y-6">
              {list.map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-300 text-sm font-semibold">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-semibold">{t}</p>
                    <p className="mt-1 text-neutral-600">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>

      <section className="page pb-16">
        <div className="card flex flex-col gap-4 p-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold">Questions or feedback?</h2>
            <p className="mt-1 text-neutral-600">We read every message and usually reply within a day.</p>
          </div>
          <a href="mailto:info@plotnest.com" className="btn-dark shrink-0">Email us</a>
        </div>
      </section>
    </div>
  );
};

export default About;
