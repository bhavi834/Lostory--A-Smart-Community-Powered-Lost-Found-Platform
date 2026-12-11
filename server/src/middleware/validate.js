import { AppError } from '../utils/AppError.js';

const PARTS = ['params', 'query', 'body'];

// Query strings from HTML forms often carry empty values (`?type=`); treat them as absent.
function withoutEmptyStrings(query) {
  return Object.fromEntries(Object.entries(query).filter(([, value]) => value !== ''));
}

/**
 * Validates request parts against Zod schemas: validate({ params, query, body }).
 * Parsed (coerced, stripped) values are exposed on req.validated.
 */
export function validate(schemas) {
  return (req, res, next) => {
    const validated = {};
    const details = [];

    for (const part of PARTS) {
      if (!schemas[part]) continue;
      const input = part === 'query' ? withoutEmptyStrings(req.query) : (req[part] ?? {});
      const result = schemas[part].safeParse(input);

      if (result.success) {
        validated[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          const path = part === 'body' ? issue.path : [part, ...issue.path];
          details.push({ path: path.join('.'), message: issue.message });
        }
      }
    }

    if (details.length > 0) {
      throw AppError.validation('Request validation failed', details);
    }
    req.validated = validated;
    next();
  };
}
