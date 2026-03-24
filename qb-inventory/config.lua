Config = {}

Config.UseTarget = 'true' -- Use qb-target interactions (don't change this, go to your server.cfg and add `setr UseTarget true` to use this and just that from true to false or the other way around)

Config.MaxInventoryWeight = 120000 -- Max weight a player can carry (default 120kg, written in grams)
Config.MaxInventorySlots = 100 -- Max inventory slots for a player (10x10 EFT grid = 100 cells)

Config.CleanupDropTime = 15 * 60 -- How many seconds it takes for drops to be untouched before being deleted
Config.MaxDropViewDistance = 12.5 -- The distance in GTA Units that a drop can be seen
Config.UseItemDrop = true -- This will enable item object to spawn on drops instead of markers
Config.ItemDropObject = `sf_prop_sf_backpack_01a` -- if Config.UseItemDrop is true, this will be the prop that spawns for the item

Config.Progressbar = {
    Enable = false,         -- True to Enable the progressbar while opening inventory
    minT = 250,             -- Min Time for Inventory to open
    maxT = 350              -- Max Time for Inventory to open
}


BackEngineVehicles = {
    [`ninef`] = true,
    [`adder`] = true,
    [`vagner`] = true,
    [`t20`] = true,
    [`infernus`] = true,
    [`zentorno`] = true,
    [`reaper`] = true,
    [`comet2`] = true,
    [`comet3`] = true,
    [`jester`] = true,
    [`jester2`] = true,
    [`cheetah`] = true,
    [`cheetah2`] = true,
    [`prototipo`] = true,
    [`turismor`] = true,
    [`pfister811`] = true,
    [`ardent`] = true,
    [`nero`] = true,
    [`nero2`] = true,
    [`tempesta`] = true,
    [`vacca`] = true,
    [`bullet`] = true,
    [`osiris`] = true,
    [`entityxf`] = true,
    [`turismo2`] = true,
    [`fmj`] = true,
    [`re7b`] = true,
    [`tyrus`] = true,
    [`italigtb`] = true,
    [`penetrator`] = true,
    [`monroe`] = true,
    [`ninef2`] = true,
    [`stingergt`] = true,
    [`surfer`] = true,
    [`surfer2`] = true,
    [`gp1`] = true,
    [`autarch`] = true,
    [`tyrant`] = true
}

Config.Stashes = { 
    ["walletstash"] = true, 
    ["cashstash"] = true, 
    ["drugsstash"] = true, 
    ["weaponstash"] = true,
    ['smallbagstash'] = true,
    ['mediumbagstash'] = true,
    ['largebagstash'] = true,
    ["missionstash"] = true,
}

-- only jobs can open trunks of job vehicles,
-- if you are driving a police car you need to be a police to able to open this trunk, same for the amulance
-- this so other players can't steel stuff.
Config.OnlyJobCanOpenJobVehicleTrucks = true -- defailt true

-- vehicle class max trunk weight and slots
 
Config.TrunkSpace = {
    ['default'] = {  slots = 35, maxWeight = 60000 }, -- All the vehicle class that not listed here will use this as default
    [0] = { slots = 30, maxWeight = 38000 },   -- Compacts
    [1] = { slots = 40, maxWeight = 50000 },   -- Sedans
    [2] = { slots = 50, maxWeight = 75000 },   -- SUVs
    [3] = { slots = 35, maxWeight = 42000 },   -- Coupes
    [4] = { slots = 30, maxWeight = 38000 },   -- Muscle
    [5] = { slots = 25, maxWeight = 30000 },   -- Sports Classics
    [6] = { slots = 25, maxWeight = 30000 },   -- Sports
    [7] = { slots = 25, maxWeight = 30000 },   -- Super
    [8] = { slots = 15, maxWeight = 15000 },   -- Motorcycles
    [9] = { slots = 35, maxWeight = 60000 },   -- Off-road
    [12] = { slots = 35, maxWeight = 120000 }, -- Vans
    [13] = { slots = 0, maxWeight = 0 },       -- Cycles
    [14] = { slots = 50, maxWeight = 120000 }, -- Boats
    [15] = { slots = 50, maxWeight = 120000 }, -- Helicopters
    [16] = { slots = 50, maxWeight = 120000 }, -- Planes
}

Config.MaximumAmmoValues = {
    ["pistol"] = 200,
    ["smg"] = 300,
    ["shotgun"] = 120,
    ["rifle"] = 300,
}

-- ══════════════════════════════════════════════════════════════
-- الأيتمات الصامتة — لا يظهر إشعار عند استخدامها أو إضافتها أو حذفها
-- Silent Items — no notification box shown for these items
-- ══════════════════════════════════════════════════════════════
Config.SilentItems = {
    -- ضع اسم الأيتم هنا لإخفاء الإشعار
    -- Add item name here to hide its notification
    "advancedlockpick",
  -- أضف المزيد هنا / Add more below:
}

-- ══════════════════════════════════════════════════════════════
-- الأيتمات غير المكدّسة — كل وحدة تأخذ slot منفصل
-- No-Stack Items — each unit gets its own inventory slot
-- ══════════════════════════════════════════════════════════════
Config.NoStackItems = {
    -- ضع اسم الأيتم هنا ليأخذ كل وحدة slot منفصل
    -- Add item name here so each unit gets its own slot
    "pistol_ammo",
    "rifle_ammo",
    "smg_ammo",
    "shotgun_ammo",
    -- أضف المزيد هنا / Add more below:
}

-- ══════════════════════════════════════════════════════════════
-- الأيتمات القابلة للتجميع — استثناء من الانفصال التلقائي
-- Stackable Items — exceptions that CAN stack (override separation)
-- ══════════════════════════════════════════════════════════════
Config.StackableItems = {
    "cash",
    "black_money",
    -- أضف المزيد هنا / Add more below:
}

-- ══════════════════════════════════════════════════════════════
-- الحد الأقصى للتكديس — اسم الأيتم = الحد الأقصى في كل slot
-- Max Stack Per Slot — item name = max amount per slot
-- ══════════════════════════════════════════════════════════════
Config.MaxStackItems = {
    ["cash"]         = 500,
    ["black_money"]  = 500,
    -- أضف المزيد هنا / Add more below:
}
