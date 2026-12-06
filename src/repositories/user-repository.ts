import type { Prisma, User } from "@/generated/prisma/client.js";

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  create(data: Prisma.UserCreateInput): Promise<User>;
  findByEmail(email: string): Promise<User | null>;
  delete(id: string): Promise<void>;
}
