// Cross-site cookies (frontend and API on different domains) need
// SameSite=None + Secure in production. Locally both run on localhost,
// so Lax works over plain http.
const isProduction = process.env.NODE_ENV === "production" || !!process.env.VERCEL;

export const authCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "None" : "Lax",
  path: "/",
};

export const sessionCookieOptions = {
  ...authCookieOptions,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};
