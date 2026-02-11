import { readFileSync } from "fs";
import { resolve } from "path";

/**
 * Load SSL certificates for HTTPS
 * @returns {Object} HTTPS options with key and cert
 */
export function loadSslCertificates() {
  try {
    const httpsOptions = {
      key: readFileSync(resolve(process.cwd(), "ssl/key.pem")),
      cert: readFileSync(resolve(process.cwd(), "ssl/cert.pem")),
    };
    console.log("SSL certificates loaded successfully");
    return httpsOptions;
  } catch (error) {
    console.error("SSL certificates are required for HTTPS server:", error.message);
    process.exit(1);
  }
}
