/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../../layouts/AuthLayout";
import { authApi } from "../../api/auth";
import type { RegisterData } from "../../api/auth";
import { SuperValidate, type ValidationErrors } from '../../Utils/SuperValidate';
import { useToastContext } from "../../components/contexts/ToastContext";
import Icon from '@mdi/react';
import { mdiAccount, mdiOfficeBuilding } from '@mdi/js';

export default function Register() {
  const navigate = useNavigate();
  const toast = useToastContext();

  const [userType, setUserType] = useState<"candidate" | "recruitment">("candidate");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    // Candidate fields
    phone: "",
    birthday: "",
    gender: "",
    address: "",
    // Recruitment fields
    company_name: "",
    company_website: "",
    company_address: "",
    company_description: "",
    // Terms
    agreeTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Get validation schema based on user type
  const getValidationSchema = () => {
    const baseSchema = {
      name: {
        required: true,
        maxLength: SuperValidate.MAX_LENGTH_255,
        pattern: SuperValidate.PATTERNS.NAME,
        patternMessage: "Tên chỉ được chứa chữ cái và khoảng trắng",
        displayName: 'Họ và tên'
      },
      email: {
        required: true,
        email: true,
        maxLength: SuperValidate.MAX_LENGTH_255,
        displayName: 'Email'
      },
      password: {
        required: true,
        minLength: SuperValidate.MIN_PASSWORD_LENGTH,
        maxLength: SuperValidate.MAX_PASSWORD_LENGTH,
        displayName: 'Mật khẩu'
      },
      confirmPassword: {
        required: true,
        matchField: 'password',
        matchFieldName: 'Mật khẩu',
        displayName: 'Xác nhận mật khẩu'
      },
      agreeTerms: {
        required: true,
        customValidator: (value: any) => {
          if (!value) return "Bạn phải đồng ý với Điều khoản dịch vụ và Chính sách bảo mật";
          return undefined;
        }
      }
    };

    if (userType === "candidate") {
      return {
        ...baseSchema,
        phone: {
          required: true,
          phone: true,
          maxLength: 20,
          displayName: 'Số điện thoại'
        },
        birthday: {
          required: true,
          customValidator: (value: string) => {
            if (!value) return undefined;
            return SuperValidate.validateBirthDate(value);
          },
          displayName: 'Ngày sinh'
        },
        address: {
          required: true,
          maxLength: SuperValidate.MAX_LENGTH_500,
          displayName: 'Địa chỉ'
        }
      };
    } else {
      return {
        ...baseSchema,
        company_name: {
          required: true,
          maxLength: SuperValidate.MAX_LENGTH_255,
          displayName: 'Tên công ty'
        },
        company_website: {
          customValidator: (value: string) => {
            if (!value) return undefined;
            return SuperValidate.validateUrl(value);
          },
          displayName: 'Website công ty'
        },
        company_address: {
          required: true,
          maxLength: SuperValidate.MAX_LENGTH_500,
          displayName: 'Địa chỉ công ty'
        },
        company_description: {
          maxLength: 2000,
          displayName: 'Mô tả công ty'
        },
        phone: {
          phone: true,
          displayName: 'Số điện thoại công ty'
        }
      };
    }
  };

  // Validate single field
  const validateField = (name: string, value: any): string | undefined => {
    const schema = getValidationSchema();
    const rule = schema[name as keyof typeof schema];
    
    if (!rule) return undefined;
    
    return SuperValidate.validateField(name, value, rule, formData);
  };

  // Validate entire form
  const validateForm = (): ValidationErrors => {
    const schema = getValidationSchema();
    return SuperValidate.validateForm(formData, schema);
  };

  // Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }));

    // Clear error when user starts typing if field has been touched
    if (touched[name]) {
      const error = validateField(name, type === 'checkbox' ? (e.target as HTMLInputElement).checked : value);
      setErrors(prev => ({ ...prev, [name]: error }));
    }
  };

  // Handle input blur
  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name } = e.target;
    
    if (name !== "rememberMe") {
      // Mark field as touched
      setTouched(prev => ({ ...prev, [name]: true }));
      
      // Validate the field
      const value = formData[name as keyof typeof formData];
      const error = validateField(name, value);
      setErrors(prev => ({ ...prev, [name]: error }));
    }
  };

  // Handle form submit
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});

    // Mark all fields as touched
    const allFields = Object.keys(formData);
    const newTouched: Record<string, boolean> = {};
    allFields.forEach(field => {
      newTouched[field] = true;
    });
    setTouched(newTouched);

    // Validate form using SuperValidate
    const validationErrors = validateForm();
    if (SuperValidate.hasErrors(validationErrors)) {
      setErrors(validationErrors);
      
      // Focus on first error field
      const firstErrorField = SuperValidate.getFirstErrorField(validationErrors);
      if (firstErrorField) {
        const element = document.getElementById(firstErrorField);
        if (element) {
          element.focus();
        }
      }
      
      return;
    }

    setIsLoading(true);

    // Prepare data for API
    const apiData: RegisterData = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      password: formData.password,
      confirmPassword: formData.confirmPassword,
      is_admin: userType === "recruitment" ? 1 : 0,
    };

    // Add optional fields based on user type
    if (userType === "candidate") {
      apiData.phone = formData.phone.trim() || undefined;
      apiData.birthday = formData.birthday || undefined;
      apiData.gender = formData.gender || undefined;
      apiData.address = formData.address.trim() || undefined;
    } else {
      apiData.company_name = formData.company_name.trim();
      apiData.company_website = formData.company_website.trim() || undefined;
      apiData.company_address = formData.company_address.trim();
      apiData.company_description = formData.company_description.trim() || undefined;
      apiData.phone = formData.phone.trim() || undefined;
    }

    try {
      // Call API
      const response = await authApi.register(apiData);
      
      if (response.success) {
        // Registration successful - sử dụng toast thay vì state message
        toast.success("Đăng ký thành công! Vui lòng đăng nhập.");
        
        // Reset form
        setFormData({
          name: "",
          email: "",
          password: "",
          confirmPassword: "",
          phone: "",
          birthday: "",
          gender: "",
          address: "",
          company_name: "",
          company_website: "",
          company_address: "",
          company_description: "",
          agreeTerms: false,
        });
        
        // Reset touched state
        setTouched({});
        
        // Chuyển hướng đến trang đăng nhập sau 2 giây
        setTimeout(() => {
          navigate("/login");
        }, 2000);
       
      } else {
        // API returned error
        if (response.errors && typeof response.errors === 'object') {
          // Handle field-specific errors from Laravel validation
          const apiErrors: ValidationErrors = {};
          Object.entries(response.errors).forEach(([key, messages]) => {
            if (Array.isArray(messages) && messages.length > 0) {
              apiErrors[key] = messages[0];
            }
          });
          setErrors(apiErrors);
          
          // Hiển thị thông báo lỗi chung bằng toast nếu có
          if (response.message) {
            toast.error(response.message);
          }
        } else {
          // Hiển thị lỗi chung bằng toast
          toast.error(response.message || "Đăng ký thất bại. Vui lòng thử lại sau.");
        }
      }
    } catch (err) {
      console.error("Registration error:", err);
      toast.error("Lỗi kết nối đến server. Vui lòng thử lại sau.");
    } finally {
      setIsLoading(false);
    }
  };

  // Clear remembered login data khi vào trang register (tương tự login)
  useEffect(() => {
    localStorage.removeItem("rememberMe");
    localStorage.removeItem("rememberedEmail");
  }, []);

  return (
    <AuthLayout>
      <div className="auth-card">
        {/* Header */}
        <div className="auth-header">
          <h1>Tạo tài khoản mới</h1>
          <p className="subtitle">Chọn loại tài khoản và điền thông tin</p>
        </div>

        {/* Role Selector */}
        <div className="role-selector-container">
          <p className="role-selector-label">Chọn loại tài khoản và điền thông tin</p>
          
          <div className="role-cards">
            {/* Card Ứng viên */}
            <div 
              className={`role-card ${userType === "candidate" ? "active" : ""}`}
              onClick={() => setUserType("candidate")}
            >
              <div className="role-icon">
                <Icon path={mdiAccount} size={1.5} color="#0f766e" />
              </div>
              <h3 className="role-title">Ứng viên</h3>
              <p className="role-desc">Tìm việc làm, ứng tuyển</p>
            </div>

            {/* Card Nhà tuyển dụng */}
            <div 
              className={`role-card ${userType === "recruitment" ? "active" : ""}`}
              onClick={() => setUserType("recruitment")}
            >
              <div className="role-icon">
                <Icon path={mdiOfficeBuilding} size={1.5} color="#0f766e" />
              </div>
              <h3 className="role-title">Nhà tuyển dụng</h3>
              <p className="role-desc">Đăng tin, tìm ứng viên</p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {/* Common Information */}
          <div className="form-section">
            <h2 className="form-section-title">Thông tin chung</h2>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="name">
                  Họ và tên <span className="required">*</span>
                </label>
                <input 
                  id="name"
                  name="name"
                  type="text" 
                  placeholder="Nhập họ và tên đầy đủ"
                  value={formData.name}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={errors.name ? "error" : ""}
                  maxLength={SuperValidate.MAX_LENGTH_255}
                />
                {errors.name && <span className="error-text">{errors.name}</span>}
              </div>
              
              <div className="form-group">
                <label htmlFor="email">
                  Email <span className="required">*</span>
                </label>
                <input 
                  id="email"
                  name="email"
                  type="email" 
                  placeholder="Nhập email"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={errors.email ? "error" : ""}
                  maxLength={SuperValidate.MAX_LENGTH_255}
                />
                {errors.email && <span className="error-text">{errors.email}</span>}
              </div>
              
              <div className="form-group password-group">
                <label htmlFor="password">
                  Mật khẩu <span className="required">*</span>
                </label>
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
                    maxLength={SuperValidate.MAX_PASSWORD_LENGTH}
                  />
                  <span className="password-toggle" onClick={() => setShowPassword(s => !s)}>
                    <i className={showPassword ? "bi bi-eye-slash" : "bi bi-eye"} />
                  </span>
                </div>
                {errors.password && <span className="error-text">{errors.password}</span>}
              </div>
              
              <div className="form-group password-group">
                <label htmlFor="confirmPassword">
                  Xác nhận mật khẩu <span className="required">*</span>
                </label>
                <div className="password-wrapper">
                  <input 
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirm ? "text" : "password"} 
                    placeholder="Nhập lại mật khẩu"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={errors.confirmPassword ? "error" : ""}
                    maxLength={SuperValidate.MAX_PASSWORD_LENGTH}
                  />
                  <span className="password-toggle" onClick={() => setShowConfirm(s => !s)}>
                    <i className={showConfirm ? "bi bi-eye-slash" : "bi bi-eye"} />
                  </span>
                </div>
                {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
              </div>
            </div>
          </div>

          {/* Dynamic Section */}
          <div className="form-section">
            <h2 className="form-section-title">
              {userType === "candidate" ? "Thông tin ứng viên" : "Thông tin công ty"}
            </h2>
            <div className="form-grid">
              {userType === "candidate" ? (
                <>
                  <div className="form-group">
                    <label htmlFor="phone">Số điện thoại</label>
                    <input 
                      id="phone"
                      name="phone"
                      type="tel" 
                      placeholder="Số điện thoại"
                      value={formData.phone}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={errors.phone ? "error" : ""}
                    />
                    {errors.phone && <span className="error-text">{errors.phone}</span>}
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="birthday">Ngày sinh</label>
                    <input 
                      id="birthday"
                      name="birthday"
                      type="date" 
                      value={formData.birthday}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={errors.birthday ? "error" : ""}
                      max={new Date(new Date().setFullYear(new Date().getFullYear() - 15)).toISOString().split('T')[0]}
                      min="1900-01-01"
                    />
                    {errors.birthday && <span className="error-text">{errors.birthday}</span>}
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="gender">Giới tính</label>
                    <select 
                      id="gender"
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      onBlur={handleBlur}
                    >
                      <option value="">Chọn giới tính</option>
                      <option value="0">Nam</option>
                      <option value="1">Nữ</option>
                      <option value="2">Khác</option>
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="address">Địa chỉ</label>
                    <input 
                      id="address"
                      name="address"
                      type="text" 
                      placeholder="Nhập địa chỉ của bạn"
                      value={formData.address}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={errors.address ? "error" : ""}
                      maxLength={SuperValidate.MAX_LENGTH_500}
                    />
                    {errors.address && <span className="error-text">{errors.address}</span>}
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label htmlFor="company_name">
                      Tên công ty <span className="required">*</span>
                    </label>
                    <input 
                      id="company_name"
                      name="company_name"
                      type="text" 
                      placeholder="Nhập tên công ty của bạn"
                      value={formData.company_name}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={errors.company_name ? "error" : ""}
                      maxLength={SuperValidate.MAX_LENGTH_255}
                    />
                    {errors.company_name && <span className="error-text">{errors.company_name}</span>}
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="company_website">Website công ty</label>
                    <input 
                      id="company_website"
                      name="company_website"
                      type="url" 
                      placeholder="https://example.com"
                      value={formData.company_website}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={errors.company_website ? "error" : ""}
                    />
                    {errors.company_website && <span className="error-text">{errors.company_website}</span>}
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="phone">Số điện thoại công ty</label>
                    <input 
                      id="phone"
                      name="phone"
                      type="tel" 
                      placeholder="Nhập số điện thoại"
                      value={formData.phone}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={errors.phone ? "error" : ""}
                    />
                    {errors.phone && <span className="error-text">{errors.phone}</span>}
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="company_address">
                      Địa chỉ công ty <span className="required">*</span>
                    </label>
                    <input 
                      id="company_address"
                      name="company_address"
                      type="text" 
                      placeholder="Nhập địa chỉ công ty"
                      value={formData.company_address}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={errors.company_address ? "error" : ""}
                      maxLength={SuperValidate.MAX_LENGTH_500}
                    />
                    {errors.company_address && <span className="error-text">{errors.company_address}</span>}
                  </div>
                  
                  <div className="form-group full-width">
                    <label htmlFor="company_description">Mô tả công ty</label>
                    <textarea 
                      id="company_description"
                      name="company_description"
                      placeholder="Nhập mô tả về công ty, lĩnh vực kinh doanh..." 
                      rows={3}
                      value={formData.company_description}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={errors.company_description ? "error" : ""}
                      maxLength={2000}
                    />
                    {errors.company_description && <span className="error-text">{errors.company_description}</span>}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Terms and Conditions */}
          <div className="terms-section">
            <div className="terms-container">
              <input
                type="checkbox"
                id="agreeTerms"
                name="agreeTerms"
                checked={formData.agreeTerms}
                onChange={handleChange}
                onBlur={handleBlur}
              />
              <label htmlFor="agreeTerms" className="terms-text">
                Tôi đã đọc và đồng ý với{' '}
                <a href="#">Điều khoản dịch vụ</a> và{' '}
                <a href="#">Chính sách bảo mật</a>
              </label>
            </div>
            {errors.agreeTerms && <span className="error-text terms-error">{errors.agreeTerms}</span>}
          </div>

          {/* Submit Button */}
          <button 
            type="submit" 
            className="submit-btn"
            disabled={isLoading}
          >
            {isLoading ? "⏳ Đang xử lý..." : `Đăng ký ${userType === "candidate" ? "ứng viên" : "nhà tuyển dụng"}`}
          </button>

          {/* Login Link */}
          <div className="auth-footer">
            <p>Đã có tài khoản? <a href="/login">Đăng nhập ngay</a></p>
          </div>
        </form>
      </div>
    </AuthLayout>
  );
}