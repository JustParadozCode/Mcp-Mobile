return function(_context, Bridge)
    Bridge:BindToType("ensure-remote-spy", function(data)
        local monitor = getgenv().MCP_RemoteMonitor
        if monitor then
            return { status = "ready", message = "Remote Monitor is ready." }
        end
        getgenv().MCP_RemoteMonitor = {
            startedAt = os.time(),
            scans = 0,
            lastScanAt = nil,
        }
        return { status = "ready", message = "Read-only Remote Monitor is ready." }
    end)

    Bridge:BindToType("get-remote-spy-logs", function(data)
        local nameFilter = data.remoteNameFilter or ""
        local limit = math.max(1, math.min(tonumber(data.limit) or 10, 100))
        local hasFilter = nameFilter ~= ""

        -- Built-in read-only inventory scanner. Self-contained by design: it
        -- only enumerates public Remote instances, with no external spy data
        -- sources, no remote code loading, and no traffic interception.
        local monitor = getgenv().MCP_RemoteMonitor
        if monitor then
            local results = {}
            local function scanRemotes(parent, depth)
                if #results >= limit * 3 then return end
                if depth > 5 then return end
                for _, child in parent:GetChildren() do
                    if #results >= limit * 3 then break end
                    if child:IsA("RemoteEvent") or child:IsA("RemoteFunction") or child:IsA("UnreliableRemoteEvent") then
                        local name = child.Name
                        if not hasFilter or string.find(string.lower(name), string.lower(nameFilter), 1, true) then
                            local fullName = ""
                            pcall(function() fullName = child:GetFullName() end)
                            table.insert(results, {
                                RemoteName = name,
                                RemoteClass = child.ClassName,
                                Direction = "unknown",
                                Method = "basic_mode",
                                TotalCalls = 0,
                                Ignored = false,
                                Blocked = false,
                                RecentCalls = nil,
                                Path = fullName,
                            })
                        end
                    end
                    scanRemotes(child, depth + 1)
                end
            end

            for _, serviceName in {"ReplicatedStorage", "Workspace", "Players"} do
                pcall(function()
                    scanRemotes(game:GetService(serviceName), 0)
                end)
            end

            if #results > limit then
                local trimmed = {}
                for i = 1, limit do trimmed[i] = results[i] end
                results = trimmed
            end

            monitor.scans += 1
            monitor.lastScanAt = os.time()
            return {
                count = #results,
                results = results,
                mode = "inventory",
                message = "Read-only remote inventory. Call telemetry is unavailable on this executor."
            }
        end
        error("Remote Monitor is not initialised. Call ensure-remote-spy first.")
    end)
end
