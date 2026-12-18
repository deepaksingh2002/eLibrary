import { currentAccount } from "./currentAccount"
import { NextFunction, Request, Response } from "express";
export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    next();
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next();
    return;
  }

  try {
    const account = await currentAccount(token)
    if (account) req.user = account
  } catch {
    // Public routes should remain accessible even with a bad token.
  }

  next();
};
