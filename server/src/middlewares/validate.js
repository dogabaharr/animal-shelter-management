// Checks req.body against a Zod schema before the controller runs.
// If the data is wrong, the request stops here with a 400 and Turkish messages.
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({ success: false, message: 'Bilgileri kontrol edin.', errors });
    }
    req.body = result.data; // cleaned data (trimmed strings, defaults filled in)
    next();
  };
}
