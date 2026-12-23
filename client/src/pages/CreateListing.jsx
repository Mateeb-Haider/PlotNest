import { useNavigate } from "react-router-dom";
import ListingForm from "../components/ListingForm";
import { useToast } from "../components/Toast";
import { api } from "../lib/api";

const CreateListing = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const handleSubmit = async (data) => {
    const listing = await api("/api/listing/create", { method: "POST", body: data });
    toast("Your listing is live!");
    navigate(`/listing/${listing._id}`);
  };

  return (
    <div className="page py-10">
      <h1 className="text-3xl font-bold tracking-tight">List your property</h1>
      <p className="mt-1 mb-10 text-neutral-600">Free to list. Buyers and renters contact you directly.</p>
      <ListingForm submitLabel="Publish listing" onSubmit={handleSubmit} />
    </div>
  );
};

export default CreateListing;
