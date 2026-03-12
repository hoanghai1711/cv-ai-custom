  import { useEffect, useState } from "react";
  import type { FormEvent } from "react";
  import { useNavigate } from "react-router-dom";
  
  import AuthLayout from "../../layouts/AuthLayout";
  import { authApi } from "../../api/auth";
  import { SuperValidate, type ValidationErrors } from "../../Utils/SuperValidate";
  import { useToastContext } from "../../components/contexts/ToastContext";
  import "../../../css/auth.css";
  

  interface User {
    id: string;
    email: string;
    name: string;
    is_admin: number;
  }
  
  export default function Login() {
    const navigate = useNavigate();
    const toast = useToastContext();
  
    const [isLoading, setIsLoading] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
  
    const [formData, setFormData] = useState({
      email: "",
      password: "",
    });
  
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [touched, setTouched] = useState({
      email: false,
      password: false,
    });

  // simple field-level validator used throughout the form
  const validateField = (name: string, value: string) => {
    if (name === "email") {
      return SuperValidate.validateField("Email", value, {
        required: true,
        email: true,
        maxLength: SuperValidate.MAX_LENGTH_255,
      });
    }

    if (name === "password") {
      return SuperValidate.validateField("Mật khẩu", value, {
        required: true,
        minLength: SuperValidate.MIN_PASSWORD_LENGTH,
        maxLength: SuperValidate.MAX_PASSWORD_LENGTH,
      });
    }
  };

  const validateForm = () =>
    SuperValidate.validateForm(formData, SuperValidate.LOGIN_SCHEMA);

  // input change handler
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, checked } = e.target;

    if (name === "rememberMe") {
      setRememberMe(checked);
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));

    if (touched[name as keyof typeof touched]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, value),
      }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      const { name } = e.target;
  
      setTouched((prev) => ({ ...prev, [name]: true }));
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, formData[name as keyof typeof formData]),
      }));
    };
  
    const handleSubmit = async (e: FormEvent) => {
      e.preventDefault();
  
      setTouched({ email: true, password: true });
  
      const validationErrors = validateForm();
      if (Object.keys(validationErrors).length) {
        setErrors(validationErrors);
        document.getElementById(Object.keys(validationErrors)[0])?.focus();
        return;
      }
  
      setIsLoading(true);
  
      try {
        const res = await authApi.login(
          formData.email.trim(),
          formData.password
        );

        if (!res.success || !res.access_token || !res.user) {
          toast.error("Đăng nhập thất bại");
          return;
        }

        toast.success("Đăng nhập thành công");

        localStorage.setItem("access_token", res.access_token);
        localStorage.setItem("user", JSON.stringify(res.user as User));

        setTimeout(() => {
          const user = res.user as User;
          let redirect = "/candidate/dashboard";
          if (user.is_admin === 1) redirect = "/recruitment/dashboard";
          else if (user.is_admin === 2) redirect = "/admin/dashboard";
          navigate(redirect, { replace: true });
        }, 800);
  
        if (rememberMe) {
          localStorage.setItem("rememberMe", "true");
          localStorage.setItem("rememberedEmail", formData.email.trim());
        } else {
          localStorage.removeItem("rememberMe");
          localStorage.removeItem("rememberedEmail");
        }
      } catch {
    toast.error("Email hoặc mật khẩu không chính xác");
  } finally {
        setIsLoading(false);
      }
    };
  
    useEffect(() => {
      const remembered = localStorage.getItem("rememberMe");
      const rememberedEmail = localStorage.getItem("rememberedEmail");
  
      if (remembered === "true" && rememberedEmail) {
        setFormData((p) => ({ ...p, email: rememberedEmail }));
        setRememberMe(true);
      }
    }, []);
  
    return (
      <AuthLayout>
        <div className="auth-card">
          <div className="auth-header">
            <h1>Đăng nhập</h1>
            <p className="subtitle">Vui lòng nhập thông tin tài khoản</p>
          </div>
  
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label>Email *</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="Nhập email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                className={errors.email ? "error" : ""}
              />
              {errors.email && (
                <span className="error-text">{errors.email}</span>
              )}
            </div>
  
            <div className="form-group password-group">
              <label>Mật khẩu *</label>
              <div className="password-wrapper">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Nhập mật khẩu"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={errors.password ? "error" : ""}
                />
                <span
                  className="password-toggle"
                  onClick={() => setShowPassword(s => !s)}
                >
                  <i className={showPassword ? "bi bi-eye-slash" : "bi bi-eye"} />
                </span>
              </div>
              {errors.password && (
                <span className="error-text">{errors.password}</span>
              )}
            </div>
  
            <div className="form-actions">
              <label className="remember-label">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={rememberMe}
                  onChange={handleChange}
                />
                <span>Nhớ đăng nhập</span>
              </label>
  
              <a href="/forgot-password" className="forgot-link">
                Quên mật khẩu?
              </a>
            </div>
  
            <button
              type="submit"
              className="submit-btn"
              disabled={isLoading}
            >
              {isLoading ? "Đang đăng nhập..." : "Đăng nhập"}
            </button>
          </form>
  
          {/* Social login buttons */}
          <div className="social-login">
            <button type="button" className="social-btn google">
              <i className="bi bi-google" /> Đăng nhập với Google
            </button>
            <button type="button" className="social-btn github">
              <i className="bi bi-github" /> Đăng nhập với GitHub
            </button>
          </div>

          <div className="auth-footer">
            Chưa có tài khoản?
            <a href="/register">Đăng ký</a>
          </div>
        </div>
      </AuthLayout>
    );
  }
