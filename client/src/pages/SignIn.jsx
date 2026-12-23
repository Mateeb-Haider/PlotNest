import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { signInStart, signInFailure, signInSuccess } from "../redux/user/userSlice.js";
import OAuth from "../components/OAuth.jsx";
import AuthCard from "../components/AuthCard.jsx";
import Spinner from "../components/Spinner.jsx";
import { useToast } from "../components/Toast.jsx";
import { api } from "../lib/api";

const inputClass = "input h-12";

const SignIn = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/";
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const { loading, error } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const toast = useToast();

  const handleChange = (e) => setFormData({ ...formData, [e.target.id]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      dispatch(signInStart());
      const data = await api("/api/auth/signin", { method: "POST", body: formData });
      dispatch(signInSuccess(data));
      toast(`Welcome back, ${data.username}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      dispatch(signInFailure(err.message));
    }
  };

  return (
    <AuthCard
      title="Sign in" subtitle="Sign in to save homes, list property and contact owners."
      footer={
        <>
        Don't have an account?{" "}
        <Link to="/sign-up" className="font-semibold text-ink underline underline-offset-2">Sign up</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input type="email" placeholder="you@example.com" autoComplete="email" required className={inputClass} id="email" value={formData.email} onChange={handleChange} />
        </div>
        <div>
        <label htmlFor="password" className="label">Password</label>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Your password"
            autoComplete="current-password"
            required
            className={inputClass}
            id="password"
            value={formData.password}
            onChange={handleChange}
          />
          <button type="button" onClick={() => setShowPassword((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-ink" aria-label={showPassword ? "Hide password" : "Show password"}>
            {showPassword ? <FaEyeSlash /> : <FaEye />}
          </button>
        </div>
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <button disabled={loading} className="btn-primary h-12 text-[15px]">
          {loading && <Spinner className="h-4 w-4" />} Sign in
        </button>
        <div className="flex items-center gap-3 text-xs text-neutral-500">
          <span className="h-px flex-1 bg-neutral-200" /> or <span className="h-px flex-1 bg-neutral-200" />
        </div>
        <OAuth redirectTo={redirectTo} />
      </form>
    </AuthCard>
  );
};

export default SignIn;
