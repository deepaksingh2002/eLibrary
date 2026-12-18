import { currentAccount } from "./currentAccount"
import { NextFunction, Request, Response } from "express";
import { JsonWebTokenError, TokenExpiredError } from "jsonwebtoken";
import { ApiError } from "../utils/ApiError";

export const protect = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new ApiError(401, "Not authorized to access this route"));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new ApiError(401, "Not authorized to access this route"));
  }

  try {
    const account = await currentAccount(token)
    if (!account) return next(new ApiError(401, "Account unavailable"))
    req.user = account
    next();
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      return next(new ApiError(401, "Token expired"));
    }
    if (error instanceof JsonWebTokenError) {
      return next(new ApiError(401, "Invalid token"));
    }
    return next(error);
  }
};
