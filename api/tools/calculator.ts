import { createTool } from "@decocms/runtime/tools";
import { z } from "zod";
import type { Env } from "../types/env.ts";

export const CALCULATOR_RESOURCE_URI = "ui://mcp-app/calculator";

export const calculatorInputSchema = z.object({
	expression: z
		.string()
		.describe(
			"A math expression to evaluate, e.g. '12 + 7 * 2' or '(3 - 1) / 4'. Supports +, -, *, /, %, parentheses and decimals.",
		),
});

export type CalculatorInput = z.infer<typeof calculatorInputSchema>;

export const calculatorOutputSchema = z.object({
	expression: z.string(),
	result: z.number(),
});

export type CalculatorOutput = z.infer<typeof calculatorOutputSchema>;

/**
 * Safe recursive-descent arithmetic evaluator.
 * Supports +, -, *, /, %, parentheses, decimals and unary +/-.
 * No `eval`/`Function` is used, so arbitrary code cannot be executed.
 */
function evaluateExpression(expression: string): number {
	const tokens = expression.match(/\d+(\.\d+)?|[+\-*/%()]/g);
	if (!tokens || tokens.join("") !== expression.replace(/\s+/g, "")) {
		throw new Error(`Invalid expression: "${expression}"`);
	}

	let pos = 0;

	function peek(): string | undefined {
		return tokens?.[pos];
	}

	function next(): string {
		const token = tokens?.[pos];
		if (token === undefined) throw new Error("Unexpected end of expression");
		pos += 1;
		return token;
	}

	function parseExpression(): number {
		let value = parseTerm();
		while (peek() === "+" || peek() === "-") {
			const op = next();
			const rhs = parseTerm();
			value = op === "+" ? value + rhs : value - rhs;
		}
		return value;
	}

	function parseTerm(): number {
		let value = parseUnary();
		while (peek() === "*" || peek() === "/" || peek() === "%") {
			const op = next();
			const rhs = parseUnary();
			if (op === "*") value *= rhs;
			else if (op === "/") {
				if (rhs === 0) throw new Error("Division by zero");
				value /= rhs;
			} else value %= rhs;
		}
		return value;
	}

	function parseUnary(): number {
		if (peek() === "-" || peek() === "+") {
			const op = next();
			const value = parseUnary();
			return op === "-" ? -value : value;
		}
		return parseFactor();
	}

	function parseFactor(): number {
		if (peek() === "(") {
			next();
			const value = parseExpression();
			if (next() !== ")") throw new Error("Missing closing parenthesis");
			return value;
		}
		const token = next();
		const value = Number(token);
		if (Number.isNaN(value)) throw new Error(`Unexpected token: "${token}"`);
		return value;
	}

	const result = parseExpression();
	if (pos !== tokens.length) throw new Error("Unexpected trailing tokens");
	return result;
}

export const calculatorTool = (_env: Env) =>
	createTool({
		id: "calculator",
		description:
			"Evaluates a math expression (supports +, -, *, /, %, parentheses and decimals) and returns the numeric result. Renders an interactive calculator UI.",
		inputSchema: calculatorInputSchema,
		outputSchema: calculatorOutputSchema,
		_meta: { ui: { resourceUri: CALCULATOR_RESOURCE_URI } },
		annotations: {
			readOnlyHint: true,
			destructiveHint: false,
			idempotentHint: true,
			openWorldHint: false,
		},
		execute: async ({ context }) => {
			const { expression } = context;
			const result = evaluateExpression(expression);
			return { expression, result };
		},
	});
