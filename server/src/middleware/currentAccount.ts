import jwt from "jsonwebtoken"
import { User } from "../models/User"

export async function currentAccount(token: string) {
  const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET!, { algorithms: ["HS256"] })
  if (typeof payload === "string" || typeof payload.id !== "string" || !/^[a-f\d]{24}$/i.test(payload.id)) return null
  const user = await User.findOne({ _id: payload.id, isDeleted: false }).select("role").lean()
  return user ? { id: payload.id, role: user.role } : null
}
