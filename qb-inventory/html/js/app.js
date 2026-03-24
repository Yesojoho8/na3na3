/* ═══════════════════════════════════════════════════════════════
   QBCore EFT-GRID INVENTORY  v4  —  app.js

   CHANGES in v4:
   1.  Rotation persists — _rotated sent to server on every move,
       server saves it in DB, LoadInventory restores it.
   2.  No-stack — every item gets its own slot. Cash / black_money
       stack up to Config.MaxStackItems cap (server-side).
   3.  Drag-amount box REMOVED.
   4.  Equip slots panel — built correctly, persists via server DB.
       Server sends 'setEquipSlots' on open → JS restores state.
   5.  Keys 1/2/3 equip hotkeys handled in Lua (not JS).
   6.  Equip slot types locked: backpack←backpacks,
       primary←rifles/shotguns/heavy, secondary←smg/pistols+shotgun,
       melee←blunt/blade weapons.
═══════════════════════════════════════════════════════════════ */

/* ── Vue / Quasar ── */
const { ref } = Vue;
const app = Vue.createApp({
    setup() { return { options: ref(false), help: ref(false), showblur: ref(true) }; },
    methods: { select() { showBlur(); } }
});
app.use(Quasar, { config: {} });
app.mount('#inventory-menus');
function showBlur() { $.post('https://qb-inventory/showBlur'); }

/* ═══════════════════════════════════════════════════════════════
   GRID CONSTANTS
═══════════════════════════════════════════════════════════════ */
var GRID = { CELL: 66, GAP: 2, LP_COLS: 10, LP_ROWS: 10, RP_COLS: 8, RP_ROWS: 8 };
function cellStep() { return GRID.CELL + GRID.GAP; }

/* ─── Item sizes fallback (server supplies grid_w/grid_h) ─── */
var ITEM_SIZES_FB = {
    weapon_pistol:[1,3],weapon_combatpistol:[1,3],weapon_appistol:[1,3],weapon_pistol50:[1,3],
    weapon_heavypistol:[1,3],weapon_vintagepistol:[1,3],weapon_marksmanpistol:[1,3],
    weapon_revolver:[1,3],weapon_revolver_mk2:[1,3],weapon_doubleaction:[1,3],
    weapon_ceramicpistol:[1,3],weapon_navyrevolver:[1,3],weapon_stungun:[1,2],
    weapon_snspistol:[1,2],weapon_snspistol_mk2:[1,2],weapon_flaregun:[1,2],
    weapon_raypistol:[1,3],weapon_gadgetpistol:[1,3],weapon_fnx45:[1,3],
    weapon_microsmg:[2,3],weapon_smg:[2,4],weapon_smg_mk2:[2,4],
    weapon_assaultsmg:[2,4],weapon_combatpdw:[2,4],weapon_machinepistol:[2,3],
    weapon_minismg:[2,3],weapon_micromp5:[2,3],
    weapon_assaultrifle:[2,5],weapon_assaultrifle_mk2:[2,5],
    weapon_carbinerifle:[2,5],weapon_carbinerifle_mk2:[2,5],
    weapon_advancedrifle:[2,5],weapon_specialcarbine:[2,5],weapon_specialcarbine_mk2:[2,5],
    weapon_bullpuprifle:[2,5],weapon_bullpuprifle_mk2:[2,5],weapon_compactrifle:[2,4],
    weapon_militaryrifle:[2,5],weapon_heavyrifle:[2,5],weapon_tacticalrifle:[2,5],
    weapon_sniperrifle:[2,6],weapon_heavysniper:[2,6],weapon_marksmanrifle:[2,5],
    weapon_sniperrifle2:[2,6],weapon_ak47:[2,5],weapon_m4:[2,5],weapon_musket:[2,6],
    weapon_pumpshotgun:[2,5],weapon_pumpshotgun_mk2:[2,5],
    weapon_sawnoffshotgun:[2,4],weapon_assaultshotgun:[2,5],
    weapon_bullpupshotgun:[2,5],weapon_heavyshotgun:[2,5],
    weapon_doublebarrelshotgun:[2,5],weapon_autoshotgun:[2,5],weapon_combatshotgun:[2,5],
    weapon_rpg:[2,6],weapon_grenadelauncher:[2,5],weapon_minigun:[2,6],weapon_flamethrower:[2,6],
    weapon_bat:[1,4],weapon_crowbar:[1,4],weapon_nightstick:[1,3],weapon_wrench:[1,3],
    weapon_flashlight:[1,2],weapon_machete:[1,4],weapon_switchblade:[1,2],weapon_knife:[1,2],
    weapon_dagger:[1,2],weapon_hatchet:[1,3],weapon_knuckle:[1,1],weapon_stone_hatchet:[1,3],
    weapon_golfclub:[1,4],weapon_katana:[1,5],weapon_hammer:[1,3],weapon_battleaxe:[1,4],
    weapon_poolcue:[1,5],weapon_pipe:[1,3],
    weapon_grenade:[1,1],weapon_smokegrenade:[1,1],weapon_stickybomb:[1,1],
    weapon_proxmine:[1,1],weapon_pipebomb:[1,2],weapon_molotov:[1,2],
    weapon_flare:[1,1],weapon_bzgas:[1,2],
    small_backpack:[2,3],pd_backpack:[2,3],
};

function getItemSize(item) {
    if (!item) return [1,1];
    if (item.grid_w && item.grid_h) return [item.grid_w, item.grid_h];
    var n = (item.name||'').toLowerCase();
    return ITEM_SIZES_FB[n] || (n.startsWith('weapon_') ? [1,3] : [1,1]);
}

/* ─── Equip slot categories (strict) ─── */
var EQUIP_CATS = {
    backpack: ['small_backpack','pd_backpack'],
    secondary: [
        'weapon_pistol','weapon_pistol_mk2','weapon_combatpistol','weapon_appistol',
        'weapon_pistol50','weapon_snspistol','weapon_snspistol_mk2','weapon_heavypistol',
        'weapon_vintagepistol','weapon_flaregun','weapon_marksmanpistol','weapon_revolver',
        'weapon_revolver_mk2','weapon_doubleaction','weapon_raypistol','weapon_ceramicpistol',
        'weapon_navyrevolver','weapon_gadgetpistol','weapon_fnx45','weapon_stungun',
        'weapon_microsmg','weapon_smg','weapon_smg_mk2','weapon_assaultsmg','weapon_combatpdw',
        'weapon_machinepistol','weapon_minismg','weapon_micromp5',
    ],
    melee: [
        'weapon_unarmed','weapon_dagger','weapon_bat','weapon_bottle','weapon_crowbar',
        'weapon_flashlight','weapon_golfclub','weapon_katana','weapon_hammer','weapon_hatchet',
        'weapon_knuckle','weapon_knife','weapon_machete','weapon_switchblade','weapon_nightstick',
        'weapon_wrench','weapon_battleaxe','weapon_poolcue','weapon_stone_hatchet','weapon_pipe',
        'weapon_garbagebag','weapon_briefcase','weapon_briefcase_02',
    ],
};
/* primary = any weapon not in secondary / melee / backpack */

function getItemEquipSlot(item) {
    if (!item) return null;
    if (item.equip_slot && item.equip_slot !== 'nil') return item.equip_slot;
    var n = (item.name||'').toLowerCase();
    if (EQUIP_CATS.backpack.indexOf(n)  !== -1) return 'backpack';
    if (EQUIP_CATS.secondary.indexOf(n) !== -1) return 'secondary';
    if (EQUIP_CATS.melee.indexOf(n)     !== -1) return 'melee';
    if (n.startsWith('weapon_'))                return 'primary';
    return null;
}

/* ═══════════════════════════════════════════════════════════════
   GRID STATE
═══════════════════════════════════════════════════════════════ */
var gridState = {
    player: { cols: GRID.LP_COLS, rows: GRID.LP_ROWS, occupied: {} },
    other:  { cols: GRID.RP_COLS, rows: GRID.RP_ROWS, occupied: {} }
};

/* equipSlots — NEVER reset on Close. Restored from server on Open. */
var equipSlots = { backpack: null, primary: null, secondary: null, melee: null };

function itemCells(col,row,w,h,cols,rows) {
    var cells=[];
    for (var r=row; r<row+h; r++)
        for (var c=col; c<col+w; c++)
            if (c>=0&&c<cols&&r>=0&&r<rows) cells.push(r*cols+c);
    return cells;
}

/* ═══════════════════════════════════════════════════════════════
   BUILD GRID DOM
═══════════════════════════════════════════════════════════════ */
function buildGridCells(container, cols, rows) {
    container.innerHTML = '';
    var step = cellStep();
    for (var r=0; r<rows; r++) for (var c=0; c<cols; c++) {
        var cell = document.createElement('div');
        cell.className = 'grid-cell';
        cell.style.left = (c*step)+'px';
        cell.style.top  = (r*step)+'px';
        cell.dataset.col = c; cell.dataset.row = r;
        container.appendChild(cell);
    }
    container.style.width  = (cols*step - GRID.GAP)+'px';
    container.style.height = (rows*step - GRID.GAP)+'px';
}

/* ═══════════════════════════════════════════════════════════════
   CREATE ITEM ELEMENT
═══════════════════════════════════════════════════════════════ */
function createItemElement(item, col, row, invKey, rotated) {
    var sz = getItemSize(item);
    var w = sz[0], h = sz[1];
    if (rotated) { var t=w; w=h; h=t; }
    var step = cellStep();
    var isWeapon = item.name && item.name.split('_')[0]==='weapon';

    var el = document.createElement('div');
    el.className = 'grid-item'+(isWeapon?' item-weapon':'')+(rotated?' is-rotated':'');
    el.style.left   = (col*step)+'px';
    el.style.top    = (row*step)+'px';
    el.style.width  = (w*step-GRID.GAP)+'px';
    el.style.height = (h*step-GRID.GAP)+'px';
    el.dataset.slot    = item.slot;
    el.dataset.invKey  = invKey;
    el.dataset.w       = sz[0]; /* un-rotated */
    el.dataset.h       = sz[1];
    el.dataset.col     = col;
    el.dataset.row     = row;
    el.dataset.rotated = rotated ? '1' : '0';
    el._itemData = item;

    el.innerHTML =
        '<div class="grid-item-img"><img src="images/'+(item.image||item.name+'.png')+'" alt="'+(item.name||'')+'" onerror="this.style.display=\'none\'"></div>'+
        (item.amount>0?'<div class="grid-item-amount">'+item.amount+'</div>':'')+
        '<div class="grid-item-weight">'+((item.weight*(item.amount||1))/1000).toFixed(1)+'kg</div>'+
        '<div class="grid-item-size">'+sz[0]+'×'+sz[1]+'</div>'+
        '<div class="grid-item-label"><p>'+(item.label||'')+'</p></div>'+
        (isWeapon&&item.info&&item.info.quality===0?'<div class="grid-item-broken"></div>':'');
    return el;
}

/* ═══════════════════════════════════════════════════════════════
   POPULATE GRID
═══════════════════════════════════════════════════════════════ */
function populateGrid(containerEl, items, state) {
    containerEl.querySelectorAll('.grid-item').forEach(function(e){e.remove();});
    state.occupied = {};
    if (!items) return;
    var cols=state.cols, rows=state.rows;
    var invKey = containerEl.dataset.inventory||'player';
    var arr = Array.isArray(items)?items:Object.values(items);
    arr.forEach(function(item) {
        if (!item) return;
        /* ROTATION: read from item._rotated (restored from DB via LoadInventory) */
        var rotated = !!(item._rotated);
        var sz = getItemSize(item);
        var w = sz[0], h = sz[1];
        if (rotated) { var t=w; w=h; h=t; }
        var zeroSlot = item.slot - 1;
        var col = zeroSlot % cols, row = Math.floor(zeroSlot/cols);
        if (col+w>cols) col=cols-w;
        if (row+h>rows) row=rows-h;
        if (col<0) col=0; if (row<0) row=0;
        itemCells(col,row,w,h,cols,rows).forEach(function(ci){state.occupied[ci]=item.slot;});
        var el = createItemElement(item, col, row, invKey, rotated);
        containerEl.appendChild(el);
        attachDragListeners(el, containerEl, state);
    });
}

/* ═══════════════════════════════════════════════════════════════
   EQUIP SLOTS PANEL
═══════════════════════════════════════════════════════════════ */
function renderEquipSlot(type, item) {
    var slotEl = document.querySelector('.equip-slot[data-equip="'+type+'"]');
    if (!slotEl) return;
    if (!item) {
        slotEl.innerHTML = '<div class="equip-slot-empty"></div>';
        return;
    }
    var imgSrc = 'images/'+(item.image||item.name+'.png');
    slotEl.innerHTML =
        '<img class="equip-slot-img" src="'+imgSrc+'" alt="'+(item.label||'')+'" onerror="this.style.display=\'none\'">'+
        '<div class="equip-slot-label-overlay">'+(item.label||item.name||'')+'</div>'+
        (item.amount>1?'<div class="equip-slot-amount">'+item.amount+'</div>':'');
}

function refreshEquipPanel() {
    ['backpack','primary','secondary','melee'].forEach(function(t) {
        renderEquipSlot(t, equipSlots[t]);
    });
}

/* right-click equip slot → unequip back to inventory */
document.addEventListener('mousedown', function(e) {
    if (e.button !== 2) return;
    var slotEl = e.target.closest('.equip-slot');
    if (!slotEl) return;
    e.preventDefault(); e.stopPropagation();
    var type = slotEl.dataset.equip;
    var item = equipSlots[type];
    if (!item) return;
    $.post('https://qb-inventory/UnequipItem', JSON.stringify({equipSlot:type, item:item}));
    equipSlots[type] = null;
    renderEquipSlot(type, null);
}, true);

/* ═══════════════════════════════════════════════════════════════
   DRAG & DROP
═══════════════════════════════════════════════════════════════ */
var drag = {
    active:false, el:null, item:null, fromInv:null, fromState:null,
    fromSlot:0, origCol:0, origRow:0, w:1, h:1,
    offsetX:0, offsetY:0, mouseX:0, mouseY:0,
    lastTargetCells:[], lastTargetContainerEl:null,
    lastDropValid:false, lastSwapSlot:null,
    lastDropCol:0, lastDropRow:0,
    lastEquipSlotEl:null, lastEquipType:null,
    isRotated:false,
    startX:0, startY:0, hasMoved:false
};
var ghost = null;

function initGhost() {
    ghost = document.getElementById('grid-drag-ghost');
    if (!ghost) { ghost=document.createElement('div'); ghost.id='grid-drag-ghost'; document.body.appendChild(ghost); }
}
function showGhost(w,h,imgSrc) {
    if (!ghost) initGhost();
    var step = cellStep();
    ghost.style.width  = (w*step-GRID.GAP)+'px';
    ghost.style.height = (h*step-GRID.GAP)+'px';
    ghost.style.display = 'block';
    ghost.innerHTML = imgSrc ? '<img src="'+imgSrc+'" onerror="this.style.display=\'none\'">' : '';
}
function moveGhost(x,y) { if(ghost){ghost.style.left=(x-drag.offsetX)+'px';ghost.style.top=(y-drag.offsetY)+'px';} }
function hideGhost() { if(ghost){ghost.style.display='none';ghost.className='';} }

function clearHighlights() {
    document.querySelectorAll('.grid-cell.drop-valid,.grid-cell.drop-invalid,.grid-cell.drop-swap,.equip-slot.drop-over-valid,.equip-slot.drop-over-invalid')
        .forEach(function(c){c.classList.remove('drop-valid','drop-invalid','drop-swap','drop-over-valid','drop-over-invalid');});
}

function highlightCells(targetEl, targetState, col, row, w, h, fromSlot) {
    clearHighlights();
    var cols=targetState.cols, rows=targetState.rows;
    var cells = itemCells(col,row,w,h,cols,rows);
    var valid = cells.length === w*h;
    var swapSlot = null;
    if (valid) cells.forEach(function(ci) {
        var occ = targetState.occupied[ci];
        if (occ && occ!==fromSlot) { if (swapSlot===null) swapSlot=occ; else if (swapSlot!==occ) valid=false; }
    });
    drag.lastTargetCells=cells; drag.lastTargetContainerEl=targetEl;
    drag.lastDropValid=valid; drag.lastSwapSlot=swapSlot;
    drag.lastDropCol=col; drag.lastDropRow=row;
    var allCells = targetEl.querySelectorAll('.grid-cell');
    cells.forEach(function(ci) {
        if (!allCells[ci]) return;
        var occ = targetState.occupied[ci];
        if (!valid&&cells.length<w*h) allCells[ci].classList.add('drop-invalid');
        else if (occ&&occ!==fromSlot) allCells[ci].classList.add('drop-swap');
        else allCells[ci].classList.add(valid?'drop-valid':'drop-invalid');
    });
    if (ghost) ghost.classList.toggle('ghost-invalid',!valid);
}

function getGridUnderMouse(mx,my) {
    var grids = [
        {el:document.querySelector('.player-inventory'), state:gridState.player, key:'player'},
        {el:document.querySelector('.other-inventory'),  state:gridState.other,  key:'other'}
    ];
    for (var i=0;i<grids.length;i++) {
        var g=grids[i]; if(!g.el) continue;
        var r=g.el.getBoundingClientRect();
        if (mx>=r.left&&mx<=r.right&&my>=r.top&&my<=r.bottom) return g;
    }
    return null;
}
function mouseToCell(mx,my,containerEl) {
    var r=containerEl.getBoundingClientRect(), step=cellStep();
    return { col:Math.floor((mx-r.left)/step), row:Math.floor((my-r.top)/step) };
}
function getEquipSlotUnderMouse(mx,my) {
    var slots = document.querySelectorAll('.equip-slot');
    for (var i=0;i<slots.length;i++) {
        var r=slots[i].getBoundingClientRect();
        if (mx>=r.left&&mx<=r.right&&my>=r.top&&my<=r.bottom) return slots[i];
    }
    return null;
}

function attachDragListeners(el, containerEl, state) {
    el.addEventListener('mousedown', function(e) {
        if (e.button!==0) return;
        e.preventDefault(); e.stopPropagation();
        var item = el._itemData; if (!item) return;
        var sz = getItemSize(item);
        var rotated = el.dataset.rotated === '1';
        drag.active=true; drag.el=el; drag.item=item;
        drag.fromInv=el.dataset.invKey; drag.fromState=state;
        drag.fromSlot=parseInt(el.dataset.slot);
        drag.origCol=parseInt(el.dataset.col); drag.origRow=parseInt(el.dataset.row);
        drag.w=sz[0]; drag.h=sz[1]; drag.isRotated=rotated;
        drag.startX=e.clientX; drag.startY=e.clientY; drag.hasMoved=false;
        var rect=el.getBoundingClientRect();
        drag.offsetX=e.clientX-rect.left; drag.offsetY=e.clientY-rect.top;
        var step=cellStep();
        var dw=(rotated?drag.h:drag.w)*step-GRID.GAP;
        var dh=(rotated?drag.w:drag.h)*step-GRID.GAP;
        drag.offsetX=Math.min(drag.offsetX,dw-1); drag.offsetY=Math.min(drag.offsetY,dh-1);
    });
}

/* Scroll = rotate while dragging */
document.addEventListener('wheel', function(e) {
    if (!drag.active) return;
    e.preventDefault();
    drag.isRotated = !drag.isRotated;
    var dw = drag.isRotated?drag.h:drag.w;
    var dh = drag.isRotated?drag.w:drag.h;
    var imgEl = drag.el?drag.el.querySelector('img'):null;
    showGhost(dw, dh, imgEl?imgEl.src:'');
    moveGhost(drag.mouseX, drag.mouseY);
}, {passive:false});

/* Mouse move */
document.addEventListener('mousemove', function(e) {
    if (!drag.active) return;
    drag.mouseX=e.clientX; drag.mouseY=e.clientY;
    if (!drag.hasMoved) {
        var dx=e.clientX-drag.startX, dy=e.clientY-drag.startY;
        if (Math.abs(dx)<4&&Math.abs(dy)<4) return;
        drag.hasMoved=true;
        drag.el.classList.add('is-dragging');
        IsDragging=true;
        var imgEl=drag.el.querySelector('img');
        var dw=drag.isRotated?drag.h:drag.w, dh=drag.isRotated?drag.w:drag.h;
        showGhost(dw,dh,imgEl?imgEl.src:'');
        var hint=document.getElementById('grid-rotate-hint');
        if (hint) hint.style.display='block';
    }
    moveGhost(e.clientX, e.clientY);
    var dw=drag.isRotated?drag.h:drag.w, dh=drag.isRotated?drag.w:drag.h;
    /* Check equip slot first */
    var equipEl = getEquipSlotUnderMouse(e.clientX,e.clientY);
    if (equipEl) {
        clearHighlights();
        var equipType = equipEl.dataset.equip;
        var canEquip = (getItemEquipSlot(drag.item)===equipType);
        equipEl.classList.add(canEquip?'drop-over-valid':'drop-over-invalid');
        drag.lastDropValid=canEquip; drag.lastEquipSlotEl=equipEl; drag.lastEquipType=equipType;
        drag.lastTargetContainerEl=null;
        if (ghost) ghost.classList.toggle('ghost-invalid',!canEquip);
        return;
    }
    drag.lastEquipSlotEl=null;
    var gx=e.clientX-drag.offsetX, gy=e.clientY-drag.offsetY;
    var targetGrid = getGridUnderMouse(e.clientX, e.clientY);
    if (!targetGrid) { clearHighlights(); return; }
    var cr = mouseToCell(gx, gy, targetGrid.el);
    highlightCells(targetGrid.el, targetGrid.state, cr.col, cr.row, dw, dh, drag.fromSlot);
});

/* Mouse up — drop */
document.addEventListener('mouseup', function(e) {
    if (!drag.active||e.button!==0) return;
    if (!drag.hasMoved) { drag.active=false; return; }

    drag.active=false; hideGhost(); clearHighlights();
    var hint=document.getElementById('grid-rotate-hint');
    if (hint) hint.style.display='none';
    if (drag.el) drag.el.classList.remove('is-dragging');
    setTimeout(function(){IsDragging=false;},200);

    /* → equip slot */
    if (drag.lastEquipSlotEl && drag.lastDropValid) {
        var equipType=drag.lastEquipType;
        /* clear previous item in same equip slot from grid if it was there */
        if (equipSlots[equipType]) {
            var prev=equipSlots[equipType];
            var prevEl=document.querySelector('.grid-item[data-slot="'+prev.slot+'"]');
            /* prev was already removed when it was first equipped — nothing to do in grid */
        }
        equipSlots[equipType]=drag.item;
        drag.item._equippedSlot=equipType;
        renderEquipSlot(equipType, drag.item);
        if (drag.el&&drag.el.parentNode) {
            var fromState=drag.fromState;
            var dwo=drag.isRotated?drag.h:drag.w, dho=drag.isRotated?drag.w:drag.h;
            itemCells(drag.origCol,drag.origRow,dwo,dho,fromState.cols,fromState.rows)
                .forEach(function(ci){delete fromState.occupied[ci];});
            drag.el.remove();
        }
        $.post('https://qb-inventory/EquipItem', JSON.stringify({inventory:drag.fromInv, item:drag.item, equipSlot:equipType}));
        return;
    }

    /* → grid */
    var dw=drag.isRotated?drag.h:drag.w, dh=drag.isRotated?drag.w:drag.h;
    var targetGrid=getGridUnderMouse(drag.mouseX, drag.mouseY);
    if (!targetGrid||!drag.lastDropValid) return;

    var toCol=drag.lastDropCol, toRow=drag.lastDropRow;
    var toSlot=toRow*targetGrid.state.cols+toCol+1;
    var toInvStr=targetGrid.el.dataset.inventory||targetGrid.key;
    if (drag.fromInv===toInvStr&&drag.fromSlot===toSlot) return;

    /* REMOVED: drag amount — always move full stack */
    var amount = drag.item.amount;

    var toItem=null;
    if (drag.lastSwapSlot) {
        targetGrid.el.querySelectorAll('.grid-item').forEach(function(el2) {
            if (parseInt(el2.dataset.slot)===drag.lastSwapSlot) toItem=el2._itemData;
        });
    }

    /* Save rotation on item object */
    drag.item._rotated = drag.isRotated;

    /* Send rotation to server immediately */
    $.post('https://qb-inventory/SetItemRotation', JSON.stringify({
        slot:drag.fromSlot, rotated:drag.isRotated
    }));

    $.post('https://qb-inventory/SetInventoryData', JSON.stringify({
        fromInventory:drag.fromInv, toInventory:toInvStr,
        fromSlot:drag.fromSlot, toSlot:toSlot,
        fromAmount:amount, toAmount:toItem?toItem.amount:0,
        rotated:drag.isRotated
    }));
    performLocalMove(drag,toCol,toRow,toSlot,toInvStr,targetGrid,toItem,amount,dw,dh);
});

function performLocalMove(d,toCol,toRow,toSlot,toInvStr,targetGrid,toItem,amount,dw,dh) {
    var step=cellStep();
    var dwo=d.isRotated?d.h:d.w, dho=d.isRotated?d.w:d.h;
    itemCells(d.origCol,d.origRow,dwo,dho,d.fromState.cols,d.fromState.rows)
        .forEach(function(ci){delete d.fromState.occupied[ci];});
    if (toItem&&d.lastSwapSlot) {
        var swapSz=getItemSize(toItem);
        var swapZero=d.lastSwapSlot-1;
        var swapCol=swapZero%targetGrid.state.cols, swapRow=Math.floor(swapZero/targetGrid.state.cols);
        itemCells(swapCol,swapRow,swapSz[0],swapSz[1],targetGrid.state.cols,targetGrid.state.rows)
            .forEach(function(ci){delete targetGrid.state.occupied[ci];});
        var newSwapEl=targetGrid.el.querySelector('[data-slot="'+d.lastSwapSlot+'"]');
        if (newSwapEl) {
            newSwapEl.style.left=(d.origCol*step)+'px'; newSwapEl.style.top=(d.origRow*step)+'px';
            newSwapEl.dataset.col=d.origCol; newSwapEl.dataset.row=d.origRow;
            newSwapEl.dataset.slot=d.fromSlot; newSwapEl._itemData.slot=d.fromSlot;
            if (d.fromInv!==toInvStr) {
                var fromCont=document.querySelector(d.fromInv==='other'?'.other-inventory':'.player-inventory');
                if (fromCont) {
                    fromCont.appendChild(newSwapEl);
                    var fromState2=d.fromInv==='player'?gridState.player:gridState.other;
                    attachDragListeners(newSwapEl,fromCont,fromState2);
                    itemCells(d.origCol,d.origRow,swapSz[0],swapSz[1],fromState2.cols,fromState2.rows)
                        .forEach(function(ci){fromState2.occupied[ci]=d.fromSlot;});
                }
            } else {
                itemCells(d.origCol,d.origRow,swapSz[0],swapSz[1],d.fromState.cols,d.fromState.rows)
                    .forEach(function(ci){d.fromState.occupied[ci]=d.fromSlot;});
            }
        }
    }
    d.el.style.left=(toCol*step)+'px'; d.el.style.top=(toRow*step)+'px';
    d.el.dataset.col=toCol; d.el.dataset.row=toRow;
    d.el.dataset.slot=toSlot; d.el._itemData.slot=toSlot;
    d.el.style.width=(dw*step-GRID.GAP)+'px'; d.el.style.height=(dh*step-GRID.GAP)+'px';
    d.el.dataset.rotated=d.isRotated?'1':'0';
    var szEl=d.el.querySelector('.grid-item-size');
    if (szEl) { var sb=getItemSize(d.item); szEl.textContent=(d.isRotated?sb[1]:sb[0])+'×'+(d.isRotated?sb[0]:sb[1]); }
    if (d.fromInv!==toInvStr) {
        targetGrid.el.appendChild(d.el);
        attachDragListeners(d.el,targetGrid.el,targetGrid.state);
    }
    itemCells(toCol,toRow,dw,dh,targetGrid.state.cols,targetGrid.state.rows)
        .forEach(function(ci){targetGrid.state.occupied[ci]=toSlot;});
}

/* ═══════════════════════════════════════════════════════════════
   GLOBALS
═══════════════════════════════════════════════════════════════ */
var InventoryOption="0,0,0";
var totalWeight=0, totalWeightOther=0, playerMaxWeight=0, otherMaxWeight=0, otherLabel="";
var ClickedItemData={}, IsDragging=false, inInventory=false, requiredItemOpen=false;

/* ═══════════════════════════════════════════════════════════════
   KEYBOARD — ESC/TAB close only (hotkeys 1/2/3 handled in Lua)
═══════════════════════════════════════════════════════════════ */
$(document).on('keydown', function(e) {
    if (e.repeat) return;
    if (!inInventory) return;
    switch (e.keyCode) {
        case 27: Inventory.Close(); break;
        case 9:  Inventory.Close(); break;
    }
});

/* ═══════════════════════════════════════════════════════════════
   DOUBLE-CLICK → USE ITEM
═══════════════════════════════════════════════════════════════ */
$(document).on('dblclick', '.grid-item', function(e) {
    e.preventDefault(); e.stopPropagation();
    if (drag.hasMoved) return;
    var item=this._itemData, invKey=this.dataset.invKey;
    if (!item) return;
    drag.active=false; hideGhost(); clearHighlights(); IsDragging=false;
    $.post('https://qb-inventory/UseItem', JSON.stringify({inventory:invKey, item:item}));
    Inventory.Close();
});

/* ═══════════════════════════════════════════════════════════════
   CONTEXT MENU
═══════════════════════════════════════════════════════════════ */
var menu=document.getElementById('inv-context-menu');
var ctxName=document.getElementById('ctx-item-name');
var ctxUse=document.getElementById('ctx-use');
var ctxGive=document.getElementById('ctx-give');
var ctxInfo=document.getElementById('ctx-info');
var activeItem=null, activeInv=null;

function showMenu(x,y,d,inv) {
    activeItem=d; activeInv=inv;
    ctxName.textContent=d.label||d.name||'Item';
    menu.style.display='block';
    var mw=menu.offsetWidth||175, mh=menu.offsetHeight||130;
    menu.style.left=Math.min(x+2,window.innerWidth-mw-6)+'px';
    menu.style.top=Math.min(y+2,window.innerHeight-mh-6)+'px';
}
function hideMenu() { menu.style.display='none'; activeItem=null; activeInv=null; }

document.getElementById('qbcore-inventory').addEventListener('contextmenu',function(e){e.preventDefault();});
document.addEventListener('mousedown', function(e) {
    if (e.button!==2) return;
    var itemEl=e.target.closest('.grid-item');
    if (itemEl&&!e.target.closest('.equip-slot')) {
        e.preventDefault(); e.stopPropagation();
        var d=itemEl._itemData; if(!d){hideMenu();return;}
        showMenu(e.clientX,e.clientY,d,itemEl.dataset.invKey);
    }
}, true);
document.addEventListener('mousedown',function(e){if(e.button===0&&!menu.contains(e.target))hideMenu();});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){hideMenu();hideInfo();}});

ctxUse.addEventListener('click',function(){
    if(!activeItem)return;
    var item=activeItem, inv=activeInv; hideMenu();
    $.post('https://qb-inventory/UseItem',JSON.stringify({inventory:inv,item:item}));
    Inventory.Close();
});
ctxGive.addEventListener('click',function(){
    if(!activeItem)return;
    $.post('https://qb-inventory/GiveItem',JSON.stringify({inventory:activeInv,item:activeItem,amount:1}));
    hideMenu();
});

var infoPopup=document.getElementById('ctx-info-popup');
function hideInfo(){if(infoPopup)infoPopup.style.display='none';}
ctxInfo.addEventListener('click',function(){
    if(!activeItem)return;
    var d=activeItem;
    document.getElementById('ctx-info-title').textContent=d.label||d.name||'–';
    document.getElementById('ctx-info-desc').textContent=d.description||(d.info&&d.info.description)||'–';
    var sz=getItemSize(d);
    document.getElementById('ctx-info-stats').innerHTML=
        '<div>الوزن: <b style="color:#c8d8e4">'+(d.weight?(d.weight/1000).toFixed(2)+' kg':'–')+'</b></div>'+
        '<div>العدد: <b style="color:#c8d8e4">'+(d.amount||'–')+'</b></div>'+
        '<div>الجودة: <b style="color:#c8d8e4">'+((d.info&&d.info.quality!=null)?Math.floor(d.info.quality)+'%':'–')+'</b></div>'+
        '<div>الحجم: <b style="color:#c8d8e4">'+sz[0]+'×'+sz[1]+'</b></div>';
    infoPopup.style.display='block'; hideMenu();
});
document.addEventListener('mousedown',function(e){
    if(infoPopup&&infoPopup.style.display!=='none'&&!infoPopup.contains(e.target))hideInfo();
});

/* Weapon attachment handler */
$(document).on('click','.grid-item',function(e){
    e.preventDefault();
    var ItemData=this._itemData;
    if(ItemData&&ItemData.name&&ItemData.name.split('_')[0]==='weapon'){
        if(!$('#weapon-attachments').length){
            $('.inv-options-list').append('<div class="inv-option-item" id="weapon-attachments"><p><i style="margin-top:1rem" class="fas fa-gun"></i></p></div>');
            $('#weapon-attachments').show(); ClickedItemData=ItemData;
        } else if(ClickedItemData===ItemData){
            $('#weapon-attachments').fadeOut(250,function(){$(this).remove();}); ClickedItemData={};
        } else ClickedItemData=ItemData;
    } else {
        ClickedItemData={};
        if($('#weapon-attachments').length)$('#weapon-attachments').fadeOut(250,function(){$(this).remove();});
    }
});
$(document).on('click','#inv-close',function(e){e.preventDefault();Inventory.Close();});
$(document).on('click','.weapon-attachments-back',function(e){
    e.preventDefault();
    $('#qbcore-inventory').css({display:'block',left:'0vw'});
    $('.weapon-attachments-container').css({display:'none'});
});

/* ═══════════════════════════════════════════════════════════════
   WEIGHT SYNC
═══════════════════════════════════════════════════════════════ */
function fmt(g){return (g/1000).toFixed(2);}
function syncWeights(){
    var el=document.getElementById('player-inv-subheader-weight');
    if(el)el.textContent='الوزن: '+fmt(totalWeight)+'/'+fmt(playerMaxWeight);
    var fill=document.getElementById('player-inv-weight-fill');
    if(fill&&playerMaxWeight>0)fill.style.width=Math.min(100,(totalWeight/playerMaxWeight)*100).toFixed(1)+'%';
    var el2=document.getElementById('other-inv-subheader-weight');
    if(el2)el2.textContent='الوزن: '+fmt(totalWeightOther)+'/'+fmt(otherMaxWeight);
    var fill2=document.getElementById('other-inv-weight-fill');
    if(fill2&&otherMaxWeight>0)fill2.style.width=Math.min(100,(totalWeightOther/otherMaxWeight)*100).toFixed(1)+'%';
}

/* ═══════════════════════════════════════════════════════════════
   PANEL DRAG
═══════════════════════════════════════════════════════════════ */
var POS_KEY='qb_inv_v4_pos';
function loadPositions(){try{var s=localStorage.getItem(POS_KEY);return s?JSON.parse(s):null;}catch(e){return null;}}
function savePositions(){
    var lp=document.getElementById('panel-player'),op=document.getElementById('panel-other');
    if(!lp||!op)return;
    try{localStorage.setItem(POS_KEY,JSON.stringify({player:{left:lp.style.left,top:lp.style.top},other:{left:op.style.left,top:op.style.top}}));}catch(e){}
}
function defaultPositions(lp,op){
    var lpw=lp.offsetWidth||700, lph=lp.offsetHeight||700;
    var cx=window.innerWidth/2, cy=window.innerHeight/2;
    lp.style.transform='none'; op.style.transform='none';
    lp.style.left=Math.max(0,Math.round(cx-lpw-18))+'px'; lp.style.top=Math.max(0,Math.round(cy-lph/2))+'px';
    op.style.left=Math.max(0,Math.round(cx+18))+'px'; op.style.top=lp.style.top;
}
function applyPositions(lp,op){
    var saved=loadPositions();
    if(saved&&saved.player&&saved.other){
        lp.style.transform='none'; op.style.transform='none';
        lp.style.left=saved.player.left; lp.style.top=saved.player.top;
        op.style.left=saved.other.left;  op.style.top=saved.other.top;
    } else defaultPositions(lp,op);
}
function makeDraggable(panelId,handleId){
    var panel=document.getElementById(panelId),handle=document.getElementById(handleId);
    if(!panel||!handle)return;
    var startX,startY,baseLeft,baseTop,isDragging=false,rafId=null,pendingX=0,pendingY=0;
    handle.addEventListener('mousedown',function(e){
        if(e.button!==0||drag.active)return;
        e.preventDefault();e.stopPropagation();isDragging=true;
        startX=e.clientX;startY=e.clientY;
        var r=panel.getBoundingClientRect();baseLeft=r.left;baseTop=r.top;
        panel.style.left=baseLeft+'px';panel.style.top=baseTop+'px';
        panel.style.transform='none';panel.style.zIndex='1020';handle.style.cursor='grabbing';
    });
    document.addEventListener('mousemove',function(e){
        if(!isDragging)return;pendingX=e.clientX-startX;pendingY=e.clientY-startY;
        if(rafId)return;
        rafId=requestAnimationFrame(function(){rafId=null;if(!isDragging)return;
            panel.style.left=Math.max(0,Math.min(window.innerWidth-panel.offsetWidth,baseLeft+pendingX))+'px';
            panel.style.top=Math.max(0,Math.min(window.innerHeight-panel.offsetHeight,baseTop+pendingY))+'px';
        });
    });
    document.addEventListener('mouseup',function(){
        if(!isDragging)return;isDragging=false;
        if(rafId){cancelAnimationFrame(rafId);rafId=null;}
        panel.style.zIndex='1010';handle.style.cursor='grab';savePositions();
    });
}
function initPanelDrag(){
    makeDraggable('panel-player','drag-handle-player');
    makeDraggable('panel-other','drag-handle-other');
    var lp=document.getElementById('panel-player'),op=document.getElementById('panel-other');
    if(lp&&op)applyPositions(lp,op);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initPanelDrag);
else setTimeout(initPanelDrag,0);
window.addEventListener('message',function(e){
    if(e.data&&e.data.action==='resetPanelPositions'){
        var lp=document.getElementById('panel-player'),op=document.getElementById('panel-other');
        if(lp&&op){try{localStorage.removeItem(POS_KEY);}catch(x){}defaultPositions(lp,op);}
    }
});

(function(){
    function setupCollapse(btnId,containerId){
        var btn=document.getElementById(btnId),container=document.getElementById(containerId);
        if(!btn||!container)return;
        var collapsed=false;
        btn.addEventListener('click',function(e){
            e.stopPropagation();collapsed=!collapsed;
            container.classList.toggle('panel-collapsed',collapsed);
            btn.textContent=collapsed?'↩':'✕';btn.classList.toggle('is-expanded',collapsed);
        });
    }
    setupCollapse('collapse-player','panel-player');setupCollapse('collapse-other','panel-other');
    window.addEventListener('message',function(e){
        if(e.data&&e.data.action==='close'){
            ['panel-player','panel-other'].forEach(function(id){var el=document.getElementById(id);if(el)el.classList.remove('panel-collapsed');});
            ['collapse-player','collapse-other'].forEach(function(id){var b=document.getElementById(id);if(b){b.textContent='✕';b.classList.remove('is-expanded');}});
        }
    });
})();

/* ═══════════════════════════════════════════════════════════════
   INVENTORY OBJECT
═══════════════════════════════════════════════════════════════ */
var Inventory={};
Inventory.Error=function(){$.post('https://qb-inventory/PlayDropFail',JSON.stringify({}));};

Inventory.Open=function(data){
    totalWeight=0; totalWeightOther=0; playerMaxWeight=data.maxweight||0;

    var playerCont=document.querySelector('.player-inventory');
    gridState.player={cols:GRID.LP_COLS,rows:GRID.LP_ROWS,occupied:{}};
    buildGridCells(playerCont,GRID.LP_COLS,GRID.LP_ROWS);
    playerCont.dataset.inventory='player';
    if(data.inventory){
        var arr=Array.isArray(data.inventory)?data.inventory:Object.values(data.inventory);
        arr.forEach(function(item){if(item)totalWeight+=item.weight*(item.amount||1);});
    }
    populateGrid(playerCont,data.inventory,gridState.player);

    var otherCont=document.querySelector('.other-inventory');
    if(data.other&&data.other!==''&&data.other!==null){
        var _otype=data.other.name?data.other.name.split('-')[0]:'';
        if(_otype!=='none'&&data.other.name!=='none-inv'){
            document.getElementById('panel-other').style.display='';
            var otherSlots=data.other.slots||(GRID.RP_COLS*GRID.RP_ROWS);
            var otherCols=GRID.RP_COLS, otherRows=Math.ceil(otherSlots/otherCols);
            gridState.other={cols:otherCols,rows:otherRows,occupied:{}};
            buildGridCells(otherCont,otherCols,otherRows);
            otherCont.dataset.inventory=data.other.name;
            var titleEl=document.getElementById('other-panel-header-title');
            if(titleEl&&data.other.label)titleEl.textContent=data.other.label;
            otherMaxWeight=data.other.maxweight||100000; otherLabel=data.other.label||'';
            if(data.other.inventory){
                var arr2=Array.isArray(data.other.inventory)?data.other.inventory:Object.values(data.other.inventory);
                arr2.forEach(function(item){if(item)totalWeightOther+=item.weight*(item.amount||1);});
            }
            populateGrid(otherCont,data.other.inventory,gridState.other);
        } else {
            document.getElementById('panel-other').style.display='none';
        }
        document.getElementById('other-inv-label').innerHTML=data.other.label||'';
        otherMaxWeight=data.other.maxweight||100000; otherLabel=data.other.label||'';
    } else {
        document.getElementById('panel-other').style.display='none';
        otherMaxWeight=100000; otherLabel='';
    }

    $('#qbcore-inventory').show();
    /* Equip panel shown — state will be refreshed by setEquipSlots message from server */
    var ep=document.getElementById('equip-slots-panel');
    if(ep)ep.style.display='flex';
    refreshEquipPanel();
    inInventory=true;
    syncWeights();

    if(data.maxammo)$.each(data.maxammo,function(i){$('#'+i+'_ammo').find('.ammo-box-amount').css({height:'0%'});});
    if(data.Ammo&&data.maxammo)$.each(data.Ammo,function(i,amount){
        var Handler=i.split('_'),Type=Handler[1]?Handler[1].toLowerCase():'';
        if(!Type||!data.maxammo[Type])return;
        if(amount>data.maxammo[Type])amount=data.maxammo[Type];
        var Pct=(amount/data.maxammo[Type])*100;
        $('#'+Type+'_ammo').find('.ammo-box-amount').css({height:Pct+'%'});
        $('#'+Type+'_ammo').find('span').html(amount);
    });
    var lp=document.getElementById('panel-player'),op=document.getElementById('panel-other');
    if(lp&&op)setTimeout(function(){applyPositions(lp,op);},30);
};

Inventory.Close=function(){
    $('.ply-iteminfo-container').css('opacity','0.0');
    $('.z-hotbar-inventory').hide();
    $('.requiredItem-container').hide();
    $('#qbcore-inventory').hide();
    var ep=document.getElementById('equip-slots-panel');
    if(ep)ep.style.display='none';
    inInventory=false;
    /* equipSlots NOT cleared — persist across open/close */
    $.post('https://qb-inventory/CloseInventory',JSON.stringify({}));
};

Inventory.Update=function(data){
    totalWeight=0; totalWeightOther=0;
    var playerCont=document.querySelector('.player-inventory');
    gridState.player={cols:GRID.LP_COLS,rows:GRID.LP_ROWS,occupied:{}};
    buildGridCells(playerCont,GRID.LP_COLS,GRID.LP_ROWS);
    if(data.inventory){
        var arr=Array.isArray(data.inventory)?data.inventory:Object.values(data.inventory);
        arr.forEach(function(item){if(item)totalWeight+=item.weight*(item.amount||1);});
    }
    populateGrid(playerCont,data.inventory,gridState.player);
    syncWeights();
};

Inventory.ToggleHotbar=function(data){
    if(data.open){
        $('.z-hotbar-inventory').html('');
        for(var i=1;i<6;i++){
            $('.z-hotbar-inventory').append(
                '<div class="z-hotbar-item-slot" data-zhotbarslot="'+i+'">'+
                '<div class="z-hotbar-item-slot-key"><p>'+i+'</p></div>'+
                '<div class="z-hotbar-item-slot-img"></div>'+
                '<div class="z-hotbar-item-slot-label"><p>&nbsp;</p></div></div>');
        }
        if(data.items)$.each(data.items,function(i,item){
            if(!item)return;
            $('.z-hotbar-inventory').find('[data-zhotbarslot='+item.slot+']').html(
                '<div class="z-hotbar-item-slot-key"><p>'+item.slot+'</p></div>'+
                '<div class="z-hotbar-item-slot-img"><img src="images/'+item.image+'" alt="'+item.name+'"></div>'+
                '<div class="z-hotbar-item-slot-amount"><p>'+item.amount+'</p></div>'+
                '<div class="z-hotbar-item-slot-label"><p>'+item.label+'</p></div>');
        });
        $('.z-hotbar-inventory').fadeIn(150);
    } else $('.z-hotbar-inventory').fadeOut(150,function(){$(this).html('');});
};

Inventory.itemBox=function(data){
    var actionLabel='تم الاستخدام',typeClass='notif-used',badge='';
    if(data.type==='add'){actionLabel='تمت الإضافة';typeClass='notif-add';badge='+'+(data.itemAmount||1);}
    else if(data.type==='remove'){actionLabel='تمت الإزالة';typeClass='notif-remove';badge='-'+(data.itemAmount||1);}
    else badge='×'+(data.itemAmount||1);
    var imgSrc='images/'+(data.item.image||data.item.name+'.png');
    var label=data.item.label||data.item.name||'';
    var $card=$("<div class='notif-card "+typeClass+"'><div class='notif-img'><img src='"+imgSrc+"' alt='"+label+"'></div><div class='notif-text'><div class='notif-action'>"+actionLabel+"</div><div class='notif-name'>"+label+"</div></div><div class='notif-badge'>"+badge+"</div></div>");
    $('.notif-container').append($card);
    $card[0].offsetHeight; $card.addClass('notif-in');
    setTimeout(function(){$card.addClass('notif-out');setTimeout(function(){$card.remove();},350);},2800);
    if($('.notif-container .notif-card').length>5)$('.notif-container .notif-card').first().remove();
};
Inventory.UseItem=function(data){Inventory.itemBox({item:data.item,itemAmount:1,type:'used'});};
Inventory.RequiredItem=function(data){
    if(data.toggle){
        if(!requiredItemOpen){
            $('.requiredItem-container').html('');
            $.each(data.items,function(index,item){
                $('.requiredItem-container').hide()
                    .append('<div class="requiredItem-box"><div id="requiredItem-action">Required</div><div id="requiredItem-label"><p>'+item.label+'</p></div><div id="requiredItem-image"><div class="item-slot-img"><img src="images/'+item.image+'" alt="'+item.name+'"></div></div></div>')
                    .show();
            });
            requiredItemOpen=true;
        }
    } else {
        $('.requiredItem-container').hide();
        setTimeout(function(){$('.requiredItem-container').html('');requiredItemOpen=false;},100);
    }
};

/* ═══════════════════════════════════════════════════════════════
   MESSAGE LISTENER
═══════════════════════════════════════════════════════════════ */
window.onload=function(){
    initGhost();
    window.addEventListener('message',function(event){
        switch(event.data.action){
            case 'open':
                Inventory.Open(event.data);
                /* NO drag-amount-box — removed */
                break;
            case 'close':
                Inventory.Close();
                break;
            case 'update':   Inventory.Update(event.data);       break;
            case 'itemBox':  Inventory.itemBox(event.data);       break;
            case 'requiredItem': Inventory.RequiredItem(event.data); break;
            case 'toggleHotbar': Inventory.ToggleHotbar(event.data); break;

            /* Server sends equipped items on inventory open */
            case 'setEquipSlots':
                if (event.data.slots) {
                    ['backpack','primary','secondary','melee'].forEach(function(t) {
                        equipSlots[t] = event.data.slots[t] || null;
                    });
                    refreshEquipPanel();
                }
                break;

            case 'RobMoney':
                $('.inv-options-list').append('<div class="inv-option-item" id="rob-money"><p><i style="margin-top:1rem" class="fas fa-hand-holding-dollar"></i></p></div>');
                $('#rob-money').data('TargetId',event.data.TargetId);
                break;
        }
    });
};

$(document).on('click','#rob-money',function(e){
    e.preventDefault();
    $.post('https://qb-inventory/RobMoney',JSON.stringify({TargetId:$(this).data('TargetId')}));
    $('#rob-money').remove();
});

$('#item-give').droppable({hoverClass:'button-hover',drop:function(event,ui){
    setTimeout(function(){IsDragging=false;},300);
    var fromData=ui.draggable[0]._itemData;
    var fromInventory=ui.draggable.parent().attr('data-inventory');
    var amount=fromData?fromData.amount:1;
    if(fromData)$.post('https://qb-inventory/GiveItem',JSON.stringify({inventory:fromInventory,item:fromData,amount:parseInt(amount)}));
}});
