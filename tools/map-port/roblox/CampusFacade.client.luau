-- Lightweight window treatment for the offline native brick and concrete shells.
-- The full captured visual layer replaces these panels when available.
local Players=game:GetService("Players")
local player=Players.LocalPlayer
local atlas=workspace:WaitForChild("Campus")
local shown={}
local function pane(parent,x,y,w,h,color)
	local a=Instance.new("Frame")
	a.BorderSizePixel=0;a.BackgroundColor3=color
	a.Position=UDim2.fromScale(x,y);a.Size=UDim2.fromScale(w,h);a.Parent=parent
	return a
end
local function decorate(wall)
	local ui=Instance.new("SurfaceGui")
	ui.Name="Native windows";ui.Adornee=wall;ui.Face=Enum.NormalId.Front;ui.PixelsPerStud=8
	ui.SizingMode=Enum.SurfaceGuiSizingMode.PixelsPerStud;ui.LightInfluence=.93
	ui.AlwaysOnTop=false;ui.MaxDistance=210;ui.ZOffset=.15
	local cols=math.clamp(math.floor(wall.Size.X/10.8),1,24)
	local rows=math.clamp(math.floor(wall.Size.Y/11.4),1,9)
	local masonry=wall.Material==Enum.Material.Brick
	for j=1,rows do for i=1,cols do
		local w=.43/cols;local h=.5/rows
		local x=(i-.5)/cols-w*.5;local y=(j-.45)/rows-h*.5
		local trim=masonry and Color3.fromRGB(194,177,147) or Color3.fromRGB(109,109,102)
		local edge=pane(ui,x,y,w,h,trim)
		local glass=pane(edge,.07,.035,.86,.93,Color3.fromRGB(71+((i+j)%3)*6,86+((i*3+j)%4)*5,91+((i+j*5)%3)*5))
		pane(glass,.46,0,.065,1,trim);pane(glass,0,.50,1,.06,trim)
	end end
	ui.Parent=player:WaitForChild("PlayerGui");return ui
end
while true do
	local camera=workspace.CurrentCamera
	if camera then
		local at=camera.CFrame.Position;local gx,gz=math.floor(at.X*.28/64),math.floor(at.Z*.28/64)
		local nearby={}
		for x=gx-1,gx+1 do for z=gz-1,gz+1 do
			local tile=atlas:FindFirstChild(x..","..z)
			local detail=tile and tile:FindFirstChild("NativeGeometry")
			if detail then for _,p in detail:GetChildren() do
				if p:IsA("BasePart") and p:GetAttribute("CampusFacade") and p.LocalTransparencyModifier<.5 then
					local d=(p.Position-at).Magnitude
					if d<190 then table.insert(nearby,{p,d}) end
				end
			end end
		end end
		table.sort(nearby,function(a,b) return a[2]<b[2] end)
		local keep={}
		for i=1,math.min(#nearby,28) do local p=nearby[i][1];keep[p]=true;if not shown[p] then shown[p]=decorate(p) end end
		for p,ui in pairs(shown) do if not keep[p] then ui:Destroy();shown[p]=nil end end
	end
	task.wait(.65)
end
