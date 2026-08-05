import { useState } from "react";
import { Button } from "@/components/ui/button.tsx";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@/components/ui/card.tsx";
import { useMcpApp, useMcpState } from "@/context.tsx";
import type {
	CalculatorInput,
	CalculatorOutput,
} from "../../../api/tools/calculator.ts";

const KEYS: Array<{
	label: string;
	variant?: "default" | "secondary" | "outline" | "destructive";
}> = [
	{ label: "C", variant: "destructive" },
	{ label: "(", variant: "secondary" },
	{ label: ")", variant: "secondary" },
	{ label: "/", variant: "secondary" },
	{ label: "7" },
	{ label: "8" },
	{ label: "9" },
	{ label: "*", variant: "secondary" },
	{ label: "4" },
	{ label: "5" },
	{ label: "6" },
	{ label: "-", variant: "secondary" },
	{ label: "1" },
	{ label: "2" },
	{ label: "3" },
	{ label: "+", variant: "secondary" },
	{ label: "0" },
	{ label: "." },
	{ label: "⌫", variant: "outline" },
	{ label: "=", variant: "default" },
];

function LoadingScreen({ label }: { label: string }) {
	return (
		<div className="flex items-center justify-center min-h-dvh p-6">
			<div className="flex items-center gap-3 text-muted-foreground">
				<span className="w-4 h-4 border-2 border-muted border-t-primary rounded-full animate-spin" />
				<span className="text-sm">{label}</span>
			</div>
		</div>
	);
}

export default function CalculatorPage() {
	const state = useMcpState<CalculatorInput, CalculatorOutput>();
	const app = useMcpApp();
	const [expression, setExpression] = useState("");

	if (state.status === "initializing") {
		return <LoadingScreen label="Connecting to host..." />;
	}

	if (state.status === "tool-input") {
		return (
			<LoadingScreen
				label={`Calculating ${state.toolInput?.expression ?? "..."}`}
			/>
		);
	}

	if (state.status === "error") {
		return (
			<div className="flex items-center justify-center min-h-dvh p-6">
				<Card className="w-full max-w-md border-destructive">
					<CardHeader>
						<CardTitle className="text-destructive">Error</CardTitle>
					</CardHeader>
					<CardContent>
						<p className="text-sm text-destructive">
							{state.error ?? "Unknown error"}
						</p>
					</CardContent>
				</Card>
			</div>
		);
	}

	if (state.status === "tool-cancelled") {
		return (
			<div className="flex items-center justify-center min-h-dvh p-6">
				<Card className="w-full max-w-md border-destructive">
					<CardHeader>
						<CardTitle className="text-destructive">Cancelled</CardTitle>
					</CardHeader>
					<CardContent>
						<p className="text-sm text-destructive">Tool call was cancelled.</p>
					</CardContent>
				</Card>
			</div>
		);
	}

	const resultExpression =
		state.status === "tool-result" ? state.toolResult?.expression : undefined;
	const resultValue =
		state.status === "tool-result" ? state.toolResult?.result : undefined;
	const display =
		expression.length > 0 ? expression : (resultExpression ?? "0");

	function handleKey(label: string) {
		if (label === "C") {
			setExpression("");
			return;
		}
		if (label === "⌫") {
			setExpression((prev) => prev.slice(0, -1));
			return;
		}
		if (label === "=") {
			const toEvaluate = expression.trim();
			if (!toEvaluate) return;
			app?.sendMessage({
				role: "user",
				content: [
					{
						type: "text",
						text: `Use the calculator tool to evaluate the expression: ${toEvaluate}`,
					},
				],
			});
			return;
		}
		setExpression((prev) => prev + label);
	}

	return (
		<div className="flex items-center justify-center min-h-dvh p-6">
			<Card className="w-full max-w-sm">
				<CardHeader>
					<CardTitle className="text-center text-base text-muted-foreground">
						Calculator
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="rounded-md border bg-muted/40 px-4 py-6 text-right space-y-1">
						<p className="text-sm text-muted-foreground min-h-5 break-all">
							{display}
						</p>
						{resultValue !== undefined ? (
							<p className="text-3xl font-semibold tabular-nums">
								{resultValue}
							</p>
						) : null}
					</div>

					<div className="grid grid-cols-4 gap-2">
						{KEYS.map((key) => (
							<Button
								key={key.label}
								variant={key.variant ?? "outline"}
								className={key.label === "=" ? "col-span-1" : ""}
								onClick={() => handleKey(key.label)}
							>
								{key.label}
							</Button>
						))}
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
