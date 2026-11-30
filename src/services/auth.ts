import jwt from "jsonwebtoken";
import type { Response } from "express";
import prisma from "../../prisma/client.ts";
import {
  ACCESS_TOKEN_LIFETIME,
  REFRESH_TOKEN_LIFETIME,
} from "../constants/time.ts";

export const createTokens = async (
  userId: number,
  { replaceExisting = false }: { replaceExisting?: boolean } = {},
) => {
  const accessToken = jwt.sign(
    {
      sub: String(userId),
      type: "access",
    },
    process.env.JWT_SECRET!,
    { expiresIn: ACCESS_TOKEN_LIFETIME / 1000 },
  );

  const refreshToken = jwt.sign(
    {
      sub: String(userId),
      type: "refresh",
    },
    process.env.JWT_SECRET!,
    { expiresIn: REFRESH_TOKEN_LIFETIME / 1000 },
  );

  if (replaceExisting) {
    await prisma.$transaction([
      prisma.refreshToken.deleteMany({ where: { userId } }),
      prisma.refreshToken.create({ data: { userId, token: refreshToken } }),
    ]);
  } else {
    await prisma.refreshToken.create({ data: { userId, token: refreshToken } });
  }

  return { accessToken, refreshToken };
};

export const setRefreshTokenCookie = (res: Response, refreshToken: string) => {
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: REFRESH_TOKEN_LIFETIME,
  });
};

export const verifyToken = (
  token: string,
  expectedType?: "access" | "refresh",
) => {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!);
    if (
      typeof payload === "string" ||
      !payload.sub ||
      (expectedType && payload.type !== expectedType)
    ) {
      throw new Error("Invalid token payload");
    }
    return {
      data: payload,
      error: null,
    };
  } catch (error) {
    return {
      error: error instanceof Error
        ? error
        : new Error("Invalid token"),
      data: null,
    };
  }
};
