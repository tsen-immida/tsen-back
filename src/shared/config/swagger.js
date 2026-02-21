/**
 * Swagger configuration
 */

export function getSwaggerConfig(port) {
  return {
    openapi: {
      openapi: "3.0.0",
      info: {
        title: "TSEN Tournament System API",
        description: "API documentation for Tournament System Backend with Fastify and MySQL",
        version: "1.0.0",
        contact: {
          name: "TSEN Team",
        },
      },
      servers: [
        {
          url: `https://10.143.2.103:${port}`,
          description: "HTTPS Development server",
        },
        {
          url: `https://localhost:${port}`,
          description: "HTTPS Local server",
        },
      ],
      tags: [
        { name: "Health", description: "Health check endpoints" },
        { name: "Auth", description: "Authentication endpoints" },
        { name: "User", description: "User management endpoints" },
        { name: "Game", description: "Game and tournament endpoints" },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
        },
      },
    },
  };
}

export function getSwaggerUiConfig(port) {
  return {
    routePrefix: "/docs",
    uiConfig: {
      docExpansion: "list",
      deepLinking: false,
      displayOperationId: false,
      defaultModelsExpandDepth: 1,
      defaultModelExpandDepth: 1,
      defaultModelRendering: "example",
      displayRequestDuration: true,
      tryItOutEnabled: true,
      supportedSubmitMethods: ["get", "post", "put", "delete", "patch"],
      requestInterceptor: request => {
        request.loadSpec = true;
        request.credentials = "include";
        return request;
      },
      responseInterceptor: response => response,
    },
    uiHooks: {
      onRequest: function (request, reply, next) {
        reply.header("Access-Control-Allow-Origin", "*");
        reply.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
        reply.header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With, Accept, Origin");
        reply.header("Access-Control-Allow-Credentials", "true");
        next();
      },
      preHandler: function (request, reply, next) {
        next();
      },
    },
    staticCSP: false,
    transformSpecification: (swaggerObject, request) => {
      const protocol = "https";
      const host = request.headers.host || `localhost:${port}`;

      swaggerObject.servers = [
        { url: `${protocol}://${host}`, description: "Current Server" },
        { url: `https://localhost:${port}`, description: "HTTPS Local Server" },
        { url: `https://10.143.2.103:${port}`, description: "HTTPS Development Server" },
      ];
      return swaggerObject;
    },
    transformSpecificationClone: true,
  };
}
