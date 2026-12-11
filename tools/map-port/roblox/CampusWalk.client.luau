-- StarterPlayerScripts. Roblox's built-in thumbstick, camera and character stay active.
local Players = game:GetService("Players")
local Workspace = game:GetService("Workspace")
local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local HttpService = game:GetService("HttpService")
local UserInput = game:GetService("UserInputService")
local GuiService = game:GetService("GuiService")
local Actions = game:GetService("ContextActionService")
local RunService = game:GetService("RunService")

local player = Players.LocalPlayer
local STUDS_PER_METER = 1 / 0.28
local destinations = HttpService:JSONDecode(ReplicatedStorage:WaitForChild("CampusDestinations").Value)
local remote = ReplicatedStorage:WaitForChild("CampusTravel")
local mapData = {bounds = {-927.73, -1522.51, 591.12, 733.47}, shore = {}, roads = {}}
local mapSource = ReplicatedStorage:FindFirstChild("CampusMap")
if mapSource then
	local ok, value = pcall(HttpService.JSONDecode, HttpService, mapSource.Value)
	if ok and type(value.bounds) == "table" then mapData = value end
end

local color = {
	crimson = Color3.fromRGB(123, 33, 54), ink = Color3.fromRGB(44, 35, 33),
	paper = Color3.fromRGB(251, 248, 240), pale = Color3.fromRGB(237, 228, 210),
	line = Color3.fromRGB(205, 193, 174), moss = Color3.fromRGB(70, 100, 79),
	water = Color3.fromRGB(102, 150, 161), white = Color3.fromRGB(255, 253, 248),
}
local function element(class, parent, properties)
	local object = Instance.new(class)
	for key, value in pairs(properties) do object[key] = value end
	object.Parent = parent
	return object
end
local function round(object, radius)
	return element("UICorner", object, {CornerRadius = UDim.new(0, radius)})
end
local function outlined(object)
	return element("UIStroke", object, {Color = color.line, Thickness = 1, Transparency = 0.30, ApplyStrokeMode = Enum.ApplyStrokeMode.Border})
end
local function label(parent, content, size, height, font)
	return element("TextLabel", parent, {
		Text = content, Size = UDim2.new(1, 0, 0, height), Font = font or Enum.Font.Gotham,
		TextSize = size, TextColor3 = color.ink, TextXAlignment = Enum.TextXAlignment.Left,
		BackgroundTransparency = 1, TextTruncate = Enum.TextTruncate.AtEnd,
	})
end
local function button(parent, content, width, height, active)
	local b = element("TextButton", parent, {
		Text = content, Size = UDim2.fromOffset(width, height), BorderSizePixel = 0,
		BackgroundColor3 = if active then color.crimson else color.paper,
		TextColor3 = if active then color.white else color.ink,
		TextSize = 14, Font = Enum.Font.GothamMedium, Selectable = true,
		TextTruncate = Enum.TextTruncate.AtEnd,
	})
	round(b, 8)
	return b
end

local gui = element("ScreenGui", player:WaitForChild("PlayerGui"), {
	Name = "CampusExplorer", ResetOnSpawn = false, DisplayOrder = 5,
	ZIndexBehavior = Enum.ZIndexBehavior.Sibling, IgnoreGuiInset = false,
})
local dock = element("Frame", gui, {
	Name = "CampusControls", Position = UDim2.fromOffset(10, 7), Size = UDim2.fromOffset(237, 43),
	BackgroundColor3 = color.paper, BorderSizePixel = 0,
})
round(dock, 10)
outlined(dock)
local placesButton = button(dock, "Places", 81, 35, true)
placesButton.Position = UDim2.fromOffset(4, 4)
local modeButton = button(dock, "Walk", 70, 35)
modeButton.Position = UDim2.fromOffset(88, 4)
local lightButton = button(dock, "Day", 70, 35)
lightButton.Position = UDim2.fromOffset(161, 4)

local toast = label(gui, "", 14, 36, Enum.Font.GothamMedium)
toast.Visible = false
toast.AnchorPoint = Vector2.new(0.5, 0)
toast.Position = UDim2.new(0.5, 0, 0, 54)
toast.BackgroundTransparency = 0.06
toast.BackgroundColor3 = color.ink
toast.TextColor3 = color.white
toast.TextXAlignment = Enum.TextXAlignment.Center
toast.Size = UDim2.new(1, -22, 0, 45)
toast.TextWrapped = true
toast.TextTruncate = Enum.TextTruncate.None
element("UISizeConstraint", toast, {MaxSize = Vector2.new(475, 45)})
round(toast, 8)
local noticeId = 0
local function notice(message)
	noticeId += 1
	local ticket = noticeId
	toast.Text = message
	toast.Visible = true
	task.delay(3.0, function() if ticket == noticeId then toast.Visible = false end end)
end

local panel = element("Frame", gui, {
	Name = "Places", Position = UDim2.fromOffset(10, 55),
	Size = UDim2.new(1, -20, 1, -66), BackgroundColor3 = color.paper, BorderSizePixel = 0,
	Visible = false, SelectionGroup = true, ClipsDescendants = true,
})
element("UISizeConstraint", panel, {MaxSize = Vector2.new(390, 468)})
round(panel, 11)
outlined(panel)
local title = label(panel, "Harvard Simulator", 24, 39, Enum.Font.Garamond)
title.Position = UDim2.fromOffset(15, 4)
title.Size = UDim2.new(1, -95, 0, 39)
local close = button(panel, "Close", 62, 33)
close.Position = UDim2.new(1, -68, 0, 7)
local listTab = button(panel, "Directory", 94, 33, true)
local mapTab = button(panel, "Map", 68, 33)
local viewButton = button(panel, "First person", 103, 33)
listTab.Position = UDim2.fromOffset(12, 45)
mapTab.Position = UDim2.fromOffset(110, 45)
viewButton.Position = UDim2.new(1, -112, 0, 45)

local directory = element("Frame", panel, {
	BackgroundTransparency = 1, Position = UDim2.fromOffset(12, 85), Size = UDim2.new(1, -24, 1, -94),
})
local search = element("TextBox", directory, {
	Name = "Search", Size = UDim2.new(1, 0, 0, 35), Font = Enum.Font.Gotham, TextSize = 14,
	ClearTextOnFocus = false, Text = "", PlaceholderText = "Search a place or neighborhood",
	TextColor3 = color.ink, PlaceholderColor3 = Color3.fromRGB(94, 83, 79),
	TextXAlignment = Enum.TextXAlignment.Left, BackgroundColor3 = color.white, BorderSizePixel = 0,
})
round(search, 6)
outlined(search)
element("UIPadding", search, {PaddingLeft = UDim.new(0, 9), PaddingRight = UDim.new(0, 9)})
local rows = element("ScrollingFrame", directory, {
	Name = "Results", Position = UDim2.fromOffset(0, 40), Size = UDim2.new(1, 0, 1, -40),
	BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 4,
	ScrollBarImageColor3 = color.line, CanvasSize = UDim2.fromOffset(0, 0),
	ScrollingDirection = Enum.ScrollingDirection.Y,
})
local byId, searchable = {}, {}
local function normalized(text)
	return string.lower((string.gsub(text or "", "’", "'")))
end
for _, entry in ipairs(destinations) do
	byId[entry.id] = entry
	table.insert(searchable, {place = entry, terms = normalized(entry.name .. " " .. (entry.group or ""))})
end
table.sort(searchable, function(a, b)
	if (a.place.id == "yard") ~= (b.place.id == "yard") then return a.place.id == "yard" end
	if a.place.name == b.place.name then return a.place.id < b.place.id end
	return a.place.name < b.place.name
end)

local mapPanel = element("Frame", panel, {
	Position = directory.Position, Size = directory.Size, BackgroundTransparency = 1, Visible = false,
})
local mapArea = element("TextButton", mapPanel, {
	Name = "StreetMap", Text = "", Position = UDim2.fromOffset(0, 0), Size = UDim2.new(1, 0, 1, -49),
	AutoButtonColor = false, Selectable = false, Active = true, ClipsDescendants = true,
	BackgroundColor3 = Color3.fromRGB(234, 236, 219), BorderSizePixel = 0,
})
local go = button(mapPanel, "Visit Harvard Yard", 180, 39, true)
go.Position = UDim2.new(0, 0, 1, -39)
go.Size = UDim2.new(1, -95, 0, 39)
local zoom = button(mapPanel, "Near me", 89, 39)
zoom.Position = UDim2.new(1, -89, 1, -39)
local selected = byId.yard or destinations[1]
local mode, dusk, currentTab, zoomed = "Walk", false, "Directory", false
local closePanel, requestVisit, updateList, updateMap, changeMode
local detachForTravel = function() end

local function tint(b, highlighted)
	b.BackgroundColor3 = if highlighted then color.crimson else color.paper
	b.TextColor3 = if highlighted then color.white else color.ink
end
local function isPad()
	return UserInput:GetLastInputType().Name:match("^Gamepad") ~= nil
end
closePanel = function()
	panel.Visible = false
	search:ReleaseFocus()
	if GuiService.SelectedObject and GuiService.SelectedObject:IsDescendantOf(panel) then GuiService.SelectedObject = nil end
end
requestVisit = function(entry)
	if not entry then return end
	detachForTravel()
	closePanel()
	remote:FireServer("visit", entry.id)
	notice("Traveling to " .. entry.name .. "…")
end

-- Reuse the visible rows as the player scrolls the full searchable catalog.
local ROW_HEIGHT, VISIBLE_ROWS = 43, 12
local filtered, rowViews = {}, {}
local noResults = label(rows, "No matching places", 14, 40)
for _ = 1, VISIBLE_ROWS do
	local row = button(rows, "", 40, 40)
	row.BackgroundColor3 = color.white
	row.TextXAlignment = Enum.TextXAlignment.Left
	row.Size = UDim2.new(1, -6, 0, 40)
	local text = label(row, "", 14, 21, Enum.Font.GothamMedium)
	text.Position = UDim2.fromOffset(9, 2)
	text.Size = UDim2.new(1, -17, 0, 21)
	local category = label(row, "", 11, 15)
	category.Position = UDim2.fromOffset(9, 22)
	category.Size = UDim2.new(1, -17, 0, 15)
	category.TextColor3 = color.moss
	local slot = { button = row, text = text, category = category }
	table.insert(rowViews, slot)
	row.Activated:Connect(function() requestVisit(slot.entry) end)
end
local function paintRows()
	local start = math.max(1, math.floor(rows.CanvasPosition.Y / ROW_HEIGHT) + 1)
	if isPad() then
		-- Leave one overlapping row for native gamepad selection to scroll onto.
		start = math.max(1, start - 1)
	end
	for slotIndex, slot in ipairs(rowViews) do
		local i = start + slotIndex - 1
		local entry = filtered[i]
		slot.entry = entry
		slot.button.Visible = entry ~= nil
		if entry then
			slot.button.Position = UDim2.fromOffset(0, (i - 1) * ROW_HEIGHT)
			slot.text.Text = entry.name
			slot.category.Text = entry.group or ""
		end
	end
end
updateList = function()
	local terms = {}
	for term in normalized(search.Text):gmatch("%S+") do table.insert(terms, term) end
	table.clear(filtered)
	for _, record in ipairs(searchable) do
		local match = true
		for _, term in ipairs(terms) do
			if not record.terms:find(term, 1, true) then match = false break end
		end
		if match then table.insert(filtered, record.place) end
	end
	rows.CanvasPosition = Vector2.zero
	rows.CanvasSize = UDim2.fromOffset(0, ROW_HEIGHT * #filtered)
	noResults.Visible = #filtered == 0
	paintRows()
end
search:GetPropertyChangedSignal("Text"):Connect(updateList)
rows:GetPropertyChangedSignal("CanvasPosition"):Connect(paintRows)
search.FocusLost:Connect(function(enter) if enter and #filtered == 1 then requestVisit(filtered[1]) end end)

local strokes, marks = {}, {}
local function linePath(path, ink, width)
	for i = 2, #path do
		local stroke = element("Frame", mapArea, {BorderSizePixel = 0, BackgroundColor3 = ink, AnchorPoint = Vector2.new(0.5, 0.5), ZIndex = 1})
		table.insert(strokes, {object = stroke, a = path[i - 1], b = path[i], width = width})
	end
end
-- Map art and museum markers are created lazily when the map first opens.
local function dot(ink, z, diameter)
	local d = element("Frame", mapArea, {BorderSizePixel = 0, AnchorPoint = Vector2.new(0.5, 0.5), Size = UDim2.fromOffset(diameter, diameter), BackgroundColor3 = ink, ZIndex = z})
	round(d, diameter)
	return d
end
local playerDot, selectedDot, mapScale, mapOffset = nil, nil, 1, Vector2.zero
local function buildMap()
	if playerDot then return end
	for _, road in ipairs(mapData.roads or {}) do linePath(road, Color3.fromRGB(194, 179, 157), 1.5) end
	for _, bank in ipairs(mapData.shore or {}) do linePath(bank, color.water, 2) end
	for _, entry in ipairs(destinations) do table.insert(marks, {object = dot(color.moss, 2, 4), place = entry}) end
	selectedDot = dot(color.crimson, 4, 11)
	playerDot = dot(Color3.fromRGB(32, 101, 153), 5, 8)
	outlined(playerDot)
end
local function positionFor(x, z) return Vector2.new(x, z) * mapScale + mapOffset end
local function plotDot(dotView, pos)
	dotView.Position = UDim2.fromOffset(pos.X, pos.Y)
end
local function playerOnMap()
	local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if root and playerDot then
		local p = root.Position / STUDS_PER_METER
		plotDot(playerDot, positionFor(p.X, p.Z))
	end
end
updateMap = function()
	if not panel.Visible or currentTab ~= "Map" then return end
	buildMap()
	local bounds, size = mapData.bounds, mapArea.AbsoluteSize
	if size.X < 2 or size.Y < 2 then return end
	local center = Vector2.new((bounds[1] + bounds[3]) / 2, (bounds[2] + bounds[4]) / 2)
	mapScale = math.max(0.01, math.min((size.X - 10) / (bounds[3] - bounds[1]), (size.Y - 10) / (bounds[4] - bounds[2])))
	if zoomed then
		local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
		if root then center = Vector2.new(root.Position.X, root.Position.Z) / STUDS_PER_METER end
		mapScale *= 3.5
	end
	mapOffset = size / 2 - center * mapScale
	for _, mark in ipairs(marks) do plotDot(mark.object, positionFor(mark.place.x, mark.place.z)) end
	for _, stroke in ipairs(strokes) do
		local a = positionFor(stroke.a[1], stroke.a[2])
		local b = positionFor(stroke.b[1], stroke.b[2])
		local delta = b - a
		local mid = (a + b) / 2
		stroke.object.Position = UDim2.fromOffset(mid.X, mid.Y)
		stroke.object.Size = UDim2.fromOffset(delta.Magnitude, stroke.width)
		stroke.object.Rotation = math.deg(math.atan2(delta.Y, delta.X))
	end
	if selected then
		plotDot(selectedDot, positionFor(selected.x, selected.z))
		go.Text = "Visit " .. selected.name
	end
	playerOnMap()
	zoom.Text = if zoomed then "Full map" else "Near me"
end
mapArea:GetPropertyChangedSignal("AbsoluteSize"):Connect(updateMap)
mapArea.InputBegan:Connect(function(input)
	if input.UserInputType ~= Enum.UserInputType.Touch and input.UserInputType ~= Enum.UserInputType.MouseButton1 then return end
	local point = Vector2.new(input.Position.X, input.Position.Y) - mapArea.AbsolutePosition
	local closest, distance = nil, math.huge
	for _, mark in ipairs(marks) do
		local d = (positionFor(mark.place.x, mark.place.z) - point).Magnitude
		if d < distance then closest, distance = mark.place, d end
	end
	if closest and distance <= 28 then selected = closest updateMap() end
end)
zoom.Activated:Connect(function() zoomed = not zoomed updateMap() end)
go.Activated:Connect(function() requestVisit(selected) end)
local function showTab(tab)
	currentTab = tab
	directory.Visible = tab == "Directory"
	mapPanel.Visible = tab == "Map"
	tint(listTab, directory.Visible)
	tint(mapTab, mapPanel.Visible)
	if directory.Visible then updateList() else search:ReleaseFocus() updateMap() end
end
local function togglePlaces()
	if panel.Visible then closePanel() return end
	toast.Visible = false
	panel.Visible = true
	showTab(currentTab)
	if isPad() then GuiService.SelectedObject = if currentTab == "Map" then go else listTab end
end
close.Activated:Connect(closePanel)
placesButton.Activated:Connect(togglePlaces)
listTab.Activated:Connect(function() showTab("Directory") end)
mapTab.Activated:Connect(function() showTab("Map") end)

local day = {time = Lighting.ClockTime, ambient = Lighting.Ambient, outdoors = Lighting.OutdoorAmbient}
local function toggleLight()
	dusk = not dusk
	Lighting.ClockTime = if dusk then 18.35 else day.time
	Lighting.Ambient = if dusk then Color3.fromRGB(93, 84, 99) else day.ambient
	Lighting.OutdoorAmbient = if dusk then Color3.fromRGB(119, 104, 115) else day.outdoors
	lightButton.Text = if dusk then "Dusk" else "Day"
end
lightButton.Activated:Connect(toggleLight)
local function toggleView()
	local entering = player.CameraMode ~= Enum.CameraMode.LockFirstPerson
	player.CameraMode = if entering then Enum.CameraMode.LockFirstPerson else Enum.CameraMode.Classic
	viewButton.Text = if entering then "Third person" else "First person"
	if not entering then
		local originalMinimum = player.CameraMinZoomDistance
		player.CameraMinZoomDistance = math.min(player.CameraMaxZoomDistance, math.max(8, originalMinimum))
		task.defer(function() player.CameraMinZoomDistance = originalMinimum end)
	end
end
viewButton.Activated:Connect(toggleView)

local touchControls = element("Frame", gui, {
	Name = "AirControls", AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -10, 0.36, 0),
	Size = UDim2.fromOffset(82, 96), BackgroundTransparency = 1, Visible = false,
})
local rise = button(touchControls, "Rise", 82, 43)
local descend = button(touchControls, "Lower", 82, 43)
descend.Position = UDim2.fromOffset(0, 49)
local tether = button(touchControls, "Hold web", 82, 43, true)
local touchUp, touchDown, touchWeb
local keyUp, keyDown = false, false
local flight, web, webEnd, line, mover, orientation, latchRoot
local modeOrder = {"Walk", "Run", "Fly", "Swing"}
local function rootAndHumanoid()
	local character = player.Character
	if not character then return nil, nil end
	return character:FindFirstChild("HumanoidRootPart"), character:FindFirstChildOfClass("Humanoid")
end
local function releaseWeb()
	if line then line:Destroy() end
	if web then web:Destroy() end
	if webEnd then webEnd:Destroy() end
	web, webEnd, line, touchWeb = nil, nil, nil, nil
	tether.Text = "Hold web"
end
detachForTravel = releaseWeb
local function stopFlight()
	if mover then mover:Destroy() end
	if orientation then orientation:Destroy() end
	if flight then flight:Destroy() end
	flight, mover, orientation = nil, nil, nil
	touchUp, touchDown, keyUp, keyDown = nil, nil, false, false
	if latchRoot and latchRoot.Parent then
		local humanoid = latchRoot.Parent:FindFirstChildOfClass("Humanoid")
		if humanoid then humanoid.AutoRotate = true end
	end
	latchRoot = nil
end
local function startFlight(root, humanoid)
	stopFlight()
	latchRoot = root
	flight = element("Attachment", root, {Name = "CampusFlight"})
	mover = element("LinearVelocity", root, {
		Name = "CampusFlightMotion", Attachment0 = flight, ForceLimitsEnabled = false,
		RelativeTo = Enum.ActuatorRelativeTo.World, VectorVelocity = Vector3.zero,
	})
	orientation = element("AlignOrientation", root, {
		Name = "CampusFlightHeading", Attachment0 = flight, Mode = Enum.OrientationAlignmentMode.OneAttachment,
		CFrame = root.CFrame.Rotation, Responsiveness = 18, MaxTorque = 1500000,
	})
	humanoid.AutoRotate = false
	humanoid:ChangeState(Enum.HumanoidStateType.Freefall)
end
local function tryWeb()
	if mode ~= "Swing" or line or panel.Visible or UserInput:GetFocusedTextBox() then return end
	local root, humanoid = rootAndHumanoid()
	local camera = Workspace.CurrentCamera
	if not root or not humanoid or not camera or humanoid.Health <= 0 then return end
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { player.Character }
	params.RespectCanCollide = true
	local maxLength = 105 * STUDS_PER_METER
	local candidate
	local view = camera.CFrame
	for _, offset in ipairs({Vector2.zero, Vector2.new(0,.16), Vector2.new(-.14,.13), Vector2.new(.14,.13), Vector2.new(0,.36)}) do
		local direction = (view.LookVector + view.RightVector * offset.X + view.UpVector * offset.Y).Unit
		local aim = Workspace:Raycast(view.Position, direction * maxLength, params)
		if aim and aim.Position.Y > root.Position.Y + 6 and (aim.Position - root.Position).Magnitude <= maxLength then
			local hit = Workspace:Raycast(root.Position, aim.Position - root.Position + direction * 0.4, params)
			if hit and hit.Instance:IsA("BasePart") and not hit.Instance:IsA("Terrain") and hit.Instance.Anchored and hit.Position.Y > root.Position.Y + 6 then
				candidate = hit
				break
			end
		end
	end
	if not candidate then notice("Aim at a roof or tower above you and hold again.") return end
	web = element("Attachment", root, {Name = "CampusWeb"})
	webEnd = element("Attachment", candidate.Instance, {
		Name = "CampusWebAnchor", Position = candidate.Instance.CFrame:PointToObjectSpace(candidate.Position),
	})
	line = element("RopeConstraint", root, {
		Name = "CampusWebLine", Attachment0 = web, Attachment1 = webEnd,
		Length = math.max(4, (root.Position - candidate.Position).Magnitude * 0.96),
		Thickness = 0.1, Color = BrickColor.new("Institutional white"), Visible = true,
	})
	tether.Text = "Release"
	humanoid:ChangeState(Enum.HumanoidStateType.Freefall)
	local forward = Vector3.new(view.LookVector.X, 0, view.LookVector.Z)
	if forward.Magnitude > 0.01 then forward = forward.Unit end
	root:ApplyImpulse((forward * 11 + Vector3.yAxis * 19) * root.AssemblyMass)
end

local function hold(b, press)
	b.InputBegan:Connect(function(input)
		if input.UserInputType ~= Enum.UserInputType.Touch and input.UserInputType ~= Enum.UserInputType.MouseButton1 then return end
		press(input)
	end)
end
hold(rise, function(input) touchUp = input end)
hold(descend, function(input) touchDown = input end)
hold(tether, function(input) touchWeb = input tryWeb() end)
UserInput.InputEnded:Connect(function(input)
	if input == touchUp then touchUp = nil end
	if input == touchDown then touchDown = nil end
	if input == touchWeb then releaseWeb() end
end)
local function flightInput(name, state)
	if mode ~= "Fly" or panel.Visible or UserInput:GetFocusedTextBox() then return Enum.ContextActionResult.Pass end
	local pressed = state == Enum.UserInputState.Begin or state == Enum.UserInputState.Change
	if name == "CampusRise" then keyUp = pressed else keyDown = pressed end
	return Enum.ContextActionResult.Sink
end
local function webInput(_, state)
	if mode ~= "Swing" then return Enum.ContextActionResult.Pass end
	if state == Enum.UserInputState.End or state == Enum.UserInputState.Cancel then releaseWeb()
	elseif panel.Visible or UserInput:GetFocusedTextBox() then return Enum.ContextActionResult.Pass
	elseif state == Enum.UserInputState.Begin then tryWeb() end
	return Enum.ContextActionResult.Sink
end
Actions:BindActionAtPriority("CampusRise", flightInput, false, 2100, Enum.KeyCode.Space, Enum.KeyCode.E, Enum.KeyCode.ButtonR2)
Actions:BindActionAtPriority("CampusLower", flightInput, false, 2100, Enum.KeyCode.Q, Enum.KeyCode.LeftControl, Enum.KeyCode.ButtonL2)
Actions:BindActionAtPriority("CampusWeb", webInput, false, 2050, Enum.KeyCode.Space, Enum.KeyCode.ButtonR2)
local function updateTouch()
	touchControls.Visible = UserInput.TouchEnabled and not panel.Visible and (mode == "Fly" or mode == "Swing")
	rise.Visible = mode == "Fly"
	descend.Visible = mode == "Fly"
	tether.Visible = mode == "Swing"
end
panel:GetPropertyChangedSignal("Visible"):Connect(function()
	if panel.Visible then
		releaseWeb()
		keyUp, keyDown, touchUp, touchDown = false, false, nil, nil
	end
	updateTouch()
end)
UserInput.WindowFocusReleased:Connect(function()
	keyUp, keyDown, touchUp, touchDown = false, false, nil, nil
	releaseWeb()
end)
local function syncMode(announce)
	releaseWeb()
	stopFlight()
	mode = player:GetAttribute("CampusMode") or "Walk"
	modeButton.Text = mode
	updateTouch()
	if announce then
		local hints
		if UserInput.TouchEnabled and not isPad() then
			hints = {Fly = "Fly · Use the thumbstick and the Rise / Lower buttons.", Swing = "Swing · Aim at a building and hold the web button."}
		elseif isPad() then
			hints = {Fly = "Fly · Right trigger rises. Left trigger descends.", Swing = "Swing · Aim at a building and hold the right trigger."}
		else
			hints = {Fly = "Fly · Space to rise, Q to descend.", Swing = "Swing · Aim above you. Hold Space to attach, then release."}
		end
		notice(hints[mode] or (if mode == "Walk" then "Walking" else "Running"))
	end
end
changeMode = function(wanted) remote:FireServer("mode", wanted) end
local function cycleMode()
	local index = table.find(modeOrder, mode) or 1
	changeMode(modeOrder[index % #modeOrder + 1])
end
modeButton.Activated:Connect(cycleMode)
player:GetAttributeChangedSignal("CampusMode"):Connect(function() syncMode(true) end)
player.CharacterRemoving:Connect(function()
	releaseWeb()
	stopFlight()
end)
syncMode(false)

local compassTimer = 0
RunService.Heartbeat:Connect(function(dt)
	compassTimer += dt
	if compassTimer > 0.35 then
		compassTimer = 0
		if panel.Visible and mapPanel.Visible then playerOnMap() end
	end
	if mode == "Fly" then
		local root, humanoid = rootAndHumanoid()
		local camera = Workspace.CurrentCamera
		if not root or not humanoid or not camera or humanoid.Health <= 0 or root.Anchored then stopFlight() return end
		if not flight or flight.Parent ~= root then startFlight(root, humanoid) end
		local dir = if panel.Visible or UserInput:GetFocusedTextBox() then Vector3.zero else humanoid.MoveDirection
		local vertical = (if keyUp or touchUp then 1 else 0) - (if keyDown or touchDown then 1 else 0)
		local facing = Vector3.new(camera.CFrame.LookVector.X, 0, camera.CFrame.LookVector.Z)
		if facing.Magnitude > .01 then facing = facing.Unit else facing = Vector3.new(0, 0, -1) end
		local steer = dir + Vector3.yAxis * (vertical + dir:Dot(facing) * camera.CFrame.LookVector.Y * .72)
		if steer.Magnitude > 1 then steer = steer.Unit end
		mover.VectorVelocity = steer * (14 * STUDS_PER_METER)
		orientation.CFrame = CFrame.lookAt(Vector3.zero, facing)
	elseif line then
		local root, humanoid = rootAndHumanoid()
		if not root or not humanoid or humanoid.Health <= 0 or not webEnd or not webEnd.Parent or not webEnd:IsDescendantOf(Workspace) then
			releaseWeb()
			return
		end
		-- Swing steering adds a tangential push. Roblox physics resolves the rope and building collisions.
		local delta = webEnd.WorldPosition - root.Position
		if delta.Magnitude > 1 and humanoid.MoveDirection.Magnitude > 0 and root.AssemblyLinearVelocity.Magnitude < 95 then
			local tangent = humanoid.MoveDirection - delta.Unit * humanoid.MoveDirection:Dot(delta.Unit)
			root:ApplyImpulse(tangent * math.min(dt, 0.05) * 22 * root.AssemblyMass)
		end
	end
end)

local function selectionKey(_, state, input)
	if not panel.Visible or state ~= Enum.UserInputState.Begin or UserInput:GetFocusedTextBox() then return Enum.ContextActionResult.Pass end
	if input.KeyCode == Enum.KeyCode.ButtonB then closePanel() return Enum.ContextActionResult.Sink end
	if currentTab ~= "Directory" then return Enum.ContextActionResult.Pass end
	for _, slot in ipairs(rowViews) do
		if GuiService.SelectedObject == slot.button and slot.entry then
			local index = table.find(filtered, slot.entry)
			local step = if input.KeyCode == Enum.KeyCode.DPadDown then 1 else -1
			local nextIndex = index + step
			if nextIndex >= 1 and nextIndex <= #filtered then
				local top = (nextIndex - 1) * ROW_HEIGHT
				local current = rows.CanvasPosition.Y
				rows.CanvasPosition = Vector2.new(0, math.max(0, math.clamp(current, top + ROW_HEIGHT - rows.AbsoluteSize.Y, top)))
				paintRows()
				for _, nextSlot in ipairs(rowViews) do
					if nextSlot.entry == filtered[nextIndex] then GuiService.SelectedObject = nextSlot.button break end
				end
				return Enum.ContextActionResult.Sink
			end
		end
	end
	return Enum.ContextActionResult.Pass
end
Actions:BindActionAtPriority("CampusSelection", selectionKey, false, 3100, Enum.KeyCode.ButtonB, Enum.KeyCode.DPadDown, Enum.KeyCode.DPadUp)
UserInput.InputBegan:Connect(function(input, handled)
	if handled or UserInput:GetFocusedTextBox() then return end
	local code = input.KeyCode
	if code == Enum.KeyCode.G or code == Enum.KeyCode.ButtonY then togglePlaces()
	elseif code == Enum.KeyCode.M then
		if panel.Visible and currentTab == "Map" then closePanel()
		else panel.Visible = true toast.Visible = false showTab("Map") end
	elseif panel.Visible then return
	elseif code == Enum.KeyCode.ButtonX then cycleMode()
	elseif code == Enum.KeyCode.One then changeMode("Walk")
	elseif code == Enum.KeyCode.Two then changeMode("Run")
	elseif code == Enum.KeyCode.Three then changeMode("Fly")
	elseif code == Enum.KeyCode.Four then changeMode("Swing")
	elseif code == Enum.KeyCode.V then changeMode(if mode == "Fly" then "Walk" else "Fly")
	elseif code == Enum.KeyCode.F then changeMode(if mode == "Swing" then "Walk" else "Swing")
	elseif code == Enum.KeyCode.C then toggleView()
	elseif code == Enum.KeyCode.L or code == Enum.KeyCode.DPadRight then toggleLight() end
end)
remote.OnClientEvent:Connect(function(action, id, rootPosition, facing)
	if action == "message" then notice(id) return end
	if action ~= "arrived" or not byId[id] then return end
	selected = byId[id]
	releaseWeb()
	local camera = Workspace.CurrentCamera
	if camera and typeof(rootPosition) == "Vector3" and typeof(facing) == "Vector3" then
		local focus = rootPosition + Vector3.new(0, 1.5, 0)
		-- Keep the player's first-person or orbit zoom when aligning to the site's arrival heading.
		local distance = math.clamp((camera.CFrame.Position - camera.Focus.Position).Magnitude, .02, 128)
		camera.CFrame = if distance < 1 then CFrame.lookAt(focus, focus + facing)
			else CFrame.lookAt(focus - facing * distance + Vector3.new(0, distance * 0.23, 0), focus)
	end
	notice(selected.name)
end)
updateList()
remote:FireServer("ready", "")
