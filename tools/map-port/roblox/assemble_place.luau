-- Use rbx-dom's reflection-backed Studio serializer, common to Lune and Rojo.
local roblox=require("@lune/roblox")
local fs=require("@lune/fs")
local process=require("@lune/process")
local serde=require("@lune/serde")
local args=process.args
local work=args[2]
local root=roblox.deserializePlace(fs.readFile(args[1]))
local ws=root:GetService("Workspace")
local atlas=ws.Campus
local ss=root:GetService("ServerStorage")
local S=1/.28
local spec=serde.decode("json",fs.readFile(work.."/place-spec.json"))
local native=serde.decode("json",fs.readFile(work.."/native-index.json"))
local overview=serde.decode("json",fs.readFile(work.."/overview-index.json"))
local vector,color,frame=roblox.Vector3,roblox.Color3,roblox.CFrame
local function new(class,name,parent)
	local obj=roblox.Instance.new(class);obj.Name=name;obj.Parent=parent;return obj
end
local function tile(k)
	local obj=atlas:FindFirstChild(k)
	if not obj then obj=new("Model",k,atlas);obj:SetAttribute("CampusFallback",true) end
	return obj
end
local function holder(parent,name)
	return parent:FindFirstChild(name) or new("Model",name,parent)
end
local materials={}
for _,m in native.materials do table.insert(materials,roblox.Enum.Material[m]) end
local function make(buf,n,index,coarse,parent)
	local kind=buffer.readu8(buf,n)
	local flags=buffer.readu8(buf,n+2)
	local p=roblox.Instance.new(if kind==3 then "WedgePart" else "Part")
	p.Name=index.names[buffer.readu16(buf,n+8)+1]
	if kind==1 then p.Shape=roblox.Enum.PartType.Ball elseif kind==2 then p.Shape=roblox.Enum.PartType.Cylinder end
	p.Color=color.fromRGB(buffer.readu8(buf,n+4),buffer.readu8(buf,n+5),buffer.readu8(buf,n+6))
	p.Material=materials[buffer.readu8(buf,n+1)+1]
	p.Transparency=buffer.readu8(buf,n+3)/255
	p.Anchored=true;p.CanCollide=not coarse and bit32.band(flags,1)~=0;p.CanQuery=p.CanCollide;p.CanTouch=false
	p.CastShadow=bit32.band(flags,2)==0
	p.TopSurface=roblox.Enum.SurfaceType.Smooth;p.BottomSurface=roblox.Enum.SurfaceType.Smooth
	if not coarse and bit32.band(flags,4)~=0 then p:SetAttribute("CampusFacade",true) end
	local function f(i) return buffer.readf32(buf,n+14+i*4) end
	p.Size=vector.new(f(3),f(4),f(5))*S
	p.CFrame=frame.new(f(0)*S,f(1)*S,f(2)*S,f(6),f(7),f(8),f(9),f(10),f(11),f(12),f(13),f(14))
	p.Parent=parent;return p
end
local start=spec.start
local sx,sz=math.floor(start.x/64),math.floor(start.z/64)
local function key(x,z) return x..","..z end
local function processRecords(name,index,coarse)
	local cache={}
	local buf=buffer.fromstring(fs.readFile(work.."/"..name..".bin"))
	local nParts=0
	for n=0,buffer.len(buf)-native.recordBytes,native.recordBytes do
		local x,z=buffer.readi16(buf,n+10),buffer.readi16(buf,n+12)
		local k=key(x,z)
		local ground=not coarse and index.names[buffer.readu16(buf,n+8)+1]=="Ground"
		local near=math.abs(x-sx)+math.abs(z-sz)<=1
		if ground then
			make(buf,n,index,false,ws.CampusFoundation)
		elseif coarse or near then
			if not cache[k] then
				if coarse and near then cache[k]=holder(ss.CampusInitialOverview,k);tile(k)
				else cache[k]=holder(tile(k),if coarse then "Overview" else "NativeGeometry") end
			end
			make(buf,n,index,coarse,cache[k]);nParts+=1
		end
	end
	return nParts
end
local coarse=processRecords("overview",overview,true)
-- Also create edit-tree handles for measured cells with no distant proxy.
for _,node in ss.CampusNativeData:GetChildren() do if node:IsA("Folder") then tile(node.Name) end end
local initial=processRecords("native-parts",native,false)
local spawn=new("SpawnLocation","Harvard Yard",ws)
spawn.CFrame=frame.new(start.x*S,-.18,start.z*S)
spawn.Size=vector.new(8,.2,8);spawn.Neutral=true;spawn.Anchored=true;spawn.Transparency=1
spawn.CanCollide=false;spawn.CanTouch=false;spawn.CanQuery=false;spawn.Duration=0
local camera=new("Camera","Harvard Yard overview",ws)
camera.CFrame=frame.lookAt(vector.new(52,81,-213)*S,vector.new(-5,5,-391)*S)
camera.Focus=frame.new(vector.new(-5,5,-391)*S)
ws.CurrentCamera=camera
fs.writeFile(args[3],roblox.serializePlace(root))
print("Wrote",coarse,"editable distant parts and",initial,"initial detailed pieces, with",#atlas:GetChildren(),"spatial cells.")
