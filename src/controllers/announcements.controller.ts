import createHttpError from "http-errors";
import type { Request, Response } from "express";
import type { Prisma } from "../../generated/prisma/client.ts";
import prisma from "../../prisma/client.ts";
import type {
  GetAnnouncementQuery,
  AnnouncementParams,
  Announcement,
  UpdateAnnouncement,
} from "../validators/announcements.validator.ts";

export const getAllAnnouncements = async (
  req: Request,
  res: Response<any, { query: GetAnnouncementQuery }>,
) => {
  const { page = 1, sort = "newest", search = "" } = res.locals.query;

  const perPage = 10;
  const skip = (page - 1) * perPage;
  const take = perPage;

  const where: Prisma.AnnouncementWhereInput = {};

  if (search) {
    where.title = {
      contains: search,
      mode: "insensitive",
    };
  }

  const orderBy: Prisma.AnnouncementOrderByWithRelationInput = {
    createdAt: sort === "newest" ? "desc" : "asc",
  };

  const [announcements, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      skip,
      take,
      orderBy,
      include: {
        user: { select: { id: true, username: true, email: true, name: true } },
      },
    }),
    prisma.announcement.count({ where }),
  ]);

  res.status(200).json({
    data: announcements,
    pagination: {
      total,
      page,
      totalPages: Math.ceil(total / perPage),
      perPage,
    },
  });
};

export const getAnnouncement = async (
  req: Request<AnnouncementParams>,
  res: Response,
) => {
  const { id } = req.params;
  const announcement = await prisma.announcement.findUnique({
    where: {
      id,
    },
    include: {
      user: { select: { id: true, username: true, email: true, name: true } },
    },
  });
  if (!announcement) {
    throw createHttpError(404, "Announcement not found");
  }
  res.status(200).json(announcement);
};

export const createAnnouncement = async (
  req: Request<Announcement>,
  res: Response,
) => {
  const { title, description, price, category } = req.body;
  const announcement = await prisma.announcement.create({
    data: {
      title,
      description,
      price,
      category,
      user: {
        connect: { id: Number(req.user!.sub) },
      },
    },
    include: {
      user: { select: { id: true, username: true, email: true, name: true } },
    },
  });
  res.status(201).json(announcement);
};

export const updateAnnouncement = async (
  req: Request<AnnouncementParams, {}, UpdateAnnouncement>,
  res: Response,
) => {
  const { id } = req.params;
  const announcement = await prisma.announcement.findUnique({
    where: { id },
  });

  if (!announcement) {
    throw createHttpError(404, "Announcement not found");
  }

  if (announcement.userId !== Number(req.user!.sub)) {
    throw createHttpError(403, "You can only edit your own announcement");
  }

  const { title, description, price, category } = req.body;

  const updatedAnnouncement = await prisma.announcement.update({
    where: {
      id,
    },
    data: {
      title,
      description,
      price,
      category,
      user: {
        connect: { id: Number(req.user!.sub) },
      },
    },
    include: {
      user: { select: { id: true, username: true, email: true, name: true } },
    },
  });
  res.status(200).json(updatedAnnouncement);
};

export const deleteAnnouncement = async (
  req: Request<AnnouncementParams>,
  res: Response,
) => {
  const { id } = req.params;
  const announcement = await prisma.announcement.findUnique({
    where: {
      id,
    },
  });

  if (!announcement) {
    throw createHttpError(404, "Announcement not found");
  }

  if (announcement.userId !== Number(req.user!.sub)) {
    throw createHttpError(403, "You can only delete your own announcement");
  }

  await prisma.announcement.delete({
    where: {
      id,
    },
  });

  res.status(204).end();
};
