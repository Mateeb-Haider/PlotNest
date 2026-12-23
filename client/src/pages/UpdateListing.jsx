import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import ListingForm from "../components/ListingForm";
import Spinner from "../components/Spinner";
import { useToast } from "../components/Toast";
import { api } from "../lib/api";

const UpdateListing = () => {
  const { listingId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { currentUser } = useSelector((state) => state.user);
  const [listing, setListing] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api(`/api/listing/get/${listingId}`)
      .then((data) => {
        if (data.userRef !== currentUser?._id) throw new Error("You can only edit your own listings");
        setListing(data);
      })
      .catch((err) => setError(err.message));
  }, [listingId, currentUser?._id]);

  const handleSubmit = async (data) => {
    const updated = await api(`/api/listing/update/${listingId}`, { method: "POST", body: data });
    toast("Listing updated");
    navigate(`/listing/${updated._id}`);
  };

  return (
    <div className="page py-10">
      <h1 className="text-3xl font-bold tracking-tight">Edit listing</h1>
      <p className="mt-1 mb-10 text-neutral-600">Update the details, photos or price.</p>
      {error ? (
        <div className="text-center py-12">
          <p className="text-red-700">{error}</p>
          <Link to="/profile" className="btn-outline mt-4">Back to your listings</Link>
        </div>
      ) : listing ? (
        <ListingForm initial={listing} submitLabel="Save changes" onSubmit={handleSubmit} />
      ) : (
        <div className="flex justify-center py-20 text-neutral-500"><Spinner className="h-8 w-8" /></div>
      )}
    </div>
  );
};

export default UpdateListing;
