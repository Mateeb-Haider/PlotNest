import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import { errorHandler } from "../utils/error.js";
import jwt from "jsonwebtoken";
import { authCookieOptions, sessionCookieOptions } from "../utils/cookies.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (userId) =>
  jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });

const sendUser = (res, user, status = 200) => {
  const { password: _pass, ...rest } = user._doc;
  return res
    .cookie("access_token", signToken(user._id), sessionCookieOptions)
    .status(status)
    .json(rest);
};

export const signup = async (req, res, next) => {
  try {
    const username = String(req.body.username || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (username.length < 3)
      return next(errorHandler(400, "Username must be at least 3 characters"));
    if (!EMAIL_RE.test(email)) return next(errorHandler(400, "Enter a valid email"));
    if (password.length < 6)
      return next(errorHandler(400, "Password must be at least 6 characters"));

    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      return next(
        errorHandler(
          409,
          existing.email === email ? "That email is already registered" : "That username is taken"
        )
      );
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    await User.create({
      username,
      email,
      password: hashedPassword,
      avatar: `https://ui-avatars.com/api/?background=047857&color=fff&bold=true&name=${encodeURIComponent(username)}`,
    });
    res.status(201).json({ success: true, message: "Account created" });
  } catch (error) {
    next(error);
  }
};

export const signin = async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!email || !password) return next(errorHandler(400, "Email and password are required"));

    const validUser = await User.findOne({ email });
    if (!validUser) return next(errorHandler(404, "No account found with that email"));
    const validPassword = bcrypt.compareSync(password, validUser.password);
    if (!validPassword) return next(errorHandler(401, "Wrong email or password"));
    return sendUser(res, validUser);
  } catch (error) {
    next(error);
  }
};

export const google = async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!email) return next(errorHandler(400, "Google account has no email"));

    const user = await User.findOne({ email });
    if (user) return sendUser(res, user);

    const generatedPassword =
      Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8);
    const baseName = String(req.body.name || email.split("@")[0])
      .split(" ")
      .join("")
      .toLowerCase();
    const newUser = await User.create({
      username: baseName + Math.random().toString(36).slice(-4),
      email,
      password: bcrypt.hashSync(generatedPassword, 10),
      ...(req.body.photo ? { avatar: req.body.photo } : {}),
    });
    return sendUser(res, newUser);
  } catch (error) {
    next(error);
  }
};

export const signOut = (req, res, next) => {
  try {
    res.clearCookie("access_token", authCookieOptions);
    res.status(200).json({ success: true, message: "Signed out" });
  } catch (error) {
    next(error);
  }
};
