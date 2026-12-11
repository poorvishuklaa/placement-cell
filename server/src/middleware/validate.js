import { HttpError } from '../utils/httpError.js';

/**
 * Validates req.body / req.query / req.params with Zod schemas and replaces
 * them with the parsed (typed, trimmed, coerced) values.
 */
export const validate = (schemas) => (req, _res, next) => {
  for (const key of ['body', 'query', 'params']) {
    if (!schemas[key]) continue;
    const result = schemas[key].safeParse(req[key] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      throw new HttpError(400, details[0] ? `${details[0].field || key}: ${details[0].message}` : 'Invalid input', details);
    }
    // Express 5 makes req.query a getter, so store parsed values separately for it
    if (key === 'query') req.validQuery = result.data;
    else req[key] = result.data;
  }
  next();
};
