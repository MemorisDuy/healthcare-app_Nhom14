const Joi = require('joi');

/**
 * Schema validation cho đăng ký user
 */
const registerSchema = Joi.object({
  username: Joi.string()
    .alphanum()
    .min(3)
    .max(30)
    .required()
    .messages({
      'string.alphanum': 'Tên đăng nhập chỉ được chứa chữ cái và số',
      'string.min': 'Tên đăng nhập phải có ít nhất 3 ký tự',
      'string.max': 'Tên đăng nhập không được quá 30 ký tự',
      'any.required': 'Tên đăng nhập là bắt buộc'
    }),
  
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Email không hợp lệ',
      'any.required': 'Email là bắt buộc'
    }),
  
  password: Joi.string()
    .min(6)
    .max(128)
    .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)'))
    .required()
    .messages({
      'string.min': 'Mật khẩu phải có ít nhất 6 ký tự',
      'string.max': 'Mật khẩu không được quá 128 ký tự',
      'string.pattern.base': 'Mật khẩu phải chứa ít nhất 1 chữ thường, 1 chữ hoa và 1 số',
      'any.required': 'Mật khẩu là bắt buộc'
    }),
  
  name: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Tên phải có ít nhất 2 ký tự',
      'string.max': 'Tên không được quá 100 ký tự',
      'any.required': 'Tên là bắt buộc'
    }),
  
  age: Joi.number()
    .integer()
    .min(0)
    .max(150)
    .required()
    .messages({
      'number.base': 'Tuổi phải là số',
      'number.integer': 'Tuổi phải là số nguyên',
      'number.min': 'Tuổi phải lớn hơn hoặc bằng 0',
      'number.max': 'Tuổi không được quá 150',
      'any.required': 'Tuổi là bắt buộc'
    }),
  
  gender: Joi.string()
    .valid('male', 'female', 'other')
    .required()
    .messages({
      'any.only': 'Giới tính phải là male, female hoặc other',
      'any.required': 'Giới tính là bắt buộc'
    }),
  
  address: Joi.string()
    .max(500)
    .allow('')
    .default('')
    .messages({
      'string.max': 'Địa chỉ không được quá 500 ký tự'
    }),
  
  role: Joi.string()
    .valid('patient', 'doctor', 'admin')
    .default('patient')
    .messages({
      'any.only': 'Vai trò phải là patient, doctor hoặc admin'
    })
});

/**
 * Schema validation cho đăng nhập
 */
const loginSchema = Joi.object({
  username: Joi.string()
    .required()
    .messages({
      'any.required': 'Tên đăng nhập là bắt buộc'
    }),
  
  password: Joi.string()
    .required()
    .messages({
      'any.required': 'Mật khẩu là bắt buộc'
    })
});

/**
 * Schema validation cho thông tin bệnh nhân
 */
const patientSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Tên phải có ít nhất 2 ký tự',
      'string.max': 'Tên không được quá 100 ký tự',
      'any.required': 'Tên là bắt buộc'
    }),
  
  age: Joi.number()
    .integer()
    .min(0)
    .max(150)
    .required()
    .messages({
      'number.base': 'Tuổi phải là số',
      'number.integer': 'Tuổi phải là số nguyên',
      'number.min': 'Tuổi phải lớn hơn hoặc bằng 0',
      'number.max': 'Tuổi không được quá 150',
      'any.required': 'Tuổi là bắt buộc'
    }),
  
  gender: Joi.string()
    .valid('male', 'female', 'other')
    .required()
    .messages({
      'any.only': 'Giới tính phải là male, female hoặc other',
      'any.required': 'Giới tính là bắt buộc'
    }),
  
  address: Joi.string()
    .max(500)
    .allow('')
    .messages({
      'string.max': 'Địa chỉ không được quá 500 ký tự'
    })
});

/**
 * Schema validation cho triệu chứng dự đoán bệnh
 */
const predictionSchema = Joi.object({
  symptoms: Joi.string()
    .min(3)
    .max(1000)
    .required()
    .messages({
      'string.min': 'Triệu chứng phải có ít nhất 3 ký tự',
      'string.max': 'Triệu chứng không được quá 1000 ký tự',
      'any.required': 'Triệu chứng là bắt buộc'
    })
});

/**
 * Schema validation cho lịch hẹn
 */
const appointmentSchema = Joi.object({
  patient_id: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'ID bệnh nhân phải là số',
      'number.integer': 'ID bệnh nhân phải là số nguyên',
      'number.positive': 'ID bệnh nhân phải là số dương',
      'any.required': 'ID bệnh nhân là bắt buộc'
    }),
  
  doctor_id: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'ID bác sĩ phải là số',
      'number.integer': 'ID bác sĩ phải là số nguyên',
      'number.positive': 'ID bác sĩ phải là số dương',
      'any.required': 'ID bác sĩ là bắt buộc'
    }),
  
  date_time: Joi.date()
    .greater('now')
    .required()
    .messages({
      'date.base': 'Ngày giờ không hợp lệ',
      'date.greater': 'Ngày giờ phải lớn hơn thời điểm hiện tại',
      'any.required': 'Ngày giờ là bắt buộc'
    }),
  
  status: Joi.string()
    .valid('pending', 'confirmed', 'cancelled')
    .default('pending')
    .messages({
      'any.only': 'Trạng thái phải là pending, confirmed hoặc cancelled'
    })
});

/**
 * Schema validation cho thông tin bác sĩ
 */
const doctorSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Tên bác sĩ phải có ít nhất 2 ký tự',
      'string.max': 'Tên bác sĩ không được quá 100 ký tự',
      'any.required': 'Tên bác sĩ là bắt buộc'
    }),
  
  specialization: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Chuyên khoa phải có ít nhất 2 ký tự',
      'string.max': 'Chuyên khoa không được quá 100 ký tự',
      'any.required': 'Chuyên khoa là bắt buộc'
    }),
  
  contact: Joi.string()
    .pattern(/^[0-9+\-\s()]+$/)
    .min(10)
    .max(20)
    .required()
    .messages({
      'string.pattern.base': 'Số điện thoại không hợp lệ',
      'string.min': 'Số điện thoại phải có ít nhất 10 ký tự',
      'string.max': 'Số điện thoại không được quá 20 ký tự',
      'any.required': 'Số điện thoại là bắt buộc'
    })
});

/**
 * Schema validation cho thông tin bệnh
 */
const diseaseSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Tên bệnh phải có ít nhất 2 ký tự',
      'string.max': 'Tên bệnh không được quá 100 ký tự',
      'any.required': 'Tên bệnh là bắt buộc'
    }),
  
  description: Joi.string()
    .max(2000)
    .allow('')
    .messages({
      'string.max': 'Mô tả không được quá 2000 ký tự'
    }),
  
  icd_code: Joi.string()
    .max(20)
    .allow('')
    .messages({
      'string.max': 'Mã ICD không được quá 20 ký tự'
    }),
  
  treatment: Joi.string()
    .max(2000)
    .allow('')
    .messages({
      'string.max': 'Hướng dẫn điều trị không được quá 2000 ký tự'
    })
});

/**
 * Schema validation cho chat message
 */
const chatSchema = Joi.object({
  query: Joi.string()
    .min(1)
    .max(1000)
    .required()
    .messages({
      'string.min': 'Câu hỏi không được để trống',
      'string.max': 'Câu hỏi không được quá 1000 ký tự',
      'any.required': 'Câu hỏi là bắt buộc'
    })
});

/**
 * Schema validation cho tìm kiếm thuốc
 */
const drugSearchSchema = Joi.object({
  drugName: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Tên thuốc phải có ít nhất 2 ký tự',
      'string.max': 'Tên thuốc không được quá 100 ký tự',
      'any.required': 'Tên thuốc là bắt buộc'
    })
});


/**
 * Schema validation cho cập nhật profile
 */
const updateProfileSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Tên phải có ít nhất 2 ký tự',
      'string.max': 'Tên không được quá 100 ký tự',
      'any.required': 'Tên là bắt buộc'
    }),
  
  age: Joi.number()
    .integer()
    .min(0)
    .max(150)
    .required()
    .messages({
      'number.base': 'Tuổi phải là số',
      'any.required': 'Tuổi là bắt buộc'
    }),
  
  gender: Joi.string()
    .valid('male', 'female', 'other')
    .required()
    .messages({
      'any.only': 'Giới tính phải là male, female hoặc other',
      'any.required': 'Giới tính là bắt buộc'
    }),
  
  address: Joi.string()
    .max(500)
    .allow(''),
  
  email: Joi.string()
    .email()
    .messages({
      'string.email': 'Email không hợp lệ'
    })
});

/**
 * Schema validation cho đổi mật khẩu
 */
const changePasswordSchema = Joi.object({
  currentPassword: Joi.string()
    .required()
    .messages({
      'any.required': 'Mật khẩu hiện tại là bắt buộc'
    }),
  
  newPassword: Joi.string()
    .min(6)
    .max(128)
    .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)'))
    .required()
    .messages({
      'string.min': 'Mật khẩu mới phải có ít nhất 6 ký tự',
      'string.pattern.base': 'Mật khẩu mới phải chứa ít nhất 1 chữ thường, 1 chữ hoa và 1 số',
      'any.required': 'Mật khẩu mới là bắt buộc'
    })
});

/**
 * Schema validation cho tìm kiếm (query param)
 */
const searchSchema = Joi.object({
  q: Joi.string()
    .min(2)
    .required()
    .messages({
      'string.min': 'Từ khóa tìm kiếm phải có ít nhất 2 ký tự',
      'any.required': 'Từ khóa tìm kiếm là bắt buộc'
    }),
  limit: Joi.number()
    .integer()
    .min(1)
    .default(10)
});

/**
 * Schema validation cho TẠO lịch hẹn
 */
const createAppointmentSchema = Joi.object({
  doctorId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'ID bác sĩ phải là số',
      'any.required': 'ID bác sĩ là bắt buộc'
    }),
  
  dateTime: Joi.date()
    .iso() // Phải là chuỗi ISO 8601 (vd: "2025-10-20T10:00:00Z")
    .greater('now')
    .required()
    .messages({
      'date.base': 'Ngày giờ không hợp lệ',
      'date.format': 'Ngày giờ phải theo định dạng ISO (dateTime)',
      'date.greater': 'Ngày giờ phải lớn hơn thời điểm hiện tại',
      'any.required': 'Ngày giờ (dateTime) là bắt buộc'
    }),
    
  notes: Joi.string().allow('').max(1000)
});

/**
 * Schema validation cho ĐỔI LỊCH hẹn
 */
const rescheduleAppointmentSchema = Joi.object({
  dateTime: Joi.date()
    .iso()
    .greater('now')
    .required()
    .messages({
      'date.base': 'Ngày giờ không hợp lệ',
      'date.format': 'Ngày giờ phải theo định dạng ISO (dateTime)',
      'date.greater': 'Ngày giờ phải lớn hơn thời điểm hiện tại',
      'any.required': 'Ngày giờ (dateTime) là bắt buộc'
    }),
  duration: Joi.number().integer().positive() // Optional
});

/**
 * Schema validation cho CẬP NHẬT TRẠNG THÁI hẹn
 */
const updateStatusSchema = Joi.object({
  status: Joi.string()
    .valid('pending', 'confirmed', 'cancelled', 'completed') // (Thêm 'completed' nếu cần)
    .required()
    .messages({
      'any.only': 'Trạng thái không hợp lệ',
      'any.required': 'Trạng thái là bắt buộc'
    }),
  notes: Joi.string().allow('').max(1000)
});

/**
 * Schema validation cho TÌM GIỜ TRỐNG (Query Params)
 */
const availableSlotsSchema = Joi.object({
  doctorId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'ID bác sĩ phải là số',
      'any.required': 'ID bác sĩ là bắt buộc'
    }),
  date: Joi.date()
    .iso() // Yêu cầu dạng 'YYYY-MM-DD'
    .required()
    .messages({
      'date.base': 'Ngày không hợp lệ',
      'date.format': 'Ngày phải theo định dạng YYYY-MM-DD',
      'any.required': 'Ngày là bắt buộc'
    })
});


/**
 * Middleware validation
 * @param {Object} schema - Joi schema
 * @param {string} property - Property cần validate (body, query, params)
 */
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: false  // Không loại bỏ các field không có trong schema
    });

    if (error) {
      const errorMessages = error.details.map(detail => detail.message);
      return res.status(400).json({
        success: false,
        error: 'Dữ liệu không hợp lệ',
        details: errorMessages
      });
    }

    req[property] = value;
    next();
  };
};

/**
 * Validate email format
 * @param {string} email - Email cần validate
 * @returns {boolean} Kết quả validate
 */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate phone number format
 * @param {string} phone - Số điện thoại cần validate
 * @returns {boolean} Kết quả validate
 */
const isValidPhone = (phone) => {
  const phoneRegex = /^[0-9+\-\s()]+$/;
  return phoneRegex.test(phone) && phone.length >= 10 && phone.length <= 20;
};

/**
 * Sanitize input để tránh XSS
 * @param {string} input - Input cần sanitize
 * @returns {string} Input đã được sanitize
 */
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  
  return input
    .replace(/[<>]/g, '') // Loại bỏ < và >
    .replace(/javascript:/gi, '') // Loại bỏ javascript:
    .replace(/on\w+=/gi, '') // Loại bỏ event handlers
    .trim();
};

module.exports = {
  registerSchema,
  loginSchema,
  patientSchema,
  predictionSchema,
  appointmentSchema,
  doctorSchema,
  diseaseSchema,
  chatSchema,
  drugSearchSchema,
  updateProfileSchema,
  changePasswordSchema,
  searchSchema,
  createAppointmentSchema,
  rescheduleAppointmentSchema,
  updateStatusSchema,
  availableSlotsSchema,
  validate,
  isValidEmail,
  isValidPhone,
  sanitizeInput
};