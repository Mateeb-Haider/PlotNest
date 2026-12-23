import { useEffect, useState } from "react";
import ListiningItem from "../components/ListiningItem.jsx";
import Spinner from "../components/Spinner.jsx";
import { api } from "../lib/api";

const LIMIT = 12;

const ShowAllListings = () => {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(null);

  const load = async (startIndex) => {
    const data = await api(`/api/listing/get?limit=${LIMIT + 1}&startIndex=${startIndex}`);
    setHasMore(data.length > LIMIT);
    return data.slice(0, LIMIT);
  };

  useEffect(() => {
    load(0)
      .then(setListings)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const more = await load(listings.length);
      setListings((prev) => [...prev, ...more]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="page py-10">
      <h1 className="text-3xl font-bold tracking-tight">All homes</h1>
      <p className="mt-1 text-neutral-600">Every home on PlotNest, newest first.</p>
      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {loading ? (
        <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i}>
              <div className="skeleton aspect-[4/3] rounded-xl" />
              <div className="skeleton mt-3 h-6 w-1/3" />
              <div className="skeleton mt-2 h-4 w-2/3" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {listings.length === 0 && !error && <p className="mt-10 text-neutral-600">No homes listed yet.</p>}
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {listings.map((listing) => (
              <ListiningItem key={listing._id} listing={listing} />
            ))}
          </div>
          {hasMore && (
            <div className="mt-12 flex justify-center">
              <button onClick={loadMore} disabled={loadingMore} className="btn-outline px-8">
                {loadingMore && <Spinner className="h-4 w-4" />} Show more homes
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ShowAllListings;
