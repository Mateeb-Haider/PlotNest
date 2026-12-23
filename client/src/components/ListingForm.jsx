import { useState } from "react";
import { FaCloudUploadAlt, FaLink, FaMagic, FaStar, FaTrash } from "react-icons/fa";
import { api } from "../lib/api";
import Spinner from "./Spinner";
import { useToast } from "./Toast";

const EMPTY_LISTING = {
  imageUrls: [],
  name: "",
  description: "",
  address: "",
  type: "rent",
  bedrooms: 1,
  bathrooms: 1,
  regularPrice: 500,
  discountPrice: 0,
  offer: false,
  parking: false,
  furnished: false,
};

const MAX_IMAGES = 6;
const MAX_FILE_MB = 5;
const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;

const uploadImage = async (file) => {
  if (!CLOUD_NAME) throw new Error("Image upload isn't configured (VITE_CLOUDINARY_CLOUD_NAME). Paste an image URL instead.");
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", "ListingImages");
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: "POST", body });
  const data = await res.json();
  if (!data.secure_url) throw new Error(data.error?.message || "Image upload failed");
  return data.secure_url;
};

const Section = ({ n, title, hint, children, aside }) => (
  <section className="border-b border-neutral-200 py-8 first:pt-0 last:border-0">
    <div className="flex items-start justify-between gap-4">
      <div>
        <h2 className="text-lg font-bold">
          <span className="mr-2 text-neutral-400">{n}.</span>
          {title}
        </h2>
        {hint && <p className="mt-1 text-sm text-neutral-600">{hint}</p>}
      </div>
      {aside}
    </div>
    <div className="mt-5">{children}</div>
  </section>
);

const Toggle = ({ id, checked, onChange, children }) => (
  <label htmlFor={id} className={`chip cursor-pointer select-none ${checked ? "chip-on" : ""}`}>
    <input id={id} type="checkbox" className="sr-only" checked={checked} onChange={onChange} />
    {children}
  </label>
);

const Segmented = ({ value, options, onChange }) => (
  <div className="inline-flex rounded-lg border border-neutral-300 p-1" role="group">
    {options.map(([v, label]) => (
      <button
        key={v}
        type="button"
        aria-pressed={value === v}
        onClick={() => onChange(v)}
        className={`h-9 rounded-md px-5 text-sm font-semibold transition-colors ${value === v ? "bg-ink text-white" : "text-ink hover:bg-neutral-100"}`}
      >
        {label}
      </button>
    ))}
  </div>
);

const money = (v) => `$${Number(v || 0).toLocaleString("en-US")}`;

const ListingForm = ({ initial, submitLabel, onSubmit }) => {
  const toast = useToast();
  const [formData, setFormData] = useState({ ...EMPTY_LISTING, ...initial });
  const [files, setFiles] = useState([]);
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [writing, setWriting] = useState(false);
  const [notes, setNotes] = useState("");
  const [pricing, setPricing] = useState(false);
  const [priceTip, setPriceTip] = useState(null);

  const set = (patch) => setFormData((f) => ({ ...f, ...patch }));
  const priceUnit = formData.type === "rent" ? "$ / month" : "$";

  const addImages = (urls) => set({ imageUrls: [...formData.imageUrls, ...urls].slice(0, MAX_IMAGES) });

  const handleUpload = async () => {
    setError(null);
    if (!files.length) return setError("Choose at least one image first");
    if (formData.imageUrls.length + files.length > MAX_IMAGES) return setError(`You can add up to ${MAX_IMAGES} images`);
    const tooBig = files.find((f) => f.size > MAX_FILE_MB * 1024 * 1024);
    if (tooBig) return setError(`${tooBig.name} is larger than ${MAX_FILE_MB} MB`);
    setUploading(true);
    try {
      const urls = await Promise.all(files.map(uploadImage));
      addImages(urls);
      setFiles([]);
      toast(`${urls.length} image${urls.length > 1 ? "s" : ""} uploaded`);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleAddUrl = () => {
    const url = imageUrl.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) return setError("Enter a valid image URL starting with http");
    if (formData.imageUrls.length >= MAX_IMAGES) return setError(`You can add up to ${MAX_IMAGES} images`);
    addImages([url]);
    setImageUrl("");
    setError(null);
  };

  const makeCover = (index) => {
    const urls = [...formData.imageUrls];
    const [picked] = urls.splice(index, 1);
    set({ imageUrls: [picked, ...urls] });
  };

  const writeWithAI = async () => {
    setWriting(true);
    setError(null);
    try {
      const data = await api("/api/ai/describe", { method: "POST", body: { ...formData, notes } });
      set({ name: data.name, description: data.description });
      toast(data.ai ? "AI wrote a title and description. Edit as you like." : "Drafted a description from your details.");
    } catch (err) {
      setError(err.message);
    } finally {
      setWriting(false);
    }
  };

  const suggestPrice = async () => {
    setPricing(true);
    setError(null);
    try {
      const data = await api("/api/ai/price", { method: "POST", body: formData });
      setPriceTip(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setPricing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (formData.imageUrls.length < 1) return setError("Add at least one image");
    if (formData.offer && +formData.discountPrice >= +formData.regularPrice)
      return setError("Discounted price must be lower than the regular price");
    setSubmitting(true);
    try {
      await onSubmit({
        ...formData,
        bedrooms: +formData.bedrooms,
        bathrooms: +formData.bathrooms,
        regularPrice: +formData.regularPrice,
        discountPrice: formData.offer ? +formData.discountPrice : 0,
      });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const price = formData.offer ? formData.discountPrice : formData.regularPrice;

  return (
    <form onSubmit={handleSubmit} className="grid gap-10 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0">
        <Section n={1} title="The basics">
          <div className="space-y-5">
            <div>
              <p className="label">This property is</p>
              <Segmented value={formData.type} options={[["rent", "For rent"], ["sale", "For sale"]]} onChange={(type) => set({ type })} />
            </div>
            <div>
              <label htmlFor="address" className="label">Address</label>
              <input id="address" type="text" required placeholder="e.g. Gulberg III, Lahore" className="input" value={formData.address} onChange={(e) => set({ address: e.target.value })} />
            </div>
            <div className="grid max-w-sm grid-cols-2 gap-4">
              <div>
                <label htmlFor="bedrooms" className="label">Bedrooms</label>
                <input id="bedrooms" type="number" min="1" max="20" required className="input" value={formData.bedrooms} onChange={(e) => set({ bedrooms: e.target.value })} />
              </div>
              <div>
                <label htmlFor="bathrooms" className="label">Bathrooms</label>
                <input id="bathrooms" type="number" min="1" max="20" required className="input" value={formData.bathrooms} onChange={(e) => set({ bathrooms: e.target.value })} />
              </div>
            </div>
            <div>
              <p className="label">Features</p>
              <div className="flex flex-wrap gap-2">
                <Toggle id="parking" checked={formData.parking} onChange={(e) => set({ parking: e.target.checked })}>Parking spot</Toggle>
                <Toggle id="furnished" checked={formData.furnished} onChange={(e) => set({ furnished: e.target.checked })}>Furnished</Toggle>
              </div>
            </div>
          </div>
        </Section>

        <Section n={2} title="Photos" hint={`Add up to ${MAX_IMAGES}. The first photo is the cover.`}>
          {formData.imageUrls.length > 0 && (
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {formData.imageUrls.map((url, index) => (
                <div key={url + index} className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-neutral-100">
                  <img src={url} alt={`Listing photo ${index + 1}`} className="h-full w-full object-cover" />
                  {index === 0 && <span className="tag absolute left-2 top-2 bg-white text-ink shadow-sm">Cover</span>}
                  <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-black/60 to-transparent p-1.5 transition sm:opacity-0 sm:group-hover:opacity-100">
                    {index > 0 && (
                      <button type="button" onClick={() => makeCover(index)} className="flex h-7 items-center gap-1 rounded-md bg-white px-2 text-[11px] font-semibold text-ink" aria-label="Make cover photo">
                        <FaStar className="text-[10px]" /> Cover
                      </button>
                    )}
                    <button type="button" onClick={() => set({ imageUrls: formData.imageUrls.filter((_, i) => i !== index) })} className="flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#b42318]" aria-label="Remove photo" title="Remove">
                      <FaTrash className="text-[11px]" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <label
            htmlFor="images"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              setFiles(Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/")));
            }}
            className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-neutral-400 bg-neutral-50 px-6 py-8 text-center hover:border-ink"
          >
            <FaCloudUploadAlt className="text-2xl text-neutral-500" />
            <span className="text-sm font-semibold">
              {files.length ? `${files.length} file${files.length > 1 ? "s" : ""} selected` : "Drag photos here or click to browse"}
            </span>
            <span className="text-xs text-neutral-500">JPG or PNG, up to {MAX_FILE_MB} MB each</span>
            <input id="images" type="file" accept="image/*" multiple className="sr-only" onChange={(e) => setFiles(Array.from(e.target.files))} />
          </label>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={handleUpload} disabled={uploading || !files.length} className="btn-dark sm:w-44">
              {uploading && <Spinner className="h-4 w-4" />} {uploading ? "Uploading…" : "Upload photos"}
            </button>
            <div className="flex flex-1 gap-2">
              <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="Or paste an image URL" aria-label="Image URL" className="input text-sm" />
              <button type="button" onClick={handleAddUrl} className="btn-outline shrink-0" aria-label="Add image URL">
                <FaLink /> Add
              </button>
            </div>
          </div>
        </Section>

        <Section n={3} title="Price">
          <div className="grid max-w-md gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="regularPrice" className="label">{formData.type === "rent" ? "Monthly rent" : "Asking price"} ({priceUnit})</label>
              <input id="regularPrice" type="number" min="1" max="100000000" required className="input" value={formData.regularPrice} onChange={(e) => set({ regularPrice: e.target.value })} />
            </div>
            {formData.offer && (
              <div>
                <label htmlFor="discountPrice" className="label">Reduced price ({priceUnit})</label>
                <input id="discountPrice" type="number" min="0" max="100000000" required className="input" value={formData.discountPrice} onChange={(e) => set({ discountPrice: e.target.value })} />
              </div>
            )}
          </div>
          <label htmlFor="offer" className="mt-4 flex cursor-pointer items-center gap-3 text-sm">
            <input id="offer" type="checkbox" className="h-4 w-4 accent-[#0b6545]" checked={formData.offer} onChange={(e) => set({ offer: e.target.checked })} />
            Show as a price cut (buyers see the old and new price)
          </label>

          <div className="mt-6 rounded-lg bg-neutral-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">
                <b className="font-semibold">Not sure what to charge?</b>{" "}
                <span className="text-neutral-600">We'll compare similar homes on PlotNest.</span>
              </p>
              <button type="button" onClick={suggestPrice} disabled={pricing} className="btn-outline btn-sm">
                {pricing ? <Spinner className="h-4 w-4" /> : <FaMagic className="text-xs" />} Suggest a price
              </button>
            </div>
            {priceTip && (
              <div className="mt-4 space-y-2 border-t border-neutral-200 pt-4 text-sm">
                {priceTip.suggestedPrice ? (
                  <p>
                    Suggested <b className="text-base">{money(priceTip.suggestedPrice)}</b>{" "}
                    <span className="text-neutral-500">
                      (range {money(priceTip.low)} – {money(priceTip.high)})
                    </span>
                  </p>
                ) : null}
                <p className="text-neutral-600">{priceTip.rationale}</p>
                {priceTip.suggestedPrice ? (
                  <button type="button" onClick={() => set({ regularPrice: Math.round(priceTip.suggestedPrice) })} className="text-sm font-semibold text-brand-700 underline underline-offset-2">
                    Use this price
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </Section>

        <Section n={4} title="Title and description" hint="Fill in the sections above first and we can write this for you.">
          <div className="mb-5 rounded-lg border border-neutral-200 p-4">
            <label htmlFor="notes" className="label">Anything special? (optional)</label>
            <textarea
              id="notes"
              rows="2"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Renovated kitchen, near the park, quiet street…"
              className="input text-sm"
              maxLength={500}
            />
            <button type="button" onClick={writeWithAI} disabled={writing} className="btn-outline btn-sm mt-3">
              {writing ? <Spinner className="h-4 w-4" /> : <FaMagic className="text-xs text-brand-700" />} Write title & description
            </button>
          </div>
          <div className="space-y-5">
            <div>
              <div className="flex justify-between">
                <label htmlFor="name" className="label">Title</label>
                <span className="text-xs text-neutral-500">{formData.name.length}/62</span>
              </div>
              <input id="name" type="text" maxLength="62" minLength="10" required className="input" value={formData.name} onChange={(e) => set({ name: e.target.value })} />
            </div>
            <div>
              <label htmlFor="description" className="label">Description</label>
              <textarea id="description" rows="7" required className="input" value={formData.description} onChange={(e) => set({ description: e.target.value })} />
            </div>
          </div>
        </Section>
      </div>

      <aside>
        <div className="space-y-4 lg:sticky lg:top-24">
          <div className="card overflow-hidden">
            <p className="eyebrow border-b border-neutral-200 px-4 py-2.5">Preview</p>
            <div className="p-4">
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-neutral-100 text-sm text-neutral-500">
                {formData.imageUrls[0] ? <img src={formData.imageUrls[0]} alt="" className="h-full w-full object-cover" /> : "No photo yet"}
              </div>
              <p className="mt-3 text-xl font-bold">
                {money(price)}
                {formData.type === "rent" && <span className="text-sm font-normal text-neutral-600">/month</span>}
              </p>
              <p className="mt-0.5 text-sm">
                <b>{formData.bedrooms || 0}</b> bd <span className="text-neutral-300">|</span> <b>{formData.bathrooms || 0}</b> ba
              </p>
              <p className="mt-0.5 truncate text-sm text-neutral-600">{formData.address || "Address"}</p>
              <p className="truncate text-[13px] text-neutral-500">{formData.name || "Listing title"}</p>
            </div>
          </div>
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
          <button disabled={submitting || uploading} className="btn-primary h-12 w-full text-[15px]">
            {submitting && <Spinner className="h-4 w-4" />} {submitLabel}
          </button>
          <p className="text-center text-xs text-neutral-500">Listing on PlotNest is free.</p>
        </div>
      </aside>
    </form>
  );
};

export default ListingForm;
