-- Exercise the actual client loader with the complete cells for both El Jefe's entrances.
-- Mesh/image service calls are instrumented; the numeric vectors, CFrames, zstd
-- decoder and complete Luau vertex/UV/index/instance logic execute in Lune.
local fs=require("@lune/fs")
local proc=require("@lune/process")
local serde=require("@lune/serde")
local r=require("@lune/roblox")
local luau=require("@lune/luau")
local dir,code=proc.args[1],proc.args[2]
local v3=r.Vector3
local body=fs.readFile(code)
local n;body,n=body:gsub("while true do","for demoStep=1,2 do")
assert(n==1,"Expected one outer streaming loop")
local stats={faces=0,images=0,colors=0,meshes=0,clones=0,tileVisible=0,doorPartMoves=0}
local hrp={Position=v3.new(-235,.9,-230)/.28}
local heartbeat, warnings,created=nil,{},{}
local waitFor=function()end
local char={FindFirstChild=function()return hrp end}
local work={WaitForChild=function()return nil end,SetAttribute=function(_,key,val)if key=="CampusVisualState" and val=="Detailed map" then stats.tileVisible+=1 end end}
local remote={InvokeServer=function(_,key) return key,false end}
local function noop()end
local function instance(kind)
    local part={ClassName=kind,Size=v3.one,Color=r.Color3.new(1,1,1),CFrame=r.CFrame.new(),Destroy=noop}
    function part:Clone()
        stats.clones+=1;local v=table.clone(self);table.insert(created,v);return v
    end
    table.insert(created,part);return part
end
local function mesh()
    local e={v=0,n=0,u=0,c=0,f=0,Destroy=noop,min=v3.new(1e8,1e8,1e8),max=v3.new(-1e8,-1e8,-1e8)}
    function e:AddVertex(pos)
        assert(pos.X==pos.X and pos.Z==pos.Z and pos.Magnitude<100000)
        self.min=self.min:Min(pos);self.max=self.max:Max(pos);self.v+=1;return self.v
    end
    function e:AddNormal(x)assert(math.abs(x.Magnitude-1)<.0001);self.n+=1;return self.n end
    function e:AddUV(uv)assert(uv.X==uv.X and uv.Y==uv.Y);self.u+=1;return self.u end
    function e:AddColor(_,a)assert(a==1);self.c+=1;stats.colors+=1;return self.c end
    function e:AddTriangle(i,j,k)
        assert(i~=j and j~=k and i~=k and math.max(i,j,k)<=self.v)
        self.f+=1;stats.faces+=1;return self.f
    end
    function e:SetFaceNormals(f,ids) assert(f==self.f and math.max(table.unpack(ids))<=self.n) end
    function e:SetFaceUVs(f,ids) assert(f==self.f and math.max(table.unpack(ids))<=self.u) end
    function e:SetFaceColors(f,ids) assert(f==self.f and math.max(table.unpack(ids))<=self.c) end
    return e
end
local services={
    AssetService={
        CreateEditableMesh=function()return mesh() end,
        CreateDataModelContentAsync=function(_,content)return r.Enum.CreateContentResult.Success,content end,
        CreateMeshPartAsync=function(_,content)
            assert(content.f>0 and content.f<=20000)
            local p=instance("MeshPart");p.Size=content.max-content.min;stats.meshes+=1;return p
        end,
        CreateEditableImage=function(_,spec)
            local im={Destroy=noop}
            function im:WritePixelsBuffer(_,size,buf)
                assert(size==spec.Size and buffer.len(buf)==4*size.X*size.Y and size.X<=1024 and size.Y<=1024)
                stats.images+=1
            end
            return im
        end
    },
    EncodingService={
        -- In the real place, validated StringValues supply the base64 wrapper.
        Base64Decode=function(_,key)return buffer.fromstring(fs.readFile(dir.."/payload/"..buffer.tostring(key)..".zst")) end,
        DecompressBuffer=function(_,raw)return buffer.fromstring(serde.decompress("zstd",buffer.tostring(raw))) end,
    },
    HttpService={JSONDecode=function(_,s)return serde.decode("json",s) end},
    ReplicatedStorage={WaitForChild=function()return remote end},
    Players={LocalPlayer={Character=char}},
    RunService={Heartbeat={Wait=noop,Connect=function(_,callback)heartbeat=callback;return {Disconnect=noop} end},IsStudio=function()return true end}
}
local env={game={GetService=function(_,k)return assert(services[k],k) end},workspace=work,
    Vector2=r.Vector2,Vector3=r.Vector3,CFrame=r.CFrame,Color3=r.Color3,Enum=r.Enum,
    Content={fromObject=function(obj)return obj end},Instance={new=instance},warn=function(...)table.insert(warnings,table.concat({...}," • "))end,
    task={wait=function()
        if heartbeat then
            local poses={};for _,p in created do poses[p]=p.CFrame end
            heartbeat(.25)
            local movement=0
            for p,pose in poses do if pose~=p.CFrame then movement+=1 end end
            assert(movement>0,"Door leaf material groups did not move at this entrance")
            stats.doorPartMoves+=movement
        end
        hrp.Position=v3.new(-241,.9,-257)/.28
    end}}
luau.load(luau.compile(body),{environment=env,injectGlobals=true})()
assert(#warnings==0,table.concat(warnings,"\n"))
assert(stats.tileVisible==2,"Both captured cells must fully publish")
assert(stats.meshes>0 and stats.faces>1000 and stats.images>5 and stats.clones>0 and stats.colors>0)
print(serde.encode("json",stats))
