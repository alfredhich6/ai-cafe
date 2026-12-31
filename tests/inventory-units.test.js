import test from 'node:test';
import assert from 'node:assert/strict';
import { isPositiveDecimalQuantity, recipeEntryUnit, recipeQuantityToStockUnit } from '../src/inventory-units.js';

test('recipe entry units are practical while preserving stock-unit meaning', () => {
  assert.equal(recipeEntryUnit('KG'), 'g');
  assert.equal(recipeEntryUnit('G'), 'g');
  assert.equal(recipeEntryUnit('L'), 'ml');
  assert.equal(recipeEntryUnit('ML'), 'ml');
  assert.equal(recipeEntryUnit('EACH'), 'each');
});

test('gram and millilitre conversion is exact decimal-string arithmetic', () => {
  assert.equal(recipeQuantityToStockUnit('18', 'KG'), '0.018');
  assert.equal(recipeQuantityToStockUnit('18.5', 'KG'), '0.0185');
  assert.equal(recipeQuantityToStockUnit('0.001', 'KG'), '0.000001');
  assert.equal(recipeQuantityToStockUnit('18.000', 'KG'), '0.018');
  assert.equal(recipeQuantityToStockUnit('250', 'L'), '0.25');
  assert.equal(recipeQuantityToStockUnit('0.001', 'L'), '0.000001');
  assert.equal(recipeQuantityToStockUnit('1000', 'KG'), '1');
});

test('non-converted stock units preserve the entered decimal string', () => {
  assert.equal(recipeQuantityToStockUnit('0.125', 'G'), '0.125');
  assert.equal(recipeQuantityToStockUnit('2.500', 'ML'), '2.500');
  assert.equal(recipeQuantityToStockUnit('3', 'EACH'), '3');
});

test('invalid decimal strings are rejected for scaled units', () => {
  assert.equal(recipeQuantityToStockUnit('1e3', 'KG'), '');
  assert.equal(recipeQuantityToStockUnit('-1', 'KG'), '');
  assert.equal(recipeQuantityToStockUnit('1.2.3', 'L'), '');
});

test('recipe quantity validation rejects zero, negatives and exponent notation', () => {
  assert.equal(isPositiveDecimalQuantity('18'), true);
  assert.equal(isPositiveDecimalQuantity('0.001'), true);
  assert.equal(isPositiveDecimalQuantity('0'), false);
  assert.equal(isPositiveDecimalQuantity('0.000'), false);
  assert.equal(isPositiveDecimalQuantity('-1'), false);
  assert.equal(isPositiveDecimalQuantity('1e3'), false);
  assert.equal(isPositiveDecimalQuantity('1.2.3'), false);
  assert.equal(recipeQuantityToStockUnit('1e3', 'G'), '');
  assert.equal(recipeQuantityToStockUnit('-1', 'EACH'), '');
});
