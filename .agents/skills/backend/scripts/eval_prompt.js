#!/usr/bin/env node

const fs = require('node:fs');

const FORBIDDEN_VEGAN_STEMS = [
  'м\'яс', 'м’яс', 'мяс', 'яловичин', 'свинин', 'курк', 'куряч', 'птиц', 'індич', 'індик',
  'риба', 'рибн', 'лосос', 'тунец', 'тунк', 'креветк', 'кальмар', 'морепродукт',
  'яйц', 'яєч', 'жовтк', 'молок', 'вершк', 'сир', 'масло', 'сметан', 'йогурт',
  'мед', 'желатин', 'сало', 'бекон', 'фарш', 'шинк',
];

const PLANT_BASED_MILK_PHRASES = [
  'соєве молоко', 'соєвого молока', 'соєвим молоком',
  'мигдалеве молоко', 'мигдалевого молока', 'мигдалевим молоком',
  'вівсяне молоко', 'вівсяного молока', 'вівсяним молоком',
  'кокосове молоко', 'кокосового молока', 'кокосовим молоком',
  'рослинне молоко', 'рослинного молока', 'рослинним молоком',
];

function evaluateOutput(data) {
  const issues = [];
  const passed = [];
  if (!data || typeof data !== 'object') return { success: false, issues: ['Payload is not a JSON object.'], passed };
  if (!Array.isArray(data.recipes)) return { success: false, issues: ['Missing "recipes" array.'], passed };

  if (data.recipes.length < 2 || data.recipes.length > 3) {
    issues.push(`Recipe count violation: expected 2 or 3, received ${data.recipes.length}.`);
  } else {
    passed.push(`Recipe count passed: ${data.recipes.length} recipes returned.`);
  }

  data.recipes.forEach((recipe, index) => {
    const number = index + 1;
    const required = ['title', 'diet_type', 'cooking_time', 'ingredients', 'instructions'];
    const missing = required.filter((field) => recipe?.[field] == null);
    if (missing.length) {
      issues.push(`Recipe #${number} missing fields: ${missing.join(', ')}.`);
      return;
    }

    const schemaIssues = [];
    if (typeof recipe.title !== 'string' || !recipe.title.trim()) schemaIssues.push('title must be non-empty');
    if (!['regular', 'vegan'].includes(recipe.diet_type)) schemaIssues.push('diet_type must be regular or vegan');
    if (typeof recipe.cooking_time !== 'string' || !recipe.cooking_time.trim()) schemaIssues.push('cooking_time must be non-empty');
    for (const field of ['ingredients', 'instructions']) {
      if (!Array.isArray(recipe[field]) || recipe[field].some((item) => typeof item !== 'string' || !item.trim())) {
        schemaIssues.push(`${field} must contain non-empty strings`);
      }
    }
    if (Array.isArray(recipe.instructions) && (recipe.instructions.length < 3 || recipe.instructions.length > 6)) {
      schemaIssues.push('instructions must contain 3–6 steps');
    }
    if (schemaIssues.length) {
      issues.push(`Recipe #${number} schema violation: ${schemaIssues.join('; ')}.`);
      return;
    }

    const recipeText = [recipe.title, ...recipe.ingredients, ...recipe.instructions];
    const nonUkrainian = recipeText.filter((text) => !/[А-ЩЬЮЯЄІЇҐа-щьюяєіїґ]/u.test(text));
    if (nonUkrainian.length) issues.push(`Recipe #${number} contains text without Ukrainian Cyrillic.`);
    else passed.push(`Recipe #${number}: Ukrainian text confirmed.`);

    if (recipe.diet_type === 'vegan') {
      let allText = recipeText.join(' ').toLowerCase();
      for (const phrase of PLANT_BASED_MILK_PHRASES) allText = allText.replaceAll(phrase, '');
      const violations = FORBIDDEN_VEGAN_STEMS.filter((stem) => allText.includes(stem));
      if (violations.length) issues.push(`Recipe #${number} violates vegan safety: ${violations.join(', ')}.`);
      else passed.push(`Recipe #${number}: vegan keyword check passed.`);
    }
  });

  return { success: issues.length === 0, issues, passed };
}

function run() {
  const argument = process.argv[2];
  let raw;
  if (argument === '--stdin') raw = fs.readFileSync(0, 'utf8');
  else if (argument && argument !== '--test' && fs.existsSync(argument)) raw = fs.readFileSync(argument, 'utf8');
  else {
    raw = JSON.stringify({ recipes: [
      {
        title: 'Овочеве рагу з квасолею', diet_type: 'vegan', cooking_time: 'до 25 хв',
        ingredients: ['400 г квасолі', '2 картоплини', '1 морква', 'олія', 'сіль'],
        instructions: ['Наріжте овочі.', 'Обсмажте моркву на олії.', 'Додайте квасолю та тушкуйте 15 хв.'],
      },
      {
        title: 'Запечені помідори з тофу', diet_type: 'vegan', cooking_time: 'до 20 хв',
        ingredients: ['4 томати', '200 г тофу', 'зелень', '200 мл кокосового молока'],
        instructions: ['Розріжте томати.', 'Подрібніть тофу із зеленню.', 'Додайте кокосове молоко та запікайте.'],
      },
    ] });
  }

  try {
    const result = evaluateOutput(JSON.parse(raw));
    result.passed.forEach((message) => console.log(`  [PASS] ${message}`));
    result.issues.forEach((message) => console.error(`  [FAIL] ${message}`));
    if (!result.success) process.exitCode = 1;
    else console.log('Recipe quality checks passed.');
  } catch (error) {
    console.error(`Unable to evaluate recipe JSON: ${error.message}`);
    process.exitCode = 2;
  }
}

run();
