-- Exercise the real owner-model mounting script using the models in the kit.
-- Lune provides the Roblox instance and property codec. The asset loader here
-- reads model files instead of touching an account or the Roblox network.
local r=require("@lune/roblox")
local fs=require("@lune/fs")
local proc=require("@lune/process")
local serde=require("@lune/serde")
local luau=require("@lune/luau")
r.implementMethod("Instance","WaitForChild",function(self,name)return assert(self:FindFirstChild(name),name) end)
local dir=proc.args[1]
local root=r.deserializePlace(fs.readFile(dir.."/Harvard-Simulator-Launch.rbxl"))
local ss=root:GetService("ServerStorage")
local manifest=serde.decode("json",fs.readFile(dir.."/Models/packs.json"))
local warned={}
local api={
	ServerStorage=ss,
	HttpService={JSONDecode=function(_,t)return serde.decode("json",t) end},
	InsertService={LoadAsset=function(_,id)
		local file=dir.."/Models/"..manifest[id].file
		local bytes=fs.readFile(file)
		assert(#bytes==manifest[id].bytes and serde.hash("sha256",bytes)==manifest[id].sha256)
		local loaded=r.deserializeModel(bytes)
		local wrapper=r.Instance.new("Model");loaded[1].Parent=wrapper
		return wrapper
	end},
	EncodingService={ComputeStringHash=function(_,input)
		local hex=serde.hash("sha256",input)
		return (hex:gsub("..",function(h)return string.char(tonumber(h,16))end))
	end}
}
local env={game={GetService=function(_,service)return assert(api[service],service) end},Instance=r.Instance,Enum=r.Enum,task={wait=function()end},warn=function(v) table.insert(warned,v) end}
local src=root:GetService("ServerScriptService"):FindFirstChild("Mount owner campus models").Source
local function run()
	luau.load(luau.compile(src),{environment=env,injectGlobals=true})()
end
run()
assert(not ss:FindFirstChild("CampusVisualData") and #warned>0,"Empty account IDs should leave the offline campus available")
table.clear(warned)
local total=0
for i,p in manifest do ss.CampusVisualPackIds[p.name].Value=i;total+=#p.entries end
run()
assert(#warned==0,table.concat(warned,"\n"))
assert(ss:FindFirstChild("CampusVisualData") and #ss.CampusVisualData:GetChildren()==total)
print("Verified",#manifest,"saved owner assets and cryptographic integrity of",total,"payloads using the launch place's embedded mount script.")
