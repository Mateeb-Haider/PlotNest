import { useEffect, useRef, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { FaCamera, FaEdit, FaPlus, FaSignOutAlt, FaTrash } from "react-icons/fa";
import {
  updateUserStart,
  updateUserSuccess,
  updateUserFailure,
  deleteUserStart,
  deleteUserSuccess,
  deleteUserFailure,
  signOutUserSuccess,
} from "../redux/user/userSlice.js";
import Spinner from "../components/Spinner.jsx";
import { useToast } from "../components/Toast.jsx";
import { api, DEFAULT_AVATAR, formatPrice } from "../lib/api";

const ConfirmDialog = ({ title, message, confirmLabel, onConfirm, onCancel, busy }) => (
  <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
    <div className="pop-in w-full max-w-sm rounded-xl bg-white p-6 shadow-2xl">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-2 text-sm text-neutral-600">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button onClick={onCancel} className="btn-outline">Cancel</button>
        <button onClick={onConfirm} disabled={busy} className="btn bg-[#b42318] text-white hover:bg-[#912018]">
          {busy && <Spinner className="h-4 w-4" />} {confirmLabel}
        </button>
      </div>
    </div>
  </div>
);

const input = "input";

const Profile = () => {
  const fileRef = useRef(null);
  const { currentUser, loading } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();

  const [formData, setFormData] = useState({});
  const [uploading, setUploading] = useState(false);
  const [listings, setListings] = useState(null);
  const [listingsError, setListingsError] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleAuthError = (err) => {
    if (err.status === 401) {
      dispatch(signOutUserSuccess());
      toast("Your session expired. Please sign in again.", "info");
      navigate("/sign-in");
      return true;
    }
    return false;
  };

  useEffect(() => {
    api(`/api/user/listings/${currentUser._id}`)
      .then(setListings)
      .catch((err) => {
        if (!handleAuthError(err)) setListingsError(err.message);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser._id]);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("Please choose an image file", "error");
    if (file.size > 2 * 1024 * 1024) return toast("Image must be under 2 MB", "error");
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    if (!cloudName) return toast("Image upload isn't configured on this server", "error");

    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("upload_preset", "avatar");
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: "POST", body });
      const data = await res.json();
      if (!data.secure_url) throw new Error(data.error?.message || "Upload failed");
      setFormData((prev) => ({ ...prev, avatar: data.secure_url }));
      toast("Photo uploaded. Click Save to keep it.", "info");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!Object.keys(formData).length) return toast("Nothing to update", "info");
    try {
      dispatch(updateUserStart());
      const data = await api(`/api/user/update/${currentUser._id}`, { method: "POST", body: formData });
      dispatch(updateUserSuccess(data));
      setFormData({});
      e.target.reset();
      toast("Profile updated");
    } catch (err) {
      dispatch(updateUserFailure(err.message));
      if (!handleAuthError(err)) toast(err.message, "error");
    }
  };

  const handleSignOut = async () => {
    try {
      await api("/api/auth/signout");
    } catch {
      // sign out locally even if the request fails
    }
    dispatch(signOutUserSuccess());
    toast("Signed out", "info");
    navigate("/");
  };

  const deleteAccount = async () => {
    setBusy(true);
    try {
      dispatch(deleteUserStart());
      await api(`/api/user/delete/${currentUser._id}`, { method: "DELETE" });
      dispatch(deleteUserSuccess());
      toast("Your account was deleted", "info");
      navigate("/");
    } catch (err) {
      dispatch(deleteUserFailure(err.message));
      if (!handleAuthError(err)) toast(err.message, "error");
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const deleteListing = async (listing) => {
    setBusy(true);
    try {
      await api(`/api/listing/delete/${listing._id}`, { method: "DELETE" });
      setListings((prev) => prev.filter((l) => l._id !== listing._id));
      toast("Listing deleted");
    } catch (err) {
      if (!handleAuthError(err)) toast(err.message, "error");
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const avatar = formData.avatar || currentUser.avatar;

  return (
    <div className="page py-10">
      <h1 className="text-3xl font-bold tracking-tight">Your account</h1>
      <p className="mt-1 text-neutral-600">Manage your profile and the homes you've listed.</p>
      <div className="mt-8 grid gap-10 lg:grid-cols-[340px_1fr]">
      <section className="card h-fit p-6 lg:sticky lg:top-24">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input onChange={handleFileChange} type="file" ref={fileRef} hidden accept="image/*" />
          <button type="button" onClick={() => fileRef.current.click()} className="relative self-center group" aria-label="Change profile photo">
            <img
              src={avatar}
              onError={(e) => {
                e.currentTarget.src = `${DEFAULT_AVATAR}${encodeURIComponent(currentUser.username)}`;
              }}
              alt="Profile"
              className="h-24 w-24 rounded-full object-cover ring-1 ring-neutral-200"
            />
            <span className="absolute inset-0 rounded-full bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
              {uploading ? <Spinner /> : <FaCamera />}
            </span>
          </button>
          <p className="-mt-1 text-center text-xs text-neutral-500">Click the photo to change it</p>

          <label className="label">
            Username
            <input type="text" className={`${input} mt-1.5 font-normal`} id="username" onChange={(e) => setFormData({ ...formData, username: e.target.value })} defaultValue={currentUser.username} />
          </label>
          <label className="label">
            Email
            <input type="email" className={`${input} mt-1.5 font-normal`} id="email" onChange={(e) => setFormData({ ...formData, email: e.target.value })} defaultValue={currentUser.email} />
          </label>
          <label className="label">
            New password
            <input type="password" placeholder="Leave blank to keep current" autoComplete="new-password" className={`${input} mt-1.5 font-normal`} id="password" onChange={(e) => setFormData({ ...formData, password: e.target.value })} />
          </label>
          <button disabled={loading || uploading} type="submit" className="btn-primary w-full">
            {loading && <Spinner className="h-4 w-4" />} Save changes
          </button>
        </form>
        <div className="mt-6 flex justify-between border-t border-neutral-200 pt-4 text-sm">
          <button onClick={() => setConfirm({ type: "account" })} className="inline-flex items-center gap-2 font-medium text-[#b42318] hover:underline">
            <FaTrash /> Delete account
          </button>
          <button onClick={handleSignOut} className="inline-flex items-center gap-2 font-medium text-neutral-700 hover:text-ink">
            <FaSignOutAlt /> Sign out
          </button>
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Your listings {listings?.length ? <span className="font-normal text-neutral-500">({listings.length})</span> : null}</h2>
          <Link to="/create-listing" className="btn-dark btn-sm">
            <FaPlus /> New listing
          </Link>
        </div>

        {listingsError && <p className="mt-4 text-red-700">{listingsError}</p>}
        {!listings && !listingsError && (
          <div className="flex justify-center py-16 text-neutral-500"><Spinner className="h-7 w-7" /></div>
        )}
        {listings?.length === 0 && (
          <div className="card mt-6 px-6 py-14 text-center">
            <p className="text-lg font-semibold">You haven't listed anything yet</p>
            <p className="mt-1 text-neutral-600">It's free, and we can write the description and suggest a price for you.</p>
            <Link to="/create-listing" className="btn-primary mt-6">List your property</Link>
          </div>
        )}
        <div className="mt-4 divide-y divide-neutral-200 border-y border-neutral-200">
          {listings?.map((listing) => (
            <div key={listing._id} className="flex gap-4 py-4">
              <Link to={`/listing/${listing._id}`} className="shrink-0">
                <img className="h-24 w-32 rounded-lg object-cover" src={listing.imageUrls[0]} alt="" />
              </Link>
              <div className="min-w-0 flex-1 flex flex-col">
                <Link to={`/listing/${listing._id}`} className="truncate font-semibold hover:underline">{listing.name}</Link>
                <p className="text-sm font-bold">
                  {formatPrice(listing)}
                  {listing.type === "rent" && "/mo"}
                </p>
                <p className="truncate text-sm text-neutral-600">{listing.address} · {listing.type === "rent" ? "For rent" : "For sale"}</p>
                <div className="mt-auto flex gap-3 pt-2 text-sm">
                  <Link to={`/update-listing/${listing._id}`} className="inline-flex items-center gap-1.5 font-semibold text-ink hover:underline">
                    <FaEdit /> Edit
                  </Link>
                  <button onClick={() => setConfirm({ type: "listing", listing })} className="inline-flex items-center gap-1.5 font-semibold text-[#b42318] hover:underline">
                    <FaTrash /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      </div>

      {confirm?.type === "account" && (
        <ConfirmDialog
          title="Delete your account?"
          message="This permanently deletes your account and all of your listings. This can't be undone."
          confirmLabel="Delete account"
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={deleteAccount}
        />
      )}
      {confirm?.type === "listing" && (
        <ConfirmDialog
          title="Delete this listing?"
          message={`"${confirm.listing.name}" will be removed permanently.`}
          confirmLabel="Delete listing"
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={() => deleteListing(confirm.listing)}
        />
      )}
    </div>
  );
};

export default Profile;
