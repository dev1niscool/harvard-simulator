# Publish the complete Harvard Simulator map

This kit keeps the full campus geometry and window-detail data outside the launch place's upload-size budget. The launch place contains the playable native map. Ten private model assets add the same visual packets as the full local Studio place. Players start with the native scenery while their server loads the owner's packets.

## In Roblox Studio

1. Unzip the kit. Open **Harvard-Simulator-Launch.rbxl** in Studio on Windows or macOS. Choose **File → Publish to Roblox As…** and select the experience owner. Keep the experience private until you have tested it.
2. In a separate empty Studio place, select **Workspace** in Explorer and use **Insert from File** to insert one file from **Models**. Select its top-level Model (for example, **HarvardCampusPack01**), right-click and choose **Save to Roblox…**. Publish it under the **same user or group that owns the experience** and keep its original name. Copy its **model asset ID**. Repeat for each of the ten .rbxm files. Each file is smaller than 20 MB. Creator moderation can delay availability.
3. In the launch place, expand **ServerStorage → CampusVisualPackIds**. Set the **Value** of each numbered entry to the corresponding model asset ID. Leave all ten source models in the separate place. The launch place loads them by ID from Roblox.
4. Under **Experience Settings → Security**, turn on **Allow Mesh / Image APIs** for the captured detail renderer, then save. Roblox applies account eligibility and device memory limits to this API. The native city remains playable whenever the renderer is unavailable. Third-party assets and external HTTP access are unnecessary for this layout.
5. Publish the updated launch place. Use **Test → Start** with a server and two players. Walk from Harvard Yard, open **Places**, and visit **El Jefe’s Taqueria** and **Annenberg Hall · Dining floor**. In Server Explorer, **ServerStorage → CampusVisualData** appears after every owner model passes its integrity checks. Open the experience to your audience when satisfied.

For a single-file upload, the separate **Harvard-Simulator-Publish.rbxl** uses a smaller library of close-up window geometry in the outlying districts. For full local viewing, open **Harvard-Simulator-Full.rbxl** directly. The kit preserves all of the full local version's visual packets when hosted.

The model files contain folders and encoded data values. The launch place loads the model assets from Roblox, verifies their revision and packet digests, and copies only those data values. All gameplay scripts are in the launch place. **Models/packs.json** lists the expected sizes and SHA-256 hashes.

## Using the Roblox Studio agent plugin

The official Roblox Studio agent plugin connects to an open Studio session on your computer. Open the place first. In Studio's Assistant settings, enable Studio as an MCP server and select the ChatGPT or Codex Quick Connect option. The plugin can then inspect your live place and help playtest it.

- [Roblox Studio agent plugin](https://github.com/Roblox/roblox-studio-agent-plugin)
- [Publishing places](https://create.roblox.com/docs/production/publishing/publish-games-and-places)
- [Mesh and image API permissions](https://create.roblox.com/docs/reference/engine/classes/EditableMesh)
- [Loading owner assets](https://create.roblox.com/docs/reference/engine/classes/InsertService#LoadAsset)
