local r=require("@lune/roblox");local fs=require("@lune/fs");local args=require("@lune/process").args
local m=r.deserializeModel(fs.readFile(args[1]))
assert(#m==1 and m[1]:IsA("Model") and m[1]:FindFirstChild("Packets"))
fs.writeFile(args[2],r.serializeModel(m))
local saved=r.deserializeModel(fs.readFile(args[2]))
assert(saved[1].Name==m[1].Name and #saved[1].Packets:GetChildren()==#m[1].Packets:GetChildren())
