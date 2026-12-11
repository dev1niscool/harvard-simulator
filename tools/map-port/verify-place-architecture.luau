-- Lune: verify-place-architecture.luau saved.rbxl source-layout.json roblox-architecture.json
local fs = require("@lune/fs")
local roblox = require("@lune/roblox")
local serde = require("@lune/serde")
local args = require("@lune/process").args
local place = roblox.deserializePlace(fs.readFile(args[1]))
local layout = serde.decode("json", fs.readFile(args[2]))
local proof = serde.decode("json", fs.readFile(args[3]))
local replicated = place:GetService("ReplicatedStorage")
local serverStorage = place:GetService("ServerStorage")
local locations = serde.decode("json", replicated.CampusDestinations.Value)
local byId = {}
local dining = false
for _, row in locations do
    byId[row.id] = row
    if row.name:lower():find("annenberg") and row.name:lower():find("dining") then dining = true end
end
for _, row in layout.destinations do
    local current = byId[row.id]
    assert(current and current.name == row.name and current.x == row.x and current.z == row.z, row.name)
end
assert(dining, "Missing registered Annenberg dining-room arrival")
local payload = serverStorage.CampusVisualData
local verified = 0
for name, digest in proof.encodedTileSHA256 do
    local values = payload[name]:GetChildren()
    table.sort(values,function(a,b) return a.Name < b.Name end)
    local strings = {}
    for _, value in values do table.insert(strings, value.Value) end
    assert(serde.hash("sha256", table.concat(strings)) == digest, "Damaged embedded tile "..name)
    local x, z = name:match("^t_(-?%d+)_(-?%d+)$")
    local native = x..","..z
    assert(place.Workspace.Campus:FindFirstChild(native) and serverStorage.CampusNativeData:FindFirstChild(native), native)
    verified += 1
end
print(string.format("Saved Roblox place contains all %d source destinations, the dining-room arrival, and %d verified landmark cells with both native and mesh streaming data.", #layout.destinations, verified))
