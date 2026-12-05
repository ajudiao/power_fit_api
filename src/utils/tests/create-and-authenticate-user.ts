import type { FastifyInstance } from "fastify";
import request from "supertest";

export async function createAndAuthenticateUser(app: FastifyInstance, role: "USER" | "ADMIN" = "USER") {
    await request(app.server).post("/users").send({
        name: "John Doe",
        email: "john.doe@gmail.com",
        password: "123456",
        role: role
    });

    const authResponse = await request(app.server).post("/sessions").send({
        email: "john.doe@gmail.com",
        password: "123456"
    });

    const { token } = authResponse.body;

    return { token };
}
