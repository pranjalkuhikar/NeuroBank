import { body, validationResult } from "express-validator";

// handle errors
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: "Validation failed",
      errors: errors.array().map((err) => ({
        field: err.path,
        msg: err.msg,
      })),
    });
  }

  next();
};

// register validation
export const registerValidator = [
  body("fullName.firstName")
    .trim()
    .notEmpty()
    .withMessage("First name is required"),

  body("fullName.lastName")
    .trim()
    .notEmpty()
    .withMessage("Last name is required"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Valid email is required")
    .normalizeEmail(),

  body("password")
    .trim()
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long"),

  handleValidationErrors,
];

// login validation
export const loginValidator = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Valid email is required")
    .normalizeEmail(),

  body("password")
    .trim()
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long"),

  handleValidationErrors,
];

export const setupPinValidator = [
  body("pin")
    .customSanitizer((value) => String(value ?? "").trim())
    .matches(/^\d{4}$/)
    .withMessage("Transaction PIN must be exactly 4 digits"),

  body("currentPin")
    .optional({ values: "falsy" })
    .customSanitizer((value) => String(value ?? "").trim())
    .matches(/^\d{4}$/)
    .withMessage("Current PIN must be exactly 4 digits"),

  handleValidationErrors,
];

export const pinValidator = [
  body("pin")
    .customSanitizer((value) => String(value ?? "").trim())
    .matches(/^\d{4}$/)
    .withMessage("Transaction PIN must be exactly 4 digits"),

  handleValidationErrors,
];
