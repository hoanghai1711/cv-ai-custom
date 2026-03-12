/* eslint-disable @typescript-eslint/no-explicit-any */

export type ValidationRule = {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  patternMessage?: string;
  customValidator?: (value: any, formData?: any) => string | undefined;
  email?: boolean;
  phone?: boolean;
  matchField?: string;
  matchFieldName?: string;
  // Thêm thuộc tính displayName để xác định tên hiển thị
  displayName?: string;
};

export type ValidationRules = {
  [key: string]: ValidationRule | ValidationRule[];
};

export type ValidationErrors = {
  [key: string]: string | undefined;
};

export class SuperValidate {
 
  static readonly MAX_LENGTH_255 = 255;
  static readonly MAX_LENGTH_500 = 500;
  static readonly MIN_PASSWORD_LENGTH = 6;
  static readonly MAX_PASSWORD_LENGTH = 50;

  
  static readonly PATTERNS = {
    // improved regex: domain part must end in at least 2 letters (no numeric tld)
    EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 
    PHONE_VN: /^(0|\+84)(3[2-9]|5[6|8|9]|7[0|6-9]|8[1-9]|9[0-9])[0-9]{7}$/,
    URL: /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/,
    PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    NAME: /^[a-zA-ZÀ-ỹ\s]+$/,
    NO_SPECIAL_CHARS: /^[a-zA-Z0-9À-ỹ\s]*$/,
  };

 
  static readonly MESSAGES = {
    REQUIRED: (fieldName: string) => `${this.capitalizeFirstLetter(fieldName)} là bắt buộc`,
    MIN_LENGTH: (fieldName: string, min: number) => 
      `${this.capitalizeFirstLetter(fieldName)} phải có ít nhất ${min} ký tự`,
    MAX_LENGTH: (fieldName: string, max: number) => 
      `${this.capitalizeFirstLetter(fieldName)} không được vượt quá ${max} ký tự`,
    EMAIL_INVALID: "Email không hợp lệ, vui lòng kiểm tra lại",
    PHONE_INVALID: "Số điện thoại không hợp lệ",
    PASSWORD_WEAK: "Mật khẩu phải có ít nhất 1 chữ hoa, 1 chữ thường, 1 số và 1 ký tự đặc biệt",
    PASSWORDS_NOT_MATCH: "Mật khẩu không khớp",
    PATTERN_INVALID: (fieldName: string) => 
      `${this.capitalizeFirstLetter(fieldName)} chứa ký tự không hợp lệ`,
  };

  
  static capitalizeFirstLetter(text: string): string {
    if (!text) return '';
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }

  static getDisplayName(fieldKey: string, rule?: ValidationRule): string {
    if (rule?.displayName) {
      return rule.displayName;
    }
    
    const displayNameMap: Record<string, string> = {
      'email': 'Email',
      'password': 'Mật khẩu',
      'confirmPassword': 'Xác nhận mật khẩu',
      'name': 'Họ và tên',
      'phone': 'Số điện thoại',
      'birthDate': 'Ngày sinh',
      'address': 'Địa chỉ',
      'companyName': 'Tên công ty',
      'companyPhone': 'Số điện thoại công ty',
      'companyAddress': 'Địa chỉ công ty',
      'companyWebsite': 'Website công ty',
    };
    
    return displayNameMap[fieldKey] || this.capitalizeFirstLetter(fieldKey);
  }

  // ==================== CÁC HÀM VALIDATE CƠ BẢN ====================

  /**
   * Validate trường bắt buộc
   */
  static validateRequired(value: any, fieldName: string): string | undefined {
    if (value === undefined || value === null || value === '') {
      return this.MESSAGES.REQUIRED(fieldName);
    }
    
    if (typeof value === 'string' && value.trim() === '') {
      return this.MESSAGES.REQUIRED(fieldName);
    }
    
    return undefined;
  }

  
  static validateMinLength(value: string, min: number, fieldName: string): string | undefined {
    if (value && value.length < min) {
      return this.MESSAGES.MIN_LENGTH(fieldName, min);
    }
    return undefined;
  }

  
  static validateMaxLength(value: string, max: number, fieldName: string): string | undefined {
    if (value && value.length > max) {
      return this.MESSAGES.MAX_LENGTH(fieldName, max);
    }
    return undefined;
  }

  
  static validateEmail(value: string): string | undefined {
    if (value && !this.PATTERNS.EMAIL.test(value)) {
      return this.MESSAGES.EMAIL_INVALID;
    }
    return undefined;
  }

  /**
   * Validate định dạng số điện thoại Việt Nam
   */
  static validatePhone(value: string): string | undefined {
    if (value && !this.PATTERNS.PHONE_VN.test(value)) {
      return this.MESSAGES.PHONE_INVALID;
    }
    return undefined;
  }

  /**
   * Validate định dạng URL
   */
  static validateUrl(value: string): string | undefined {
    if (value && !this.PATTERNS.URL.test(value)) {
      return "URL không hợp lệ";
    }
    return undefined;
  }

 
  static validatePattern(
    value: string, 
    pattern: RegExp, 
    fieldName: string,
    customMessage?: string
  ): string | undefined {
    if (value && !pattern.test(value)) {
      return customMessage || this.MESSAGES.PATTERN_INVALID(fieldName);
    }
    return undefined;
  }

  /**
   * Validate mật khẩu mạnh
   */
  static validateStrongPassword(value: string): string | undefined {
    if (value && !this.PATTERNS.PASSWORD.test(value)) {
      return this.MESSAGES.PASSWORD_WEAK;
    }
    return undefined;
  }

  /**
   * Validate khớp mật khẩu
   */
  static validatePasswordMatch(
    password: string, 
    confirmPassword: string, 
 
  ): string | undefined {
    if (password !== confirmPassword) {
      return this.MESSAGES.PASSWORDS_NOT_MATCH;
    }
    return undefined;
  }

  /**
   * Validate ngày sinh (không ở tương lai)
   */
  static validateBirthDate(value: string): string | undefined {
    if (!value) return undefined;
    
    const today = new Date();
    const birthDate = new Date(value);
    
    if (birthDate > today) {
      return "Ngày sinh không phù hợp";
    }
    
    // Kiểm tra tuổi tối thiểu (15 tuổi as per requirements)
    const minAge = 15;
    const minBirthDate = new Date();
    minBirthDate.setFullYear(today.getFullYear() - minAge);
    
    if (birthDate > minBirthDate) {
      return `Bạn phải đủ ${minAge} tuổi để đăng ký`;
    }
    
    return undefined;
  }

  
  static validateField(
    fieldKey: string, // Sử dụng fieldKey thay vì fieldName
    value: any,
    rules: ValidationRule | ValidationRule[],
    formData?: any
  ): string | undefined {
    const rulesArray = Array.isArray(rules) ? rules : [rules];
    
    for (const rule of rulesArray) {
      // Lấy display name từ rule hoặc từ fieldKey
      const displayName = this.getDisplayName(fieldKey, rule);
      
      // 1. Validate required
      if (rule.required) {
        const requiredError = this.validateRequired(value, displayName);
        if (requiredError) return requiredError;
      }

      // Chỉ validate các rule khác nếu có giá trị (trừ required)
      if (value !== undefined && value !== null && value !== '') {
        // 2. Validate minLength
        if (rule.minLength && typeof value === 'string') {
          const minError = this.validateMinLength(value, rule.minLength, displayName);
          if (minError) return minError;
        }

        // 3. Validate maxLength
        if (rule.maxLength && typeof value === 'string') {
          const maxError = this.validateMaxLength(value, rule.maxLength, displayName);
          if (maxError) return maxError;
        }

        // 4. Validate email
        if (rule.email && typeof value === 'string') {
          const emailError = this.validateEmail(value);
          if (emailError) return emailError;
          
          // Auto validate maxLength 255 cho email
          const emailMaxError = this.validateMaxLength(value, this.MAX_LENGTH_255, displayName);
          if (emailMaxError) return emailMaxError;
        }

        // 5. Validate phone
        if (rule.phone && typeof value === 'string') {
          const phoneError = this.validatePhone(value);
          if (phoneError) return phoneError;
        }

        // 6. Validate pattern
        if (rule.pattern && typeof value === 'string') {
          const patternError = this.validatePattern(
            value, 
            rule.pattern, 
            displayName, 
            rule.patternMessage
          );
          if (patternError) return patternError;
        }

        // 7. Validate match field
        if (rule.matchField && formData && typeof value === 'string') {
          const matchFieldValue = formData[rule.matchField];
          const matchFieldDisplayName = this.getDisplayName(rule.matchField);
          
          if (value !== matchFieldValue) {
            const fieldToMatch = rule.matchFieldName || matchFieldDisplayName;
            return `${displayName} phải khớp với ${fieldToMatch}`;
          }
        }

       
        if (rule.customValidator) {
          const customError = rule.customValidator(value, formData);
          if (customError) return customError;
        }
      }
    }
    
    return undefined;
  }

  
  static validateForm(
    formData: any,
    rules: ValidationRules
  ): ValidationErrors {
    const errors: ValidationErrors = {};
    
    for (const [fieldKey, fieldRules] of Object.entries(rules)) {
      const value = formData[fieldKey];
      const error = this.validateField(fieldKey, value, fieldRules, formData);
      
      if (error) {
        errors[fieldKey] = error;
      }
    }
    
    return errors;
  }


  static hasErrors(errors: ValidationErrors): boolean {
    return Object.values(errors).some(error => error !== undefined);
  }

  
  static getFirstErrorField(errors: ValidationErrors): string | undefined {
    return Object.keys(errors).find(fieldName => errors[fieldName]);
  }

  

  
  static get LOGIN_SCHEMA(): ValidationRules {
    return {
      email: {
        required: true,
        email: true,
        maxLength: this.MAX_LENGTH_255,
        displayName: 'Email' 
      },
      password: {
        required: true,
        minLength: this.MIN_PASSWORD_LENGTH,
        maxLength: this.MAX_PASSWORD_LENGTH,
        displayName: 'Mật khẩu' 
      }
    };
  }

  
  static get CANDIDATE_REGISTER_SCHEMA(): ValidationRules {
    return {
      name: {
        required: true,
        maxLength: this.MAX_LENGTH_255,
        pattern: this.PATTERNS.NAME,
        patternMessage: "Tên chỉ được chứa chữ cái và khoảng trắng",
        displayName: 'Họ và tên'
      },
      email: {
        required: true,
        email: true,
        maxLength: this.MAX_LENGTH_255,
        displayName: 'Email'
      },
      password: {
        required: true,
        minLength: this.MIN_PASSWORD_LENGTH,
        maxLength: this.MAX_PASSWORD_LENGTH,
        pattern: this.PATTERNS.PASSWORD,
        patternMessage: this.MESSAGES.PASSWORD_WEAK,
        displayName: 'Mật khẩu'
      },
      confirmPassword: {
        required: true,
        matchField: 'password',
        matchFieldName: 'Mật khẩu',
        displayName: 'Xác nhận mật khẩu'
      },
      phone: {
        required: true,
        phone: true,
        displayName: 'Số điện thoại'
      },
      birthDate: {
        required: true,
        customValidator: this.validateBirthDate,
        displayName: 'Ngày sinh'
      },
      address: {
        required: true,
        maxLength: this.MAX_LENGTH_500,
        displayName: 'Địa chỉ'
      }
    };
  }

  
  static get EMPLOYER_REGISTER_SCHEMA(): ValidationRules {
    return {
      name: {
        required: true,
        maxLength: this.MAX_LENGTH_255,
        displayName: 'Họ và tên'
      },
      email: {
        required: true,
        email: true,
        maxLength: this.MAX_LENGTH_255,
        displayName: 'Email'
      },
      password: {
        required: true,
        minLength: this.MIN_PASSWORD_LENGTH,
        maxLength: this.MAX_PASSWORD_LENGTH,
        displayName: 'Mật khẩu'
      },
      confirmPassword: {
        required: true,
        matchField: 'password',
        matchFieldName: 'Mật khẩu',
        displayName: 'Xác nhận mật khẩu'
      },
      companyName: {
        required: true,
        maxLength: this.MAX_LENGTH_255,
        displayName: 'Tên công ty'
      },
      companyPhone: {
        required: true,
        phone: true,
        displayName: 'Số điện thoại công ty'
      },
      companyAddress: {
        required: true,
        maxLength: this.MAX_LENGTH_500,
        displayName: 'Địa chỉ công ty'
      },
      
    };
  }
}