import { useEffect, useState } from "react";
import { FaEnvelope } from "react-icons/fa";
import { api, DEFAULT_AVATAR } from "../lib/api";
import Spinner from "./Spinner";

export default function Contact({ listing }) {
  const [landlord, setLandlord] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(
    `Hi, I'm interested in "${listing.name}". Is it still available? I'd like to arrange a viewing.`
  );

  useEffect(() => {
    if (!open || landlord) return;
    api(`/api/user/${listing.userRef}`)
      .then(setLandlord)
      .catch((err) => setError(err.message));
  }, [open, landlord, listing.userRef]);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="btn-primary h-12 w-full text-[15px]"
      >
        <FaEnvelope /> Contact owner
      </button>
    );
  }

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!landlord)
    return (
      <div className="flex justify-center py-3 text-neutral-500">
        <Spinner />
      </div>
    );

  const mailto = `mailto:${landlord.email}?subject=${encodeURIComponent(`Regarding ${listing.name}`)}&body=${encodeURIComponent(message)}`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <img
          src={landlord.avatar}
          onError={(e) => {
            e.currentTarget.src = `${DEFAULT_AVATAR}${encodeURIComponent(landlord.username)}`;
          }}
          alt=""
          className="h-10 w-10 rounded-full object-cover"
        />
        <p className="text-sm text-neutral-700">
          Message <span className="font-semibold">{landlord.username}</span>
        </p>
      </div>
      <textarea
        rows="4"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        aria-label="Your message"
        className="input text-sm"
      />
      <a href={mailto} className="btn-primary h-12 w-full text-[15px]">
        Send via email
      </a>
    </div>
  );
}
