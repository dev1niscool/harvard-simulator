-- ServerScriptService. Coordinates and bearings come from the site's destination catalog.
local HttpService = game:GetService("HttpService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")
local Workspace = game:GetService("Workspace")

local STUDS_PER_METER = 1 / 0.28
local modes = { Walk = 3.1, Run = 8.4, Fly = 3.1, Swing = 3.1 }
local destinations = {}
local nativeCells = require(ServerStorage:WaitForChild("CampusNativeCells"))
local source = ReplicatedStorage:WaitForChild("CampusDestinations")
for _, place in ipairs(HttpService:JSONDecode(source.Value)) do
	if type(place.id) == "string" and type(place.x) == "number" and type(place.z) == "number" then
		destinations[place.id] = place
	end
end

local remote = Instance.new("RemoteEvent")
remote.Name = "CampusTravel"
remote.Parent = ReplicatedStorage
local players = {}

local function applyMode(player, mode)
	player:SetAttribute("CampusMode", mode)
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if humanoid then
		humanoid.WalkSpeed = modes[mode] * STUDS_PER_METER
	end
end

local function arrivalFloor(place, character)
	local origin = Vector3.new(place.x, place.y or 0, place.z) * STUDS_PER_METER
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { character }
	params.RespectCanCollide = true
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	local root = character:FindFirstChild("HumanoidRootPart")
	local clearance = math.max(2.8, humanoid.HipHeight + root.Size.Y / 2 + 0.4)
	local searchUp = 2.8 * STUDS_PER_METER
	for _, ring in ipairs({0, 3, 7.5, 14, 24, 36}) do
		local checks = if ring == 0 then 1 else 8
		for index = 1, checks do
			local angle = 2 * math.pi * index / checks
			local point = origin + Vector3.new(math.cos(angle) * ring, searchUp, math.sin(angle) * ring)
			local floor = Workspace:Raycast(point, Vector3.new(0, -searchUp - 12, 0), params)
			if floor and floor.Normal.Y >= 0.55 then
				local head = floor.Position + Vector3.new(0, 0.12, 0)
				if not Workspace:Raycast(head, Vector3.new(0, clearance + 2.2, 0), params) then
					local chest = floor.Position + Vector3.new(0, clearance, 0)
					local clear = true
					for _, direction in ipairs({ Vector3.xAxis, -Vector3.xAxis, Vector3.zAxis, -Vector3.zAxis }) do
						if Workspace:Raycast(chest, direction * math.max(1, root.Size.X * 0.52), params) then
							clear = false
							break
						end
					end
					if clear then return chest end
				end
			end
		end
	end
	return nil
end

local function directionFor(place)
	local yaw = math.rad(place.heading or 0)
	return Vector3.new(math.sin(yaw), 0, -math.cos(yaw))
end

local function visit(player, place, isSpawn)
	local state = players[player]
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if not (state and root and humanoid and humanoid.Health > 0) then return end
	state.ticket += 1
	local ticket = state.ticket
	state.pending = true
	local ready, problem = pcall(nativeCells.prepareAt, place.x, place.z)
	if not ready then
		state.pending = false
		warn("Campus collision could not be prepared for " .. place.id .. ": " .. tostring(problem))
		if not isSpawn then remote:FireClient(player, "message", "Could not load " .. place.name .. ". Try again.") end
		return
	end
	if state.ticket ~= ticket or player.Character ~= character or not root.Parent or humanoid.Health <= 0 then return end
	local position = arrivalFloor(place, character)
	if not position then
		state.pending = false
		if not isSpawn then remote:FireClient(player, "message", "No clear landing near " .. place.name .. ".") end
		return
	end
	if Workspace.StreamingEnabled and not isSpawn then
		pcall(function() player:RequestStreamAroundAsync(position, 2) end)
	end
	if state.ticket ~= ticket or player.Character ~= character or not root.Parent or humanoid.Health <= 0 then return end
	state.pending = false
	local facing = directionFor(place)
	local transform = CFrame.lookAt(position, position + facing)
	-- Move the root to the chosen clear point even if the character model has a custom pivot.
	character:PivotTo(transform * root.CFrame:ToObjectSpace(character:GetPivot()))
	root.AssemblyLinearVelocity = Vector3.zero
	root.AssemblyAngularVelocity = Vector3.zero
	player:SetAttribute("CampusDestination", place.id)
	remote:FireClient(player, "arrived", place.id, position, facing)
end

local function joined(player)
	if players[player] then return end
	local state = { lastTravel = -math.huge, lastMode = -math.huge, ticket = 0, pending = false }
	players[player] = state
	player:SetAttribute("CampusMode", "Walk")
	local function spawned(character)
		state.ticket += 1
		state.pending = false
		local humanoid = character:WaitForChild("Humanoid", 10)
		local root = character:WaitForChild("HumanoidRootPart", 10)
		if not humanoid or not root or player.Character ~= character then return end
		applyMode(player, "Walk")
		if destinations.yard then visit(player, destinations.yard, true) end
	end
	player.CharacterAdded:Connect(spawned)
	if player.Character then task.spawn(spawned, player.Character) end
end

remote.OnServerEvent:Connect(function(player, action, value)
	local state = players[player]
	if not state or type(value) ~= "string" or #value > 120 then return end
	local now = os.clock()
	if action == "visit" then
		local place = destinations[value]
		if not place or state.pending or now - state.lastTravel < 0.75 then return end
		state.lastTravel = now
		visit(player, place, false)
	elseif action == "mode" and modes[value] and now - state.lastMode >= 0.12 then
		state.lastMode = now
		applyMode(player, value)
	elseif action == "ready" and not state.clientReady then
		-- A fast server can complete the Yard spawn before the client's camera handler exists.
		state.clientReady = true
		local place = destinations[player:GetAttribute("CampusDestination")]
		local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
		if place and root then remote:FireClient(player, "arrived", place.id, root.Position, directionFor(place)) end
	end
end)
Players.PlayerAdded:Connect(joined)
Players.PlayerRemoving:Connect(function(player)
	if players[player] then players[player].ticket += 1 end
	players[player] = nil
end)
for _, player in ipairs(Players:GetPlayers()) do joined(player) end
