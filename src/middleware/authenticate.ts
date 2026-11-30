import type { JwtPayload } from "jsonwebtoken";
import createHttpError from "http-errors";
import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../services/auth.ts";

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

const authenticate = (
  req: Request<{}, {}, {}>,
  res: Response,
  next: NextFunction,
) => {
  const authorization = req.headers.authorization;
  const [scheme, token, extra] = authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token || extra) {
    throw createHttpError(401, "Authentication required");
  }

  const { data, error } = verifyToken(token, "access");
  if (error || !data) {
    throw createHttpError(401, "Invalid or expired token");
  }

  req.user = data;
  next();
};

export default authenticate;
