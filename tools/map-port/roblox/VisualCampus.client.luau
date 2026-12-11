-- Stream the actual photographed/city-model geometry over the solid walkable campus.
local Asset = game:GetService("AssetService")
local Encoding = game:GetService("EncodingService")
local Http = game:GetService("HttpService")
local Players = game:GetService("Players")
local Run = game:GetService("RunService")
local player = Players.LocalPlayer
local remote = game:GetService("ReplicatedStorage"):WaitForChild("CampusVisualChunk")
if not remote then return end

local function fetch(key)
    local fragments = {}
    for index = 1,999 do
        local value, more
        for _ = 1,16 do
            value, more = remote:InvokeServer(key,index)
            if value ~= false then break end
            task.wait(.12)
        end
        assert(typeof(value) == "string","Detail data not available at current position")
        fragments[index] = value
        if not more then
            local packed = Encoding:Base64Decode(buffer.fromstring(table.concat(fragments)))
            return Encoding:DecompressBuffer(packed,Enum.CompressionAlgorithm.Zstd)
        end
    end
    error("Invalid detail packet")
end

local ok,catalog = pcall(function() return Http:JSONDecode(buffer.tostring(fetch("catalog"))) end)
if not ok then warn("Campus detail catalog unavailable",catalog);return end
assert(catalog.version == 2)
local allowed,sample = pcall(function() return Asset:CreateEditableMesh() end)
if not allowed or not sample then
    workspace:SetAttribute("CampusVisualState","Native map")
    return
end
sample:Destroy()

local root = Instance.new("Folder")
root.Name = "Campus • streamed visual meshes"
root.Parent = workspace
local native = workspace:WaitForChild("Campus",30)
local studs = 1/catalog.metresPerStud
local cellSize = catalog.cellSize
local active, templates, images = {},{},{}
local nextYield = os.clock()
local function cooperate()
    if os.clock() > nextYield then Run.Heartbeat:Wait(); nextYield=os.clock()+.005 end
end
local function currentCell()
    local hrp=player.Character and player.Character:FindFirstChild("HumanoidRootPart")
    if not hrp then return nil end
    return math.floor(hrp.Position.X/(studs*cellSize)),math.floor(hrp.Position.Z/(studs*cellSize))
end
local function within(x,z,r)
    local px,pz=currentCell()
    return px and math.abs(px-x)<=r and math.abs(pz-z)<=r
end
local function color(rgb)
    return Color3.fromRGB(rgb[1],rgb[2],rgb[3])
end
local function tint(a,b)
    return Color3.new(a.R*b.R,a.G*b.G,a.B*b.B)
end

local function releaseImage(index)
    local rec = images[index]
    if not rec then return end
    rec.users-=1
    if rec.users==0 then
        if rec.image then rec.image:Destroy() end
        images[index]=nil
    end
end
local function getImage(index,lease)
    if not lease.images[index] then
        local rec=images[index]
        if not rec then
            local meta=catalog.images[index+1]
            local created, img=pcall(function()
                local img=Asset:CreateEditableImage({Size=Vector2.new(meta[1],meta[2])})
                if not img then return nil end
                -- Here the place embeds its own palette and optional lossless alpha plane.
                local did,reason=pcall(function()
                    local src=fetch("i_"..index)
                    local pixels=meta[1]*meta[2];local hasAlpha=buffer.readu8(src,0)~=0
                    assert(buffer.len(src)==769+pixels*(if hasAlpha then 2 else 1),"Invalid image packet")
                    local palette=table.create(256)
                    for j=0,255 do
                        local at=1+j*3
                        palette[j]=buffer.readu8(src,at)+buffer.readu8(src,at+1)*256+buffer.readu8(src,at+2)*65536
                    end
                    local rgba=buffer.create(4*pixels)
                    for j=0,pixels-1 do
                        local alpha=if hasAlpha then buffer.readu8(src,769+pixels+j) else 255
                        buffer.writeu32(rgba,4*j,palette[buffer.readu8(src,769+j)]+alpha*16777216)
                        if j%2048==0 then cooperate() end
                    end
                    img:WritePixelsBuffer(Vector2.zero,Vector2.new(meta[1],meta[2]),rgba)
                end)
                if not did then img:Destroy();error(reason) end
                return img
            end)
            rec={users=0,image=if created then img else nil}
            images[index]=rec
        end
        rec.users+=1;lease.images[index]=true
    end
    return images[index].image
end
local function release(lease)
    if lease.connection then lease.connection:Disconnect() end
    if lease.folder then lease.folder:Destroy() end
    for _,e in lease.geometry do e:Destroy() end
    for key in lease.templates do
        local rec=templates[key];rec.users-=1
        if rec.users==0 then
            rec.part:Destroy()
            release(rec.lease)
            templates[key]=nil
        end
    end
    for key in lease.images do releaseImage(key) end
end
local function newLease()
    return {geometry={},images={},templates={},doors={}}
end

local function makePart(b,at,lease)
    local mid=buffer.readu32(b,at);local m=catalog.materials[mid+1]
    local nv,nt=buffer.readu16(b,at+4),buffer.readu16(b,at+6)
    local flags=buffer.readu8(b,at+8);local uv=bit32.btest(flags,1);local vc=bit32.btest(flags,2)
    local function v3(offset)
        return Vector3.new(buffer.readf32(b,offset),buffer.readf32(b,offset+4),buffer.readf32(b,offset+8))
    end
    local size=v3(at+12)*studs;local center=v3(at+24)*studs
    local p=at+36;local n=p+nv*6;local u=n+nv*3;local c=u+(if uv then 16+nv*4 else 0)
    local faces=c+(if vc then nv*3 else 0);local finish=faces+nt*6
    assert(finish<=buffer.len(b) and nv>0 and nt>0,"Invalid mesh packet")
    local edit=assert(Asset:CreateEditableMesh(),"Editable mesh budget reached")
    table.insert(lease.geometry,edit)
    local vids,nids,uids,cids=table.create(nv),table.create(nv),table.create(nv),table.create(nv)
    local normalPool,colorPool={},{}
    local vertexPositions=table.create(nv)
    local qx,qy,qz,qu,qv=0,0,0,0,0
    local u0,v0,uw,vh=0,0,0,0
    if uv then u0,v0,uw,vh=buffer.readf32(b,u),buffer.readf32(b,u+4),buffer.readf32(b,u+8),buffer.readf32(b,u+12) end
    local function lane16(start,length,j)
        return buffer.readu8(b,start+j)+256*buffer.readu8(b,start+length+j)
    end
    for j=0,nv-1 do
        qx=(qx+lane16(p,nv,j))%65536
        qy=(qy+lane16(p+2*nv,nv,j))%65536
        qz=(qz+lane16(p+4*nv,nv,j))%65536
        local coord=Vector3.new(qx/65535-.5,qy/65535-.5,qz/65535-.5)
        vertexPositions[j]=coord*size;vids[j]=edit:AddVertex(vertexPositions[j])
        local xn,yn,zn=buffer.readi8(b,n+j),buffer.readi8(b,n+nv+j),buffer.readi8(b,n+2*nv+j)
        local ni=(xn+127)*65536+(yn+127)*256+zn+127
        if normalPool[ni]==nil then
            local normal=Vector3.new(xn,yn,zn)
            normalPool[ni]=edit:AddNormal(if normal.Magnitude>.000001 then normal.Unit else Vector3.yAxis)
        end
        nids[j]=normalPool[ni]
        if uv then
            qu=(qu+lane16(u+16,nv,j))%65536;qv=(qv+lane16(u+16+2*nv,nv,j))%65536
            uids[j]=edit:AddUV(Vector2.new(u0+uw*qu/65535,v0+vh*qv/65535))
        end
        if vc then
            local r,g,bl=buffer.readu8(b,c+j),buffer.readu8(b,c+nv+j),buffer.readu8(b,c+2*nv+j)
            local key=r*65536+g*256+bl
            if colorPool[key]==nil then colorPool[key]=edit:AddColor(Color3.fromRGB(r,g,bl),1) end
            cids[j]=colorPool[key]
        end
        if j%128==0 then cooperate() end
    end
    local i,addedFaces=0,0
    for f=0,nt-1 do
        i=(i+lane16(faces,nt,f))%65536
        local j=(i+lane16(faces+2*nt,nt,f))%65536
        local k=(i+lane16(faces+4*nt,nt,f))%65536
        if i==j or j==k or i==k or (vertexPositions[j]-vertexPositions[i]):Cross(vertexPositions[k]-vertexPositions[i]).Magnitude<1e-10 then
            continue
        end
        addedFaces+=1
        local face=edit:AddTriangle(vids[i],vids[j],vids[k])
        edit:SetFaceNormals(face,{nids[i],nids[j],nids[k]})
        if uv then edit:SetFaceUVs(face,{uids[i],uids[j],uids[k]}) end
        if vc then edit:SetFaceColors(face,{cids[i],cids[j],cids[k]}) end
        if f%100==0 then cooperate() end
    end
    if addedFaces==0 then
        table.remove(lease.geometry);edit:Destroy()
        local part=Instance.new("Part");part.Name="Degenerate source face"
        part.Anchored=true;part.CanCollide=false;part.CanQuery=false;part.CanTouch=false;part.Transparency=1
        part.CFrame=CFrame.new(center);return part,finish
    end
    local content=Content.fromObject(edit)
    -- Converting finished subsets back to immutable data frees the scarce editable pool.
    local converted,result,opaque=pcall(function() return Asset:CreateDataModelContentAsync(content) end)
    if converted and result==Enum.CreateContentResult.Success and opaque then content=opaque end
    local part=Asset:CreateMeshPartAsync(content,{CollisionFidelity=Enum.CollisionFidelity.Box})
    if converted and result==Enum.CreateContentResult.Success and opaque then
        table.remove(lease.geometry);edit:Destroy()
    end
    part.Name="Campus mesh";part.Anchored=true;part.CanCollide=false;part.CanTouch=false;part.CanQuery=false
    part.DoubleSided=m.double;part.Material=Enum.Material.SmoothPlastic;part.Transparency=1-m.opacity
    part.Color=color(m.color)
    if m.texture~=nil then
        local img=getImage(m.texture,lease)
        if img then
            part.TextureContent=Content.fromObject(img)
            -- TextureContent accepts EditableImage from a running experience.
            -- SurfaceAppearance.ColorMapContent itself is Studio/plugin-write only.
        else
            local avg=catalog.images[m.texture+1];part.Color=tint(part.Color,Color3.fromRGB(avg[3],avg[4],avg[5]))
        end
    end
    part.CFrame=CFrame.new(center)
    if m.hinge then
        local pivot=Vector3.new(m.hinge[1]*studs,0,m.hinge[2]*studs)
        table.insert(lease.doors,{part=part,closed=part.CFrame,pivot=pivot,sign=m.hinge[3],angle=0})
    end
    return part,finish
end
local function placedTemplate(tid,tile)
    local rec=templates[tid]
    if not rec then
        local held=newLease()
        local done,part=pcall(function()
            local raw=fetch("m_"..tid)
            local mesh,ending=makePart(raw,0,held)
            assert(ending==buffer.len(raw),"Invalid template length")
            return mesh
        end)
        if not done then release(held);error(part) end
        rec={part=part,lease=held,users=0}
        templates[tid]=rec
    end
    if not tile.templates[tid] then tile.templates[tid]=true;rec.users+=1 end
    return rec.part:Clone()
end
local function setFallback(lease,invisible)
    if not native then return end
    local model=native:FindFirstChild(lease.key)
    if not model then return end
    local function alter(part)
        if part:IsA("BasePart") and part:GetAttribute("KeepWithDetail")~=true then
            if invisible then
                if lease.hidden[part]==nil then lease.hidden[part]=part.LocalTransparencyModifier end
                part.LocalTransparencyModifier=1
            elseif lease.hidden[part]~=nil and part.Parent then
                part.LocalTransparencyModifier=lease.hidden[part]
            end
        end
    end
    if invisible then
        for _,obj in model:GetDescendants() do alter(obj) end
        lease.connection=model.DescendantAdded:Connect(alter)
    else
        if lease.connection then lease.connection:Disconnect();lease.connection=nil end
        for part,original in lease.hidden do
            if part.Parent and part:IsA("BasePart") then part.LocalTransparencyModifier=original end
        end
    end
end
local function loadCell(x,z)
    local lease=newLease();lease.folder=Instance.new("Model");lease.key=x..","..z;lease.hidden={}
    lease.folder.Name=lease.key
    local done,err=pcall(function()
        local b=fetch("t_"..x.."_"..z)
        assert(buffer.readstring(b,0,4)=="HSV2","Invalid cell header")
        local count,instances=buffer.readu32(b,4),buffer.readu32(b,8);local at=12
        for _=1,count do
            if not within(x,z,2) then error("Moved away from cell") end
            local part,nextAt=makePart(b,at,lease);at=nextAt;part.Parent=lease.folder
            cooperate()
        end
        for j=1,instances do
            local tid=buffer.readu32(b,at);at+=4
            if not within(x,z,2) then error("Moved away from cell") end
            local part=placedTemplate(tid,lease)
            local function col(offset)
                return Vector3.new(buffer.readf32(b,at+offset),buffer.readf32(b,at+offset+16),buffer.readf32(b,at+offset+32))
            end
            local ax,ay,az,p=col(0),col(4),col(8),col(12)
            part.Size=part.Size*Vector3.new(ax.Magnitude,ay.Magnitude,az.Magnitude)
            part.CFrame=CFrame.fromMatrix(p*studs,ax.Unit,ay.Unit,az.Unit)
            part.Color=tint(part.Color,Color3.fromRGB(buffer.readu8(b,at+48),buffer.readu8(b,at+49),buffer.readu8(b,at+50)))
            part.Parent=lease.folder;at+=52
            if j%16==0 then cooperate() end
        end
        assert(at==buffer.len(b),"Invalid cell size")
        lease.folder.Parent=root
        setFallback(lease,true)
    end)
    if not done then setFallback(lease,false);release(lease);return nil,err end
    return lease
end
local function unload(key,lease)
    setFallback(lease,false);release(lease);active[key]=nil
end

Run.Heartbeat:Connect(function(dt)
    local center=player.Character and player.Character:FindFirstChild("HumanoidRootPart")
    if not center then return end
    for _,cell in active do
        for _,door in cell.doors do
            local pos=center.Position
            local d=Vector2.new(pos.X-door.pivot.X,pos.Z-door.pivot.Z).Magnitude
            local target=if d<3.3*studs and pos.Y<4.5*studs then 1.53 else 0
            local advance=math.clamp(target-door.angle,-4.1*dt,4.1*dt)
            if advance~=0 then
                door.angle+=advance
                door.part.CFrame=CFrame.new(door.pivot)*CFrame.Angles(0,door.angle*door.sign,0)*CFrame.new(-door.pivot)*door.closed
            end
        end
    end
end)

local failures={};local directions={{0,0},{0,-1},{1,0},{-1,0},{0,1},{1,1},{-1,1},{1,-1},{-1,-1}}
workspace:SetAttribute("CampusVisualState","Loading local detail")
while true do
    local x,z=currentCell()
    if x then
        for key,state in active do
            if not within(state.x,state.z,1) then unload(key,state) end
        end
        local size=0;for _ in active do size+=1 end
        for _,delta in directions do
            local cx,cz=x+delta[1],z+delta[2];local key=cx..","..cz
            if not active[key] and catalog.cells["t_"..cx.."_"..cz] and os.clock()>(failures[key] or 0) then
                local cell,err=loadCell(cx,cz)
                if cell then
                    cell.x=cx;cell.z=cz;active[key]=cell
                    workspace:SetAttribute("CampusVisualState","Detailed map")
                else
                    -- Keep native geometry visible when a device reaches its editable-mesh budget.
                    failures[key]=os.clock()+30
                    workspace:SetAttribute("CampusVisualState",if size>0 then "Detailed map" else "Native map")
                    if Run:IsStudio() then warn("Campus detail cell "..key,err) end
                end
                break
            end
        end
    end
    task.wait(.25)
end
