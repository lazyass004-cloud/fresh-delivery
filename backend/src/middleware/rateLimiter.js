import { rateLimit } from "express-rate-limit";

const commonOptions = {
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
};

export const loginLimiter = rateLimit({
  ...commonOptions,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    error: "Слишком много попыток входа, попробуйте позже",
  },
});

export const registerLimiter = rateLimit({
  ...commonOptions,
  message: {
    success: false,
    error: "Слишком много попыток регистраций, попробуйте позже",
  },
});
