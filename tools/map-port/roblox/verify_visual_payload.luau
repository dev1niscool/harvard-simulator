-- Every StringValue chunk in the resulting binary place must map to the
-- expected visual packet. This catches partial and mixed-profile releases.
local r=require("@lune/roblox")
local fs=require("@lune/fs")
local proc=require("@lune/process")
local serde=require("@lune/serde")
local args=proc.args
local file=r.deserializePlace(fs.readFile(args[1]))
local expected=serde.decode("json",fs.readFile(args[2]))
local data=file:GetService("ServerStorage").CampusVisualData
local count=0
for _,packet in data:GetChildren() do
	local chunks=packet:GetChildren()
	table.sort(chunks,function(a,b)return a.Name<b.Name end)
	local values={}
	for i,v in chunks do assert(v.Name==string.format("%03d",i) and v:IsA("StringValue"));values[i]=v.Value end
	assert(expected[packet.Name]==serde.hash("sha256",table.concat(values)),packet.Name)
	expected[packet.Name]=nil;count+=1
end
assert(next(expected)==nil,"Missing captured packets")
print("Saved place matches every one of",count,"expected full-campus rendering packets.")
