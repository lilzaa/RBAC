const AppError = require('../utils/AppError');

/**
 * validate(schema, source): validates req[source] against a Joi schema and
 * returns a structured 422 listing every failing field.
 */
function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });
    if (error) {
      const errors = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message,
      }));
      return next(new AppError('Validation failed', 422, errors));
    }
    req[source] = value;
    next();
  };
}

module.exports = validate;
