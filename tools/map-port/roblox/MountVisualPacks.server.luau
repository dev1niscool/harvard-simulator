-- Load only packed StringValues from models that the experience owner published.
-- Models received from InsertService stay outside the DataModel. Their instances
-- are never parented into a running service.
local storage=game:GetService("ServerStorage")
local insert=game:GetService("InsertService")
local http=game:GetService("HttpService")
local encoding=game:GetService("EncodingService")
local manifest=storage:WaitForChild("CampusPackManifest"):GetChildren()
table.sort(manifest,function(a,b)return a.Name<b.Name end)
local json={}
for i,part in manifest do json[i]=part.Value end
local entries=http:JSONDecode(table.concat(json))
local ids=storage:WaitForChild("CampusVisualPackIds")
local revision=storage:WaitForChild("SourceRevision").Value
local function getModel(assetId)
	for attempt=1,3 do
		local ok,model=pcall(insert.LoadAsset,insert,assetId)
		if ok and model then return model end
		if attempt<3 then task.wait(2^attempt) else error("Cannot load owner asset "..assetId..": "..tostring(model)) end
	end
end
local function mount()
	local assembled=Instance.new("Folder")
	assembled.Name="CampusVisualData"
	for _,pack in ipairs(entries) do
		local id=ids:FindFirstChild(pack.name)
		if not id or id.Value<=0 or id.Value%1~=0 then
			assembled:Destroy()
			warn("Campus is running the local native geometry. Set your pack asset IDs in ServerStorage.CampusVisualPackIds to enable all captured mesh detail.")
			return
		end
	end
	for _,pack in ipairs(entries) do
		local imported=getModel(ids[pack.name].Value)
		local model=if imported.Name==pack.name then imported else imported:FindFirstChild(pack.name)
		assert(model and model:IsA("Model"),"Wrong owner model for "..pack.name)
		local version=model:FindFirstChild("SourceRevision")
		assert(version and version:IsA("StringValue") and version.Value==revision,"Mismatched campus revision")
		local files=model:FindFirstChild("Packets")
		assert(files and #files:GetChildren()==#pack.entries,"Incomplete model "..pack.name)
		for _,entry in ipairs(pack.entries) do
			local source=files:FindFirstChild(entry[1])
			assert(source and source:IsA("Folder") and not assembled:FindFirstChild(entry[1]),"Unrecognized visual packet "..entry[1])
			local result=Instance.new("Folder");result.Name=entry[1]
			local count=0
			for _,value in source:GetChildren() do
				assert(value:IsA("StringValue") and value.Name:match("^%d%d%d$") and #value.Value<=116000,"Invalid campus chunk")
				local copy=Instance.new("StringValue");copy.Name=value.Name;copy.Value=value.Value;copy.Parent=result
				count+=#value.Value
			end
			assert(count==entry[2],"Incomplete packet "..entry[1])
			-- Hash the encoded payload in its canonical chunk order; referenced
			-- material and geometry chunks cannot accidentally mix revisions.
			local chunks=result:GetChildren();table.sort(chunks,function(a,b)return a.Name<b.Name end)
			local strings={}
			for i,ch in ipairs(chunks) do strings[i]=ch.Value end
			local digest=encoding:ComputeStringHash(table.concat(strings),Enum.HashAlgorithm.Sha256)
			-- EncodingService returns the raw digest bytes. Compare their hex representation.
			local hex=string.gsub(digest,".",function(c) return string.format("%02x",string.byte(c)) end)
			assert(hex==entry[3],"Visual packet digest differs for "..entry[1])
			result.Parent=assembled
		end
		imported:Destroy()
	end
	assembled.Parent=storage
end
local ok,reason=pcall(mount)
if not ok then warn("Campus mesh packs could not be mounted. The native campus remains playable. "..tostring(reason)) end
