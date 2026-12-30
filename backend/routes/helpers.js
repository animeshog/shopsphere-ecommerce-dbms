function requireFields(body, fields) {
  for (const field of fields) {
    if (body[field] === undefined || body[field] === null || String(body[field]).trim() === '') {
      const error = new Error(`${field} is required.`);
      error.status = 400;
      throw error;
    }
  }
}

function requireText(value, field, maxLength) {
  if (typeof value !== 'string' || value.trim().length === 0 || value.trim().length > maxLength) {
    const error = new Error(`${field} must be a non-empty text value of at most ${maxLength} characters.`);
    error.status = 400;
    throw error;
  }
}

function requireEmail(value) {
  requireText(value, 'Email', 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
    const error = new Error('Enter a valid email address.');
    error.status = 400;
    throw error;
  }
}

function routeError(res, error) {
  const status = error.status || (['ER_DUP_ENTRY', 'ER_ROW_IS_REFERENCED_2', 'ER_NO_REFERENCED_ROW_2'].includes(error.code) ? 409 : 500);
  res.status(status).json({
    error: status === 500 ? 'The request could not be completed.' : error.message,
    ...(error.code && { code: error.code })
  });
}

module.exports = { requireFields, requireText, requireEmail, routeError };
