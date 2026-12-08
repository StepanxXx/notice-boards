import { z } from "zod";
import {
  AuthResponseSchema,
  ErrorResponseSchema,
  registry,
  TokenPairResponseSchema,
  UserResponseSchema,
} from "../openapi.ts";

const errorResponse = (description: string) => ({
  description,
  content: { "application/json": { schema: ErrorResponseSchema } },
});

export const RegisterSchema = registry.register(
  "Register",
  z.object({
    username: z
      .string()
      .min(3)
      .max(30),
    email: z.email(),
    password: z.string().min(6),
    name: z.string().min(2),
  }),
);

export const LoginSchema = registry.register(
  "Login",
  z.object({
    username: z.string(),
    password: z.string(),
  }),
);

export const RefreshTokenSchema = registry.register(
  "RefreshToken",
  z.object({
    refreshToken: z.string(),
  }),
);

export type RegisterBody = z.infer<typeof RegisterSchema>;
export type LoginBody = z.infer<typeof LoginSchema>;
export type RefreshTokenBody = z.infer<typeof RefreshTokenSchema>;

registry.registerPath({
  method: "post",
  path: "/auth/register",
  tags: ["Auth"],
  summary: "Register a new user",
  request: {
    body: {
      content: {
        "application/json": { schema: RegisterSchema },
      },
    },
  },
  responses: {
    201: {
      description: "User registered successfully",
      content: { "application/json": { schema: AuthResponseSchema } },
    },
    409: errorResponse("Username or email already taken"),
    422: errorResponse("Validation error"),
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/login",
  tags: ["Auth"],
  summary: "Login user",
  request: {
    body: {
      content: {
        "application/json": { schema: LoginSchema },
      },
    },
  },
  responses: {
    200: {
      description: "Login successful",
      content: { "application/json": { schema: AuthResponseSchema } },
    },
    401: errorResponse("Invalid credentials"),
    422: errorResponse("Validation error"),
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/refresh",
  tags: ["Auth"],
  summary: "Refresh token pair",
  request: {
    body: {
      content: {
        "application/json": { schema: RefreshTokenSchema },
      },
    },
  },
  responses: {
    200: {
      description: "Tokens refreshed successfully",
      content: { "application/json": { schema: TokenPairResponseSchema } },
    },
    401: errorResponse("Invalid or expired refresh token"),
    422: errorResponse("Validation error"),
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/logout",
  tags: ["Auth"],
  summary: "Logout user",
  security: [{ bearerAuth: [] }],
  responses: {
    204: { description: "Logged out successfully" },
    401: errorResponse("Authentication required"),
  },
});

registry.registerPath({
  method: "get",
  path: "/auth/me",
  tags: ["Auth"],
  summary: "Return authenticated user data",
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: "Authenticated user data",
      content: { "application/json": { schema: UserResponseSchema } },
    },
    401: errorResponse("Authentication required"),
    404: errorResponse("User not found"),
  },
});
