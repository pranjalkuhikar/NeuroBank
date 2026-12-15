import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock, User, ArrowRight, Eye, EyeOff } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { useRegisterMutation } from "../services/auth.api";

const inputClassName =
  "block w-full rounded-xl border border-[#e1e8f2] bg-[#fafafa] py-3 pl-11 pr-4 text-sm text-[#172338] outline-none transition placeholder:text-[#a3a3a3] focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 dark:border-[#2a3d58] dark:bg-[#0b1728] dark:text-white dark:focus:border-blue-400 dark:focus:ring-blue-400/10";

const Register = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState([]);
  const navigate = useNavigate();
  const [register, { isLoading }] = useRegisterMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (firstName && lastName && email && password) {
      try {
        await register({
          fullName: { firstName, lastName },
          email,
          password,
        }).unwrap();
        setFormError("");
        setFieldErrors([]);
        navigate("/login");
      } catch (err) {
        const apiMessage = err?.data?.message || "Registration failed.";
        const apiFieldErrors = err?.data?.errors || [];
        setFormError(apiMessage);
        setFieldErrors(apiFieldErrors);
      }
    }
  };

  return (
    <AuthLayout
      title="Open your account"
      subtitle="A few details are all we need to get you started."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="firstName"
              className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#555555] dark:text-[#c2c2c2]"
            >
              First name
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8a8a]" />
              <input
                id="firstName"
                type="text"
                autoComplete="given-name"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className={inputClassName}
                placeholder="First name"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="lastName"
              className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#555555] dark:text-[#c2c2c2]"
            >
              Last name
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8a8a]" />
              <input
                id="lastName"
                type="text"
                autoComplete="family-name"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className={inputClassName}
                placeholder="Last name"
              />
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#555555] dark:text-[#c2c2c2]"
          >
            Email address
          </label>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8a8a]" />
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClassName}
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#555555] dark:text-[#c2c2c2]"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8a8a]" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputClassName} pr-12`}
              placeholder="Create a password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute inset-y-0 right-0 flex items-center px-4 text-[#737373] hover:text-black dark:text-[#a3a3a3] dark:hover:text-white"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {(formError || fieldErrors.length > 0) && (
          <div role="alert" className="space-y-1 text-sm text-red-600 dark:text-red-400">
            {formError && <p>{formError}</p>}
            {fieldErrors.map((errObj, idx) => (
              <p key={`${errObj?.field || "error"}-${idx}`}>
                {errObj?.field ? `${errObj.field}: ` : ""}
                {errObj?.msg || "Invalid input"}
              </p>
            ))}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-400 dark:focus:ring-blue-400/20"
        >
          {isLoading ? "Creating account..." : "Create account"}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </button>
      </form>

      <p className="mt-7 text-center text-sm text-[#737373] dark:text-[#a3a3a3]">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-[#111111] underline underline-offset-4 dark:text-white"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Register;
