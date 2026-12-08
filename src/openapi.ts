import {
  extendZodWithOpenApi,
  OpenApiGeneratorV3,
  OpenAPIRegistry,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

export const UserResponseSchema = registry.register(
  "User",
  z.object({
    id: z.number().int(),
    username: z.string(),
    email: z.email(),
    name: z.string(),
    createdAt: z.iso.datetime(),
  }),
);

export const AnnouncementResponseSchema = registry.register(
  "Announcement",
  z.object({
    id: z.number().int(),
    title: z.string(),
    description: z.string(),
    price: z.number(),
    category: z.enum(["sale", "service", "job", "other"]),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    user: UserResponseSchema.omit({ createdAt: true }),
  }),
);

export const AnnouncementListResponseSchema = registry.register(
  "AnnouncementList",
  z.object({
    data: z.array(AnnouncementResponseSchema),
    pagination: z.object({
      total: z.number().int().nonnegative(),
      page: z.number().int().positive(),
      totalPages: z.number().int().nonnegative(),
      perPage: z.number().int().positive(),
    }),
  }),
);

export const ErrorResponseSchema = registry.register(
  "Error",
  z.object({
    error: z.string(),
    details: z
      .union([z.record(z.string(), z.array(z.string())), z.array(z.string())])
      .optional(),
  }),
);

export const AuthResponseSchema = registry.register(
  "AuthResponse",
  z.object({
    accessToken: z.string(),
    refreshToken: z.string(),
    user: UserResponseSchema.omit({ createdAt: true }),
  }),
);

export const TokenPairResponseSchema = registry.register(
  "TokenPair",
  z.object({
    accessToken: z.string(),
    refreshToken: z.string(),
  }),
);

registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

export function generateOpenApiDocument() {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: "3.0.0",
    info: {
      title: "Your API",
      version: "1.0.0",
      description: "REST API for your project",
    },
    servers: [{ url: "http://localhost:3000" }],
  });
}
