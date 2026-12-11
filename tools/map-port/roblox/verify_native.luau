-- Read the produced Roblox binary with rbx-dom; execute the ACTUAL embedded
-- cell decoder for named source positions with Lune's Roblox datatypes.
local engine=require("@lune/roblox")
local fs=require("@lune/fs")
local serde=require("@lune/serde")
local proc=require("@lune/process")
local luau=require("@lune/luau")
engine.implementMethod("Instance","WaitForChild",function(self,name) return assert(self:FindFirstChild(name),name) end)
local data=engine.deserializePlace(fs.readFile(proc.args[1]))
local ws=data:GetService("Workspace")
local ss=data:GetService("ServerStorage")
local rs=data:GetService("ReplicatedStorage")
assert(ws.StreamingEnabled,"Place disabled native instance streaming")
local dest=serde.decode("json",rs.CampusDestinations.Value)
local byId={};for _,p in dest do assert(not byId[p.id]);byId[p.id]=p end
assert(#dest==331 and byId["annenberg-dining"] and byId['el-jefes'] and byId.mather)
local digits="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
local lookup={}
for i=1,#digits do lookup[digits:byte(i)]=i-1 end
local function decode64(input)
 local text=buffer.tostring(input)
 local out=buffer.create(math.floor(#text/4)*3-(if text:sub(-2)=="==" then 2 elseif text:sub(-1)=="=" then 1 else 0))
 local n=0
 for i=1,#text,4 do
  local a,b,c,d=text:byte(i,i+3)
  local v=lookup[a]*262144+lookup[b]*4096+(lookup[c] or 0)*64+(lookup[d] or 0)
  for _,shift in {16,8,0} do
   if n<buffer.len(out) then buffer.writeu8(out,n,bit32.band(bit32.rshift(v,shift),255));n+=1 end
  end
 end
 return out
end
local Encoding={
	Base64Decode=function(_,bytes)return decode64(bytes) end,
	DecompressBuffer=function(_,bytes)return buffer.fromstring(serde.decompress("zstd",buffer.tostring(bytes))) end
}
local services={HttpService={JSONDecode=function(_,s)return serde.decode("json",s) end},
	EncodingService=Encoding,ServerStorage=ss,RunService={IsStudio=function()return true end,IsRunning=function() return false end}}
local proxy={GetService=function(_,name)return assert(services[name],name)end}
local env={game=proxy,workspace=ws,task={wait=function()end},Instance=engine.Instance,Enum=engine.Enum,
	Vector3=engine.Vector3,Color3=engine.Color3,CFrame=engine.CFrame,warn=warn}
local src=ss.CampusNativeCells.Source
local fn=luau.load(luau.compile(src),{debugName="StoredCampusNativeCells",environment=env,injectGlobals=true})
local module=fn()
local total=0
for _,id in {'yard','kirkland','mather','el-jefes','el-jefes-jfk','memorial-hall','annenberg-dining','science-center','dunster'} do
	local at=assert(byId[id],id)
	local key=module.cellAt(at.x,at.z)
	local parent=assert(ws.Campus:FindFirstChild(key),id)
	module.prepareAt(at.x,at.z)
	local detail=assert(parent:FindFirstChild('NativeGeometry'),id)
	local initial=#detail:GetChildren()
	assert(initial>0 and not parent:FindFirstChild('Overview'))
	for i,obj in detail:GetChildren() do
		assert(obj.Anchored and obj.Size.X>=.049 and obj.Size.Y>=.049 and obj.Size.Z>=.049)
		assert(obj.CFrame.Position.Magnitude<8000)
		if i>16 then break end
	end
	module.unload(key)
	assert(not parent:FindFirstChild("NativeGeometry"))
	module.prepareAt(at.x,at.z)
	assert(#parent.NativeGeometry:GetChildren()==initial)
	print(id,key,initial)
	total+=initial
end
local packs=ss:FindFirstChild("CampusVisualData")
print("Native rbxl readback and module round-trip passed",#dest,"destinations",#ws.Campus:GetChildren(),"cells",total,"sampled physical parts; visual payload",if packs then #packs:GetChildren() else 0)
