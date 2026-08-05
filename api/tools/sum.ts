import { createTool } from "@decocms/runtime/tools";
import { z } from "zod";
import type { Env } from "../types/env.ts";

export const sumInputSchema = z.object({
	a: z.number().describe("The first number"),
	b: z.number().describe("The second number"),
});

export type SumInput = z.infer<typeof sumInputSchema>;

export const sumOutputSchema = z.object({
	result: z.number(),
});

export type SumOutput = z.infer<typeof sumOutputSchema>;

export const sumTool = (_env: Env) =>
	createTool({
		id: "sum",
		description:
			"Sums two numbers. Takes 'a' and 'b' and returns their sum as 'result'.",
		inputSchema: sumInputSchema,
		outputSchema: sumOutputSchema,
		annotations: {
			readOnlyHint: true,
			destructiveHint: false,
			idempotentHint: true,
			openWorldHint: false,
		},
		execute: async ({ context }) => {
			const { a, b } = context;
			return { result: a + b };
		},
	});
