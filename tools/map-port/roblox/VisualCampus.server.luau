-- The model data stays in ServerStorage. Only nearby visual cells cross the network.
local Players = game:GetService("Players")
local storage = game:GetService("ServerStorage"):WaitForChild("CampusVisualData")
local remote = Instance.new("RemoteFunction")
remote.Name = "CampusVisualChunk"
local limits = {}
Players.PlayerRemoving:Connect(function(player) limits[player] = nil end)
remote.OnServerInvoke = function(player, key, index)
    if typeof(key) ~= "string" or #key > 32 or typeof(index) ~= "number" or index < 1 or index > 999 or index % 1 ~= 0 then
        return nil
    end
    local folder = storage:FindFirstChild(key)
    if not folder or not folder:IsA("Folder") then return nil end
    local sx, sz = string.match(key, "^t_(-?%d+)_(-?%d+)$")
    if sx then
        local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
        if not hrp then return nil end
        local cx = math.floor(hrp.Position.X * .28 / 64)
        local cz = math.floor(hrp.Position.Z * .28 / 64)
        if math.abs(tonumber(sx) - cx) > 3 or math.abs(tonumber(sz) - cz) > 3 then return nil end
    elseif key ~= "catalog" and not key:match("^[mi]_%d+$") then
        return nil
    end
    local item = folder:FindFirstChild(string.format("%03d",index))
    if not item then return nil end
    local bytes = #item.Value
    local now = os.clock()
    local bucket = limits[player] or {at = now, left = 6000000}
    bucket.left = math.min(6000000,bucket.left+(now-bucket.at)*2000000)
    bucket.at = now
    limits[player] = bucket
    if bucket.left < bytes then return false end
    bucket.left -= bytes
    return item.Value, folder:FindFirstChild(string.format("%03d",index+1)) ~= nil
end
remote.Parent = game:GetService("ReplicatedStorage")
