// src/lib/usda.ts
// Shared helpers for USDA FoodData Central API

const USDA_BASE = 'https://api.nal.usda.gov/fdc/v1'

// ── Nutrient IDs we care about ───────────────────────────────────────────────
const NUTRIENT_CALORIES = 1008
const NUTRIENT_PROTEIN  = 1003
const NUTRIENT_CARBS    = 1005
const NUTRIENT_FAT      = 1004

// ── Response types ────────────────────────────────────────────────────────────
export interface USDAFoodNutrient {
  nutrientId:   number
  nutrientName: string
  unitName:     string
  value:        number
}

export interface USDAFood {
  fdcId:          number
  description:    string
  foodNutrients:  USDAFoodNutrient[]
}

export interface USDASearchResponse {
  foods:       USDAFood[]
  totalHits:   number
  currentPage: number
}

export interface NutritionPer100g {
  fdcId:    number
  name:     string
  calories: number
  protein:  number
  carbs:    number
  fat:      number
}

// ── Private helpers ───────────────────────────────────────────────────────────
function getNutrient(food: USDAFood, nutrientId: number): number {
  const match = food.foodNutrients.find((n) => n.nutrientId === nutrientId)
  return match ? Math.round(match.value) : 0
}

function mapFood(food: USDAFood): NutritionPer100g {
  return {
    fdcId:    food.fdcId,
    name:     food.description,
    calories: getNutrient(food, NUTRIENT_CALORIES),
    protein:  getNutrient(food, NUTRIENT_PROTEIN),
    carbs:    getNutrient(food, NUTRIENT_CARBS),
    fat:      getNutrient(food, NUTRIENT_FAT),
  }
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Search the USDA database by free-text query.
 * Returns up to `pageSize` results mapped to our NutritionPer100g shape.
 */
export async function fetchFoodSearch(
  query: string,
  pageSize = 10,
): Promise<NutritionPer100g[]> {
  const apiKey = import.meta.env.VITE_USDA_API_KEY as string | undefined
  if (!apiKey) throw new Error('Missing VITE_USDA_API_KEY')
  if (!query.trim()) return []

  const url = new URL(`${USDA_BASE}/foods/search`)
  url.searchParams.set('query', query.trim())
  url.searchParams.set('api_key', apiKey)
  url.searchParams.set('pageSize', String(pageSize))

  const res = await fetch(url.toString())
  if (!res.ok) throw new Error(`USDA search failed (${res.status})`)

  const data: USDASearchResponse = await res.json()
  return (data.foods ?? []).map(mapFood)
}

/**
 * Fetch a single food item by FDC ID.
 */
export async function fetchFoodById(fdcId: number): Promise<NutritionPer100g> {
  const apiKey = import.meta.env.VITE_USDA_API_KEY as string | undefined
  if (!apiKey) throw new Error('Missing VITE_USDA_API_KEY')

  const url = `${USDA_BASE}/food/${fdcId}?api_key=${apiKey}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`USDA fetch failed (${res.status})`)

  const food: USDAFood = await res.json()
  return mapFood(food)
}

/**
 * Simple similarity score between two strings (0–1).
 * Checks whether every word of `a` appears somewhere in `b`.
 */
export function nameSimilarity(a: string, b: string): number {
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '')
  const wordsA = normalize(a).split(/\s+/).filter(Boolean)
  const nb     = normalize(b)
  if (!wordsA.length) return 0
  const matches = wordsA.filter((w) => nb.includes(w))
  return matches.length / wordsA.length
}

/**
 * Scale per-100g macros to a given gram quantity.
 */
export function scaleMacros(
  base: NutritionPer100g,
  grams: number,
): Pick<NutritionPer100g, 'calories' | 'protein' | 'carbs' | 'fat'> {
  const ratio = grams / 100
  return {
    calories: Math.round(base.calories * ratio),
    protein:  Math.round(base.protein  * ratio),
    carbs:    Math.round(base.carbs    * ratio),
    fat:      Math.round(base.fat      * ratio),
  }
}
