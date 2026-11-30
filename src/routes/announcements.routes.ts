import express from "express";
import authenticate from "../middleware/authenticate.ts";
import * as announcementController from "../controllers/announcements.controller.ts";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.ts";
import {
  GetAnnouncementQuerySchema,
  AnnouncementParamsSchema,
  AnnouncementSchema,
  UpdateAnnouncementSchema,
} from "../validators/announcements.validator.ts";

const router = express.Router();

router.get(
  "/",
  validateQuery(GetAnnouncementQuerySchema),
  announcementController.getAllAnnouncements,
);

router.get(
  "/:id",
  validateParams(AnnouncementParamsSchema),
  announcementController.getAnnouncement,
);

router.post(
  "/",
  authenticate,
  validateBody(AnnouncementSchema),
  announcementController.createAnnouncement,
);

router.patch(
  "/:id",
  authenticate,
  validateParams(AnnouncementParamsSchema),
  validateBody(UpdateAnnouncementSchema),
  announcementController.updateAnnouncement,
);

router.delete(
  "/:id",
  authenticate,
  validateParams(AnnouncementParamsSchema),
  announcementController.deleteAnnouncement,
);

export default router;
