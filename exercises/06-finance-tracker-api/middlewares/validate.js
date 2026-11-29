// validate(schema)          -> checks req.body, replaces it with the clean data
// validate(schema, 'query') -> checks req.query, puts the clean data in req.validatedQuery
//   (Express 5 makes req.query read-only, so it can't be replaced)
export const validate =
  (schema, source = 'body') =>
  (req, res, next) => {
    const input = source === 'query' ? req.query : req.body ?? {};
    const result = schema.safeParse(input);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Validation failed',
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join('.') || source,
          message: issue.message,
        })),
      });
    }

    if (source === 'query') req.validatedQuery = result.data;
    else req.body = result.data;
    next();
  };
