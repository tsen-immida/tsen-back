/**
 * CORS configuration utilities
 */

/**
 * Parse CORS_ORIGIN environment variable into array
 * @param {string} corsOrigin - CORS_ORIGIN environment variable
 * @returns {string[]} Array of allowed origins
 */
export function parseCorsOrigins(corsOrigin) {
  if (!corsOrigin || corsOrigin.trim() === "") {
    return [];
  }

  return corsOrigin
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

/**
 * Get allowed origins based on environment
 * @param {string} nodeEnv - NODE_ENV value
 * @param {string} corsOrigin - CORS_ORIGIN environment variable
 * @returns {string[]} Array of allowed origins
 */
export function getAllowedOrigins(nodeEnv, corsOrigin) {
  const configuredOrigins = parseCorsOrigins(corsOrigin);

  // Always return configured origins only
  return configuredOrigins;
}

/**
 * Validate if origin is in HTTPS format for production
 * @param {string} origin - Origin to validate
 * @returns {boolean} True if valid for production
 */
export function isValidProductionOrigin(origin) {
  try {
    const url = new URL(origin);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Create CORS origin handler function
 * @param {string} nodeEnv - NODE_ENV value
 * @param {string} corsOrigin - CORS_ORIGIN environment variable
 * @returns {Function} CORS origin handler
 */
export function createCorsOriginHandler(nodeEnv, corsOrigin) {
  const allowedOrigins = getAllowedOrigins(nodeEnv, corsOrigin);
  const isProduction = nodeEnv === "production";

  return (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) {
      return callback(null, true);
    }

    // Check if origin is in allowed list
    if (allowedOrigins.includes(origin)) {
      // In production, validate HTTPS
      if (isProduction && !isValidProductionOrigin(origin)) {
        console.warn(`CORS: Production origin '${origin}' should use HTTPS`);
      }
      return callback(null, true);
    }

    // Log rejected origins for debugging
    if (!isProduction) {
      console.warn(
        `CORS: Origin '${origin}' not in allowed list:`,
        allowedOrigins,
      );
    }

    callback(new Error("Not allowed by CORS"));
  };
}

/**
 * Get CORS credentials setting based on environment
 * @param {string} nodeEnv - NODE_ENV value
 * @param {string} corsCredentials - CORS_CREDENTIALS environment variable
 * @returns {boolean} Whether to allow credentials
 */
export function getCorsCredentials(nodeEnv, corsCredentials) {
  // Explicit setting takes precedence
  if (corsCredentials !== undefined) {
    return corsCredentials === "true";
  }

  // Default: allow credentials in development, require explicit setting in production
  return nodeEnv !== "production";
}
