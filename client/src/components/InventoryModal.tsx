import { useState } from 'react';
import { CRAFTING_RECIPES, EQUIPMENT_CATALOG } from '../game/data/equipment';
import type {
  EquipmentSlot,
  EquippedGear,
  HeroClassId,
  InventoryItem,
  ItemRarity,
} from '../types/game';

interface InventoryModalProps {
  heroClass: HeroClassId;
  coins: number;
  health: number;
  maxHealth: number;
  inventory: InventoryItem[];
  equipped: EquippedGear;
  itemUpgrades: Record<string, number>;
  onUseItem: (itemId: string) => void;
  onToggleEquip: (item: InventoryItem) => void;
  onUpgradeItem: (itemId: string) => void;
  onCraftRecipe: (recipeId: string) => void;
  onClose: () => void;
}

const RARITY_COLORS: Record<ItemRarity, string> = {
  common: '#94a3b8',
  rare: '#38bdf8',
  epic: '#c084fc',
  legendary: '#fbbf24',
};

const SLOTS: Array<{ key: EquipmentSlot; label: string }> = [
  { key: 'weapon', label: 'Weapon' },
  { key: 'armor', label: 'Armor' },
  { key: 'helmet', label: 'Helmet' },
  { key: 'shield', label: 'Shield' },
  { key: 'ring', label: 'Ring' },
  { key: 'amulet', label: 'Amulet' },
  { key: 'relic', label: 'Relic' },
];

export function InventoryModal({
  heroClass,
  coins,
  health,
  maxHealth,
  inventory,
  equipped,
  itemUpgrades,
  onUseItem,
  onToggleEquip,
  onUpgradeItem,
  onCraftRecipe,
  onClose,
}: InventoryModalProps) {
  const [tab, setTab] = useState<'bag' | 'forge'>('bag');

  const qtyOf = (id: string) =>
    inventory.find((i) => i.id === id)?.quantity || 0;

  const formatDelta = (candidate: InventoryItem): string | null => {
    if (!candidate.slot) return null;
    const curId = equipped[candidate.slot];
    if (!curId || curId === candidate.id) return null;
    const curDef = EQUIPMENT_CATALOG[curId];
    const candDef = EQUIPMENT_CATALOG[candidate.id];
    if (!curDef || !candDef) return null;
    const dAtk = (candDef.bonuses.attackBonus || 0) - (curDef.bonuses.attackBonus || 0);
    const dDmg = (candDef.bonuses.damageBonus || 0) - (curDef.bonuses.damageBonus || 0);
    const dAc = (candDef.bonuses.acBonus || 0) - (curDef.bonuses.acBonus || 0);
    const dHp = (candDef.bonuses.maxHpBonus || 0) - (curDef.bonuses.maxHpBonus || 0);
    const parts: string[] = [];
    if (dAtk) parts.push(`${dAtk > 0 ? '+' : ''}${dAtk} ATK`);
    if (dDmg) parts.push(`${dDmg > 0 ? '+' : ''}${dDmg} DMG`);
    if (dAc) parts.push(`${dAc > 0 ? '+' : ''}${dAc} AC`);
    if (dHp) parts.push(`${dHp > 0 ? '+' : ''}${dHp} HP`);
    return parts.length ? `vs Equipped: ${parts.join(', ')}` : 'Same stats as equipped';
  };

  return (
    <div className="dialogue-backdrop" role="dialog" aria-modal="true">
      <div className="journal-modal" style={{ maxWidth: 640 }}>
        <div className="dialogue-header">
          <div>
            <h2 className="dialogue-npc-name">Satchel, Gear &amp; Forge</h2>
            <p className="dialogue-npc-title">
              Coins: <strong style={{ color: '#fbbf24' }}>{coins}</strong> • HP:{' '}
              <strong style={{ color: '#86efac' }}>
                {health}/{maxHealth}
              </strong>{' '}
              • Capacity: {inventory.length}/24
            </p>
          </div>
          <div className="dialogue-header-actions">
            <button
              type="button"
              className={`dialogue-tab-btn ${tab === 'bag' ? 'is-active' : ''}`}
              onClick={() => setTab('bag')}
            >
              Satchel &amp; Gear
            </button>
            <button
              type="button"
              className={`dialogue-tab-btn ${tab === 'forge' ? 'is-active' : ''}`}
              onClick={() => setTab('forge')}
            >
              Blacksmith Forge
            </button>
            <button type="button" className="dialogue-close-btn" onClick={onClose}>
              Close [ESC]
            </button>
          </div>
        </div>

        {tab === 'bag' ? (
          <>
            <div
              className="dnd-stat-grid"
              style={{
                marginBottom: 12,
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              }}
            >
              {SLOTS.map(({ key, label }) => {
                const itemId = equipped[key];
                const def = itemId ? EQUIPMENT_CATALOG[itemId] : null;
                const upg = itemId ? itemUpgrades[itemId] || 0 : 0;
                return (
                  <div key={key} className="dnd-stat-box">
                    <span className="dnd-stat-label">{label}</span>
                    <span
                      className="dnd-stat-score"
                      style={{
                        color: def ? '#fbbf24' : '#94a3b8',
                        marginTop: 4,
                        fontSize: 10,
                      }}
                    >
                      {def ? `${def.name}${upg > 0 ? ` +${upg}` : ''}` : 'Empty'}
                    </span>
                  </div>
                );
              })}
            </div>

            {inventory.length === 0 ? (
              <p className="journal-empty">
                Your satchel is empty. Explore the realms for Healing Herbs,
                loot materials from enemies, or open secret chests!
              </p>
            ) : (
              <div className="journal-list">
                {inventory.map((item) => {
                  const isEquipped =
                    Boolean(item.slot) && equipped[item.slot!] === item.id;
                  const def = EQUIPMENT_CATALOG[item.id];
                  const rarity: ItemRarity = item.rarity || def?.rarity || 'common';
                  const allowed = item.allowedClasses || def?.allowedClasses;
                  const classAllowed = !allowed || allowed.includes(heroClass);
                  const upg = itemUpgrades[item.id] || 0;
                  const compareText = !isEquipped ? formatDelta(item) : null;
                  return (
                    <div key={item.id} className="journal-item">
                      <div className="journal-item-top">
                        <span className="journal-item-title">
                          {item.name}
                          {upg > 0 ? ` +${upg}` : ''} ×{item.quantity}
                          {isEquipped ? ' (Equipped)' : ''}
                        </span>
                        <span
                          className="journal-reward"
                          style={{ color: RARITY_COLORS[rarity] }}
                        >
                          {rarity.toUpperCase()} {(item.type || 'item').toUpperCase()}
                        </span>
                      </div>
                      {item.description && (
                        <p className="journal-item-desc">{item.description}</p>
                      )}
                      {compareText && (
                        <p
                          className="journal-item-desc"
                          style={{ color: '#38bdf8', fontSize: 10 }}
                        >
                          {compareText}
                        </p>
                      )}
                      <div
                        style={{
                          marginTop: 8,
                          display: 'flex',
                          gap: 6,
                          alignItems: 'center',
                        }}
                      >
                        {item.type === 'consumable' && (
                          <button
                            type="button"
                            className="dialogue-chip"
                            disabled={health >= maxHealth}
                            onClick={() => onUseItem(item.id)}
                          >
                            {health >= maxHealth ? 'HP Full' : 'Use (+30 HP)'}
                          </button>
                        )}
                        {item.slot && (
                          <button
                            type="button"
                            className={`dialogue-chip ${isEquipped ? 'is-selected-lang' : ''}`}
                            disabled={!isEquipped && !classAllowed}
                            onClick={() => onToggleEquip(item)}
                          >
                            {isEquipped
                              ? 'Unequip'
                              : classAllowed
                                ? `Equip (${item.slot})`
                                : `Requires: ${allowed?.join('/')}`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <div className="journal-list">
            <div className="journal-item">
              <div className="journal-item-top">
                <span className="journal-item-title">Materials</span>
                <span className="journal-reward">
                  Iron Ore: {qtyOf('iron_ore')} · Sun Shard: {qtyOf('sun_shard')} · Ether Dust: {qtyOf('ether_dust')}
                </span>
              </div>
            </div>

            {inventory
              .filter((i) => Boolean(i.slot))
              .map((item) => {
                const lvl = itemUpgrades[item.id] || 0;
                const costCoins = (lvl + 1) * 20;
                const needOre = lvl + 1;
                const canUpg =
                  lvl < 3 && coins >= costCoins && qtyOf('iron_ore') >= needOre;
                return (
                  <div key={`upg-${item.id}`} className="journal-item">
                    <div className="journal-item-top">
                      <span className="journal-item-title">
                        Upgrade: {item.name} (+{lvl} -&gt; +{Math.min(3, lvl + 1)})
                      </span>
                      <button
                        type="button"
                        className="dialogue-chip"
                        disabled={!canUpg}
                        onClick={() => onUpgradeItem(item.id)}
                      >
                        {lvl >= 3
                          ? 'Max (+3)'
                          : `Forge (${costCoins}c, ${needOre} Ore)`}
                      </button>
                    </div>
                  </div>
                );
              })}

            {CRAFTING_RECIPES.map((rec) => {
              const out = EQUIPMENT_CATALOG[rec.outputItemId];
              if (!out) return null;
              const matsText = Object.entries(rec.materials)
                .map(([id, n]) => `${n} ${EQUIPMENT_CATALOG[id]?.name || id}`)
                .join(', ');
              const hasMats = Object.entries(rec.materials).every(
                ([id, n]) => qtyOf(id) >= n,
              );
              const canCraft = coins >= rec.costCoins && hasMats;
              return (
                <div key={rec.id} className="journal-item">
                  <div className="journal-item-top">
                    <span className="journal-item-title">
                      Craft: {out.name}
                    </span>
                    <button
                      type="button"
                      className="dialogue-chip"
                      disabled={!canCraft}
                      onClick={() => onCraftRecipe(rec.id)}
                    >
                      Craft ({rec.costCoins}c)
                    </button>
                  </div>
                  <p className="journal-item-desc">
                    {out.description} Requires: {matsText}.
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
