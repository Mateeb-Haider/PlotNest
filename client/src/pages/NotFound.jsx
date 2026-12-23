import { Link } from "react-router-dom";

const NotFound = () => (
  <div className="mx-auto max-w-xl px-6 py-28 text-center">
    <p className="eyebrow">Error 404</p>
    <h1 className="mt-3 text-3xl font-bold tracking-tight">We can't find that page</h1>
    <p className="mt-3 text-neutral-600">The link may be broken, or the page may have been removed.</p>
    <div className="mt-8 flex justify-center gap-3">
      <Link to="/" className="btn-primary">Go to the home page</Link>
      <Link to="/search" className="btn-outline">Search homes</Link>
    </div>
  </div>
);

export default NotFound;
