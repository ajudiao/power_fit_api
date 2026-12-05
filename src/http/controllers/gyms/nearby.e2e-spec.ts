import { app } from "@/app.js";
import { createAndAuthenticateUser } from "@/utils/tests/create-and-authenticate-user.js";
import request from "supertest";
import { describe, beforeAll, afterAll, expect, it } from "vitest";

describe("Nearby Gyms (e2e)", () => {
  beforeAll(async () => {
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("should be able to list nearby gyms", async () => {
    // -8.8259776,13.280596
    const { token } = await createAndAuthenticateUser(app, "ADMIN");

    await request(app.server)
      .post("/gyms")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "JavaScript Gym",
        description: "Some description",
        phone: "11999999999",
        latitude: -8.8259776,
        longitude: 13.280596,
      });

    await request(app.server)
      .post("/gyms")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "TypeScript Gym",
        description: "Some description",
        phone: "11999999999",
        latitude: -14.474935,
        longitude: 14.609749,
      });

    const response = await request(app.server)
      .get("/gyms/nearby")
      .query({
        latitude: -8.8259776,
        longitude: 13.280596,
      })
      .set("Authorization", `Bearer ${token}`)
      .send();

    expect(response.statusCode).toEqual(200);
    expect(response.body.gyms).toHaveLength(1);
    expect(response.body.gyms).toEqual([
      expect.objectContaining({ title: "JavaScript Gym" }),
    ]);
  });
});
