local Players=game:GetService("Players")
local cells=require(game:GetService("ServerStorage"):WaitForChild("CampusNativeCells"))
local spawned=workspace:WaitForChild("Campus")
local unitsPerCell=64/.28
local touched={}
local active={}
local function key(x,z)return x..","..z end
-- Prepare one missing cell per worker. Destination teleports separately prioritize
-- their precise arrival. Hysteresis avoids recreating geometry at cell boundaries.
local demand={}
local function worker()
	while true do
		local job=table.remove(demand,1)
		if job and not active[job.key] then
			active[job.key]=true
			cells.load(job.key)
			active[job.key]=nil
		else task.wait(.1) end
	end
end
for _=1,2 do task.spawn(worker) end
while true do
	local wanted,keep={},{ }
	local now=os.clock()
	for _,p in Players:GetPlayers() do
		local root=p.Character and p.Character:FindFirstChild("HumanoidRootPart")
		if root then
			local x,z=root.Position.X/unitsPerCell,root.Position.Z/unitsPerCell
			local gx,gz=math.floor(x),math.floor(z)
			for a=gx-2,gx+2 do for b=gz-2,gz+2 do
				local k=key(a,b); local d=(x-a-.5)^2+(z-b-.5)^2
				if d<=5 then
					keep[k]=true; touched[k]=now
					if d<=2.9 and spawned:FindFirstChild(k) and not cells.loaded()[k] then
						wanted[k]=math.min(wanted[k] or math.huge,d)
					end
				end
			end end
		end
	end
	local pending={}
	for k,d in pairs(wanted) do table.insert(pending,{key=k,d=d}) end
	table.sort(pending,function(a,b)return a.d<b.d end)
	demand=pending
	for k in pairs(cells.loaded()) do
		if not touched[k] then touched[k]=now end
		if not keep[k] and now-touched[k]>12 then cells.unload(k);touched[k]=nil end
	end
	task.wait(.6)
end
