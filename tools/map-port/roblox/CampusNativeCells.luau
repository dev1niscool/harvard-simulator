-- The place opens with an editable city overview. Exact surveyed roof planes,
-- grounded paths and native fallback shapes stream from local place data.
local RunService = game:GetService("RunService")
local ServerStorage = game:GetService("ServerStorage")
local Encoding = game:GetService("EncodingService")
local Http = game:GetService("HttpService")
local atlas = workspace:WaitForChild("Campus")
local data = ServerStorage:WaitForChild("CampusNativeData")
local schema = Http:JSONDecode(data.Index.Value)
local units = 1 / 0.28
local loaded, building, retainedOverview = {}, {}, {}
local material = {}
for i, name in ipairs(schema.materials) do material[i] = Enum.Material[name] end
local M = {}
local function cellAt(x, z)
	return math.floor(x / 64) .. "," .. math.floor(z / 64)
end
M.cellAt = cellAt

local function makePart(buf, n)
	local kind = buffer.readu8(buf, n)
	local flags = buffer.readu8(buf, n + 2)
	local part = Instance.new(if kind == 3 then "WedgePart" else "Part")
	if kind == 1 then part.Shape = Enum.PartType.Ball elseif kind == 2 then part.Shape = Enum.PartType.Cylinder end
	part.Name = schema.names[buffer.readu16(buf, n + 8) + 1]
	part.Color = Color3.fromRGB(buffer.readu8(buf,n+4),buffer.readu8(buf,n+5),buffer.readu8(buf,n+6))
	part.Material = material[buffer.readu8(buf, n+1) + 1]
	part.Transparency = buffer.readu8(buf, n+3) / 255
	part.Anchored = true
	part.CanCollide = bit32.band(flags,1)~=0
	part.CanTouch = false
	part.CanQuery = part.CanCollide
	part.CastShadow = bit32.band(flags,2)==0
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	if bit32.band(flags,4)~=0 then part:SetAttribute("CampusFacade",true) end
	local function f(i) return buffer.readf32(buf,n+14+i*4) end
	part.Size = Vector3.new(f(3),f(4),f(5))*units
	part.CFrame = CFrame.new(f(0)*units,f(1)*units,f(2)*units,
		f(6),f(7),f(8),f(9),f(10),f(11),f(12),f(13),f(14))
	return part
end

local function decode(node)
	local blocks=node:GetChildren()
	table.sort(blocks,function(a,b) return a.Name<b.Name end)
	local strings=table.create(#blocks)
	for index,value in ipairs(blocks) do strings[index]=value.Value end
	local compressed=Encoding:Base64Decode(buffer.fromstring(table.concat(strings)))
	return Encoding:DecompressBuffer(compressed,Enum.CompressionAlgorithm.Zstd)
end

function M.load(key)
	local tile=atlas:FindFirstChild(key)
	local node=data:FindFirstChild(key)
	if not tile or not node then return false end
	if loaded[key] then return true end
	if building[key] then
		repeat task.wait() until not building[key]
		return loaded[key]~=nil
	end
	building[key]=true
	local detail=tile:FindFirstChild("NativeGeometry")
	local success,reason=pcall(function()
		if not detail then
			local buf=decode(node)
			detail=Instance.new("Model")
			detail.Name="NativeGeometry"
			detail:SetAttribute("CampusFallback",true)
			local deadline=os.clock()+.0025
			for offset=0,buffer.len(buf)-schema.recordBytes,schema.recordBytes do
				local part=makePart(buf,offset)
				part.Parent=detail
				if os.clock()>deadline then task.wait(); deadline=os.clock()+.0025 end
			end
			detail.Parent=tile
		end
		local overview=tile:FindFirstChild("Overview") or ServerStorage.CampusInitialOverview:FindFirstChild(key)
		if overview then overview.Parent=nil; retainedOverview[key]=overview end
		loaded[key]=detail
	end)
	building[key]=nil
	if not success then
		if detail then detail:Destroy() end
		warn("Campus cell "..key.." could not load: "..tostring(reason))
		return false
	end
	return true
end

function M.prepareAt(x,z)
	local key=cellAt(x,z)
	local ok=M.load(key)
	if not ok and data:FindFirstChild(key) then error("Could not prepare "..key) end
end
function M.loaded() return loaded end
function M.unload(key)
	if building[key] then return end
	local tile=atlas:FindFirstChild(key)
	if not tile then return end
	local detail=loaded[key] or tile:FindFirstChild("NativeGeometry")
	local overview=retainedOverview[key]
	if overview then overview.Name="Overview";overview.Parent=tile;retainedOverview[key]=nil end
	if detail then detail:Destroy() end
	loaded[key]=nil
end

-- Studio Command Bar examples: prepareAt(xMetres,zMetres) to edit one cell,
-- or bake() to expand all native cells into the edit tree before saving a copy.
function M.bake()
	assert(RunService:IsStudio() and not RunService:IsRunning(),"Bake in Studio Edit mode")
	for _,tile in atlas:GetChildren() do M.load(tile.Name) end
end
return M
