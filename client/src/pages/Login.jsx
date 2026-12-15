import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { useLoginMutation } from "../services/auth.api";

const inputClassName =
  "block w-full rounded-xl border border-[#e1e8f2] bg-[#fafafa] py-3 pl-11 pr-4 text-sm text-[#172338] outline-none transition placeholder:text-[#a3a3a3] focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 dark:border-[#2a3d58] dark:bg-[#0b1728] dark:text-white dark:focus:border-blue-400 dark:focus:ring-blue-400/10";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const navigate = useNavigate();
  const [login, { isLoading, error: apiError }] = useLoginMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (email && password) {
      try {
        await login({
          email,
          password,
        }).unwrap();
        setFormError("");
        navigate("/dashboard");
      } catch (err) {
        const apiMessage =
          err?.data?.message ||
          apiError?.data?.message ||
          "Login failed. Please check your credentials.";
        setFormError(apiMessage);
      }
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue to your secure banking dashboard."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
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
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#555555] dark:text-[#c2c2c2]"
            >
              Password
            </label>
            <a
              href="#"
              className="text-xs font-medium text-[#737373] underline-offset-4 hover:text-black hover:underline dark:text-[#a3a3a3] dark:hover:text-white"
            >
              Forgot password?
            </a>
          </div>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8a8a]" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputClassName} pr-12`}
              placeholder="Enter your password"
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

        {(formError || apiError) && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {formError ||
              apiError?.data?.message ||
              "Login failed. Please check your credentials."}
          </p>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-400 dark:focus:ring-blue-400/20"
        >
          {isLoading ? "Signing in..." : "Sign in"}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </button>
      </form>

      <p className="mt-7 text-center text-sm text-[#737373] dark:text-[#a3a3a3]">
        New to NeuroBank?{" "}
        <Link
          to="/register"
          className="font-semibold text-[#111111] underline underline-offset-4 dark:text-white"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Login;
