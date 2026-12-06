import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../components/common/ToastContext";
import logo from "../../assets/logo.webp";

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { show } = useToast();

  const asAdmin = location.pathname.startsWith("/admin/login");

  const onSubmit = async (values) => {
    try {
      const user = await login({ ...values, asAdmin });
      show("success", "Berhasil masuk");
      if (user.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/user/paket");
      }
    } catch (e) {
      show("error", e.response?.data?.message || "Gagal login");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 py-10">
      <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-slate-100 p-6">
        <div className="flex flex-col items-center mb-4">
          <div className="w-14 h-14 rounded-full overflow-hidden border border-slate-100 mb-2 bg-slate-50 flex items-center justify-center">
            <img
              src={logo}
              alt="CardioDemy"
              className="w-full h-full object-contain"
            />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary-600">
            CardioDemy
          </p>
        </div>
        <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 mb-1 text-center">
          {asAdmin ? "Login Admin" : "Login User"}
        </h1>
        <p className="text-sm text-slate-500 mb-5 text-center">
          Masuk ke sistem informasi bimbel CardioDemy.
        </p>
        <form className="space-y-4 text-sm" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Email
            </label>
            <input
              type="email"
              className="w-full px-3 py-2 rounded border border-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
              {...register("email", { required: "Email wajib diisi" })}
            />
            {errors.email && (
              <p className="text-[11px] text-red-500 mt-1">
                {errors.email.message}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                className="w-full px-3 py-2 pr-10 rounded border border-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
                {...register("password", { required: "Password wajib diisi" })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 focus:outline-none"
                aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-[11px] text-red-500 mt-1">
                {errors.password.message}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full px-4 py-2 rounded bg-primary-600 text-white text-sm hover:bg-primary-700 disabled:opacity-60"
          >
            {isSubmitting ? "Memproses..." : "Masuk"}
          </button>
        </form>
        <div className="mt-4 text-center">
          <Link
            to="/"
            className="text-xs text-primary-600 hover:text-primary-700 underline-offset-2 hover:underline"
          >
            ← Kembali ke website
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;

