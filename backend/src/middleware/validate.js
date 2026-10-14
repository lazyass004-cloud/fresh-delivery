import { z } from "zod";

const uuidSchema = z.guid();

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join(", ");
    return res.status(400).json({
      success: false,
      error: message,
    });
  } else {
    req.body = result.data;
  }

  next();
};

export const validateUuid = (paramName) => (req, res, next) => {
  const result = uuidSchema.safeParse(req.params[paramName]);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      error: `${paramName} должен быть валидным UUID`,
    });
  }
  next();
}

