/**
 * CORS configuration
 */

export const corsConfig = {
  origin: process.env.FRONTEND_URL,
  methods: ["GET", "PUT", "POST", "DELETE", "OPTIONS", "PATCH"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin"],
  preflightContinue: false,
  optionsSuccessStatus: 204,
  credentials: true,
};
