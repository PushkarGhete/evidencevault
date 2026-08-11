import ApiError from '../utils/ApiError.js';

/**
 * Validates `req[source]` against a Zod schema. On success, replaces
 * `req[source]` with the parsed (and coerced/trimmed) data. On failure,
 * forwards a 400 ApiError with field-level details — never lets malformed
 * input reach a controller or service.
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(ApiError.badRequest('Validation failed', details));
    }
    req[source] = result.data;
    next();
  };
}
