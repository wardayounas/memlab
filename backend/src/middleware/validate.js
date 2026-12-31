const HttpError = require("../utils/httpError");

function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const { path, message } = result.error.issues[0];
      const field = path.filter((part) => part !== "workload").join(".");
      throw new HttpError(400, field ? `${field}: ${message}` : message);
    }
    req.body = result.data;
    next();
  };
}

module.exports = validate;
