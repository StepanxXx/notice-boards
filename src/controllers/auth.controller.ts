import bcrypt from "bcrypt";
import createHttpError from "http-errors";
import type { Request, Response } from "express";
import prisma from "../../prisma/client.ts";
import {
  createTokens,
  setRefreshTokenCookie,
  verifyToken,
} from "../services/auth.ts";
import type {
  RegisterBody,
  LoginBody,
} from "../validators/auth.validator.ts";

export const register = async (
  req: Request<{}, {}, RegisterBody>,
  res: Response,
) => {
  const { username, email, password, name } = req.body;

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
  });

  if (existingUser) {
    throw createHttpError(409, "Username or email already taken");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      username,
      email,
      password: hashedPassword,
      name,
    },
  });

  const tokens = await createTokens(user.id);
  setRefreshTokenCookie(res, tokens.refreshToken);

  res.status(201).json({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
    },
  });
};

export const login = async (req: Request<{}, {}, LoginBody>, res: Response) => {
  const { username, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { username },
  });

  if (!user) {
    throw createHttpError(401, "Invalid credentials");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw createHttpError(401, "Invalid credentials");
  }

  const tokens = await createTokens(user.id, { replaceExisting: true });
  setRefreshTokenCookie(res, tokens.refreshToken);

  res.status(200).json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
};

export const refresh = async (req: Request, res: Response) => {
  const refreshToken =
    req.cookies.refreshToken ||
    (req.body as { refreshToken?: string }).refreshToken;

  if (!refreshToken) {
    throw createHttpError(401, "Refresh token not provided");
  }

  const { data: payload, error } = verifyToken(refreshToken, "refresh");
  if (error || !payload) {
    throw createHttpError(401, "Invalid or expired refresh token");
  }

  const storedToken = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
  });

  if (!storedToken) {
    throw createHttpError(401, "Invalid refresh token");
  }

  if (Number(payload.sub) !== storedToken.userId) {
    throw createHttpError(401, "Invalid refresh token");
  }

  const tokens = await createTokens(storedToken.userId, {
    replaceExisting: true,
  });
  setRefreshTokenCookie(res, tokens.refreshToken);

  res.status(200).json({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
};

export const logout = async (req: Request, res: Response) => {
  await prisma.refreshToken.deleteMany({
    where: { userId: Number(req.user!.sub) },
  });

  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });

  res.status(204).end();
};

export const getMe = async (req: Request, res: Response) => {
  const userId = Number(req.user!.sub);

  if (!userId) {
    throw createHttpError(401, "User not found");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw createHttpError(404, "User not found");
  }

  res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
  });
};
