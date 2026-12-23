import Logo from "./Logo";

const AuthCard = ({ title, subtitle, children, footer }) => (
  <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
    <div className="flex items-center justify-center px-4 py-12 sm:px-8">
      <div className="w-full max-w-[400px]">
        <h1 className="text-[28px] font-bold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1.5 text-neutral-600">{subtitle}</p>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-8 border-t border-neutral-200 pt-6 text-sm text-neutral-600">{footer}</div>}
      </div>
    </div>
    <div className="relative hidden lg:block">
      <img
        src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <div className="absolute bottom-10 left-10 right-10 text-white">
        <Logo light />
        <p className="mt-4 max-w-md text-2xl font-semibold leading-snug">
          Homes for sale and rent across Lahore, Karachi and Islamabad, listed directly by their owners.
        </p>
      </div>
    </div>
  </div>
);

export default AuthCard;
