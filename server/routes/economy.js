const express = require('express');
const { CRAFTING_RECIPES, ITEMS_CATALOG } = require('../data/items');

const router = express.Router();

router.get('/economy/catalog', (_req, res) => {
  res.json({ items: ITEMS_CATALOG, recipes: CRAFTING_RECIPES });
});

router.post('/economy/validate-equip', (req, res) => {
  const { itemId, heroClass = 'yodha' } = req.body || {};
  const item = ITEMS_CATALOG[itemId];
  if (!item) {
    return res.status(404).json({ allowed: false, reason: 'Unknown item.' });
  }
  if (item.allowedClasses && !item.allowedClasses.includes(heroClass)) {
    return res.status(403).json({
      allowed: false,
      reason: `${item.name} requires class: ${item.allowedClasses.join(', ')}.`,
    });
  }
  return res.json({ allowed: true, item });
});

router.post('/economy/craft', (req, res) => {
  const { recipeId, coins = 0, inventory = [] } = req.body || {};
  const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) {
    return res.status(404).json({ error: 'Unknown crafting recipe.' });
  }
  if (coins < recipe.costCoins) {
    return res.status(400).json({ error: `Need ${recipe.costCoins} coins.` });
  }
  const counts = {};
  for (const it of Array.isArray(inventory) ? inventory : []) {
    if (it && typeof it.id === 'string') {
      counts[it.id] = (counts[it.id] || 0) + (Number(it.quantity) || 0);
    }
  }
  for (const [matId, need] of Object.entries(recipe.materials)) {
    if ((counts[matId] || 0) < need) {
      return res.status(400).json({ error: `Insufficient ${matId} (need ${need}).` });
    }
  }
  return res.json({
    ok: true,
    outputItem: ITEMS_CATALOG[recipe.outputItemId],
    costCoins: recipe.costCoins,
    materialsUsed: recipe.materials,
  });
});

router.post('/economy/upgrade', (req, res) => {
  const { itemId, currentLevel = 0, coins = 0, inventory = [] } = req.body || {};
  const item = ITEMS_CATALOG[itemId];
  if (!item || !item.slot) {
    return res.status(400).json({ error: 'Item cannot be upgraded.' });
  }
  if (currentLevel >= 3) {
    return res.status(400).json({ error: 'Item is already at max level (+3).' });
  }
  const costCoins = (currentLevel + 1) * 20;
  const needOre = currentLevel + 1;
  if (coins < costCoins) {
    return res.status(400).json({ error: `Need ${costCoins} coins to upgrade.` });
  }
  const oreQty =
    (Array.isArray(inventory) ? inventory : []).find((i) => i && i.id === 'iron_ore')
      ?.quantity || 0;
  if (oreQty < needOre) {
    return res.status(400).json({ error: `Need ${needOre} Iron Ore to upgrade.` });
  }
  return res.json({
    ok: true,
    itemId,
    newLevel: currentLevel + 1,
    costCoins,
    materialsUsed: { iron_ore: needOre },
  });
});

module.exports = router;
