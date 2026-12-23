import { Link } from "react-router-dom";
import { FaRegHeart } from "react-icons/fa";
import ListiningItem from "../components/ListiningItem";
import useFavorites from "../hooks/useFavorites";

const Favorites = () => {
  const { favorites } = useFavorites();

  return (
    <div className="page py-10">
      <h1 className="text-3xl font-bold tracking-tight">Saved homes</h1>
      <p className="mt-1 text-neutral-600">
        {favorites.length
          ? `${favorites.length} ${favorites.length === 1 ? "home" : "homes"} saved on this device.`
          : "Homes you save on this device show up here."}
      </p>
      {favorites.length === 0 ? (
        <div className="card mt-8 px-6 py-16 text-center">
          <FaRegHeart className="mx-auto text-3xl text-neutral-400" />
          <p className="mt-4 text-lg font-semibold">No saved homes yet</p>
          <p className="mt-1 text-neutral-600">Tap the heart on any listing to save it for later.</p>
          <Link to="/search" className="btn-primary mt-6">
            Search homes
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...favorites].reverse().map((listing) => (
            <ListiningItem key={listing._id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Favorites;
