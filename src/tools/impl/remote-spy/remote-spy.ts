import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { sendAndWait } from "../../factory.js";
import { maxOutputCharsSchema } from "../../schemas.js";

export default function register(server: McpServer): void {
    server.registerTool("remote-spy", {
        title: "Remote diagnostics",
        description:
            "Read-only remote diagnostics: enumerate RemoteEvent, RemoteFunction, and UnreliableRemoteEvent " +
            "instances reachable from ReplicatedStorage, Workspace, and Players without intercepting, " +
            "hooking, or altering game traffic. Operations: status (monitor state and scan count), " +
            "list (inventory scan, optionally filtered by remote name), clear (no-op, the read-only monitor " +
            "stores no call payloads). Use list to discover remotes before writing automation that calls them.",
        inputSchema: z.object({
            operation: z
                .enum(["status", "list", "clear"])
                .describe("status: monitor state; list: scan and return the remote inventory; clear: no-op in read-only mode")
                .optional()
                .default("status"),
            nameFilter: z
                .string()
                .optional()
                .describe("Only return remotes whose name contains this substring (case-insensitive, list operation)"),
            direction: z
                .enum(["Incoming", "Outgoing", "Both"])
                .describe("Accepted for compatibility; the read-only inventory has no traffic direction (default: Both)")
                .optional()
                .default("Both"),
            limit: z
                .number()
                .int()
                .min(1)
                .max(100)
                .describe("Maximum number of remotes to return (list operation, default: 10)")
                .optional()
                .default(10),
            maxOutputChars: maxOutputCharsSchema,
        }),
    }, async ({ operation, nameFilter, direction, limit, maxOutputChars }) => sendAndWait({
        type: "remote-spy",
        data: { operation, nameFilter, direction, limit },
        maxOutputChars,
        stampClient: true,
        failureMessage: () => "Failed to get remote diagnostics.",
    }));
}
