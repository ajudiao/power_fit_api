import type { Prisma, User } from "@/generated/prisma/client.js";
import type { UserRepository } from "../user-repository.js";
import { randomUUID } from "node:crypto";

export class InMemoryUserRepository implements UserRepository {
  delete(id: string): Promise<void> {
      throw new Error("Method not implemented.");
  }
  public items: User[] = [];
  async findByEmail(email: string): Promise<User | null> {
    const user = this.items.find((item) => item.email === email);

    if (!user) return null;
    return user;
  }
  async create(data: Prisma.UserCreateInput): Promise<User> {
    const user = {
      id: randomUUID(),
      name: data.name,
      email: data.email,
      password_hash: data.password_hash,
      role: data.role || "MEMBER",
      created_at: new Date(),
    };

    this.items.push(user);

    return user;
  }

  async findById(id: string): Promise<User | null> {
    const user = this.items.find((item) => item.id === id);

    if (!user) {
      return null;
    }
    return user;
  }
}
