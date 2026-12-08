import { z } from "zod";
import {
  AnnouncementListResponseSchema,
  AnnouncementResponseSchema,
  ErrorResponseSchema,
  registry,
} from "../openapi.ts";

const errorResponse = (description: string) => ({
  description,
  content: { "application/json": { schema: ErrorResponseSchema } },
});

export const GetAnnouncementQuerySchema = registry.register(
  "GetAnnouncementQuery",
  z.object({
    page: z.coerce.number().int().min(1).optional(),
    sort: z.enum(["newest", "oldest"]).default("newest").optional(),
    search: z.string().max(100).optional(),
  }),
);

export const AnnouncementParamsSchema = registry.register(
  "AnnouncementsParams",
  z.object({
    id: z.coerce.number().int().positive(),
  }),
);

export const AnnouncementSchema = registry.register(
  "AnnouncementSchema",
  z.object({
    title: z.string().min(5).max(50),
    description: z.string().min(10),
    price: z.coerce.number().positive(),
    category: z.enum(["sale", "service", "job", "other"]),
  }),
);

export const UpdateAnnouncementSchema = registry.register(
  "UpdateAnnouncementSchema",
  AnnouncementSchema.partial().refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided" },
  ),
);

export type GetAnnouncementQuery = z.infer<typeof GetAnnouncementQuerySchema>;
export type AnnouncementParams = z.infer<typeof AnnouncementParamsSchema>;
export type Announcement = z.infer<typeof AnnouncementSchema>;
export type UpdateAnnouncement = z.infer<typeof UpdateAnnouncementSchema>;

registry.registerPath({
  method: "get",
  path: "/announcements",
  tags: ["Announcements"],
  summary: "List of announcements with pagination, search and sorting.", // Публічний маршрут.
  request: {
    query: GetAnnouncementQuerySchema,
  },
  responses: {
    200: {
      description: "List of announcements with pagination metadata",
      content: {
        "application/json": { schema: AnnouncementListResponseSchema },
      },
    },
    400: errorResponse("Invalid query parameters"),
  },
});

registry.registerPath({
  method: "get",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  summary: "Get announcement by ID",
  request: {
    params: AnnouncementParamsSchema,
  },
  responses: {
    200: {
      description: "Announcement retrieved successfully",
      content: { "application/json": { schema: AnnouncementResponseSchema } },
    },
    400: errorResponse("Invalid announcement ID"),
    404: errorResponse("Announcement not found"),
  },
});

registry.registerPath({
  method: "post",
  path: "/announcements",
  tags: ["Announcements"],
  summary: "Create new announcement",
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        "application/json": {
          schema: AnnouncementSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: "Announcement created successfully",
      content: { "application/json": { schema: AnnouncementResponseSchema } },
    },
    401: errorResponse("Authentication required"),
    422: errorResponse("Validation error"),
  },
});

registry.registerPath({
  method: "patch",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  summary: "Update an announcement by ID.",
  security: [{ bearerAuth: [] }],
  request: {
    params: AnnouncementParamsSchema,
    body: {
      content: {
        "application/json": {
          schema: UpdateAnnouncementSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Announcement updated successfully",
      content: { "application/json": { schema: AnnouncementResponseSchema } },
    },
    400: errorResponse("Invalid announcement ID"),
    401: errorResponse("Authentication required"),
    403: errorResponse("Access denied"),
    404: errorResponse("Announcement not found"),
    422: errorResponse("Validation error"),
  },
});

registry.registerPath({
  method: "delete",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  summary: "Delete an announcement by ID.",
  security: [{ bearerAuth: [] }],
  request: {
    params: AnnouncementParamsSchema,
  },
  responses: {
    204: { description: "Announcement deleted successfully" },
    400: errorResponse("Invalid announcement ID"),
    401: errorResponse("Authentication required"),
    403: errorResponse("Access denied"),
    404: errorResponse("Announcement not found"),
  },
});
