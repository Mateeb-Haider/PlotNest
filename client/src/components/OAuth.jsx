import { useState } from "react";
import { getAuth, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { FaGoogle } from "react-icons/fa";
import { app } from "../firbase.js";
import { useDispatch } from "react-redux";
import { signInSuccess } from "../redux/user/userSlice.js";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useToast } from "./Toast";
import Spinner from "./Spinner";

const OAuth = ({ redirectTo = "/" }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  const handleGoogleClick = async () => {
    try {
      setLoading(true);
      const provider = new GoogleAuthProvider();
      const auth = getAuth(app);
      const result = await signInWithPopup(auth, provider);
      const data = await api("/api/auth/google", {
        method: "POST",
        body: {
          name: result.user.displayName,
          email: result.user.email,
          photo: result.user.photoURL,
        },
      });
      dispatch(signInSuccess(data));
      toast(`Welcome, ${data.username}!`);
      navigate(redirectTo);
    } catch (error) {
      if (error.code !== "auth/popup-closed-by-user") {
        toast(error.message || "Google sign-in failed", "error");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleGoogleClick}
      type="button"
      disabled={loading}
      className="btn-outline h-12 w-full text-[15px]"
    >
      {loading ? <Spinner /> : <FaGoogle />}
      Continue with Google
    </button>
  );
};

export default OAuth;
