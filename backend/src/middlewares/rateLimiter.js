import rateLimit from 'express-rate-limit';

// General API protection to prevent brute force and DDoS floods
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 300, // limit each IP to 300 requests per window
  message: {
    status: 'error',
    statusCode: 429,
    message: 'Too many requests from this IP. Please wait 15 minutes before retrying.',
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

export default globalLimiter;
