import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import OAuth from "../components/OAuth";
import AuthCard from "../components/AuthCard";
import Spinner from "../components/Spinner";
import { useToast } from "../components/Toast";
import { api } from "../lib/api";

const inputClass = "input h-12";

const SignUp = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [formData, setFormData] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.id]: e.target.value });

  const strength =
    formData.password.length === 0 ? 0 : formData.password.length < 6 ? 1 : /\d/.test(formData.password) && formData.password.length >= 8 ? 3 : 2;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password.length < 6) return setError("Password must be at least 6 characters");
    try {
      setLoading(true);
      setError(null);
      await api("/api/auth/signup", { method: "POST", body: formData });
      toast("Account created. Please sign in.");
      navigate("/sign-in");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="Create your account" subtitle="Free for buyers, renters and owners."
      footer={
        <>
        Already have an account?{" "}
        <Link to="/sign-in" className="font-semibold text-ink underline underline-offset-2">Sign in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="username" className="label">Username</label>
          <input type="text" placeholder="Choose a username" autoComplete="username" required minLength={3} className={inputClass} id="username" value={formData.username} onChange={handleChange} />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input type="email" placeholder="you@example.com" autoComplete="email" required className={inputClass} id="email" value={formData.email} onChange={handleChange} />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input type="password" placeholder="Password (6+ characters)" autoComplete="new-password" required className={inputClass} id="password" value={formData.password} onChange={handleChange} />
          <div className="mt-2 flex gap-1.5">
            {[1, 2, 3].map((n) => (
              <span key={n} className={`h-1.5 flex-1 rounded-full ${strength >= n ? ["", "bg-[#e5484d]", "bg-[#f5a524]", "bg-brand-600"][strength] : "bg-neutral-200"}`} />
            ))}
          </div>
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <button disabled={loading} className="btn-primary h-12 text-[15px]">
          {loading && <Spinner className="h-4 w-4" />} Create account
        </button>
        <div className="flex items-center gap-3 text-xs text-neutral-500">
          <span className="h-px flex-1 bg-neutral-200" /> or <span className="h-px flex-1 bg-neutral-200" />
        </div>
        <OAuth />
      </form>
    </AuthCard>
  );
};

export default SignUp;
