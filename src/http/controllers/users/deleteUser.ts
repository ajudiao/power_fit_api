import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";



export async function deleteUser(request: FastifyRequest, reply: FastifyReply) {
    const paramsSchema = z.object({
        id: z.uuid()
    })

    const { id } = paramsSchema.parse(request.params)

    
    // Will be implemented 


    console.log(id)
}