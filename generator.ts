import { writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { format, addDays, getDay } from 'date-fns';

type Cuisine = 'Mexican' | 'Italian' | 'Thai' | 'Indian' | 'Greek' | 'American' | 'Japanese';

interface Meal {
  date: string;
  dayOfWeek: string;
  hourCooked: number;
  mealName: string;
  cuisine: Cuisine;
  isVegetarian: boolean;
  cookTimeMinutes: number;
  isIndulgent: boolean;
}

class MealEngine {
  private cuisines: Cuisine[] = ['Mexican', 'Italian', 'Thai', 'Indian', 'Greek', 'American', 'Japanese'];

  generateHistory(days: number): Meal[] {
    const history: Meal[] = [];
    const startDate = new Date(2023, 0, 1);

    for (let i = 0; i < days; i++) {
      const currentDate = addDays(startDate, i);
      history.push(this.applyRules(currentDate, i));
    }
    return history;
  }

  private applyRules(date: Date, index: number): Meal {
    const dayIdx = getDay(date); // 0 (Sun) to 6 (Sat)
    const isWeekend = dayIdx === 0 || dayIdx === 6;

    // --- DETERMINISTIC HOUR LOGIC ---
    // Weekdays: We cook late (18:00 - 21:00)
    // Weekends: We cook earlier (13:00 - 17:00)
    // We'll use a simple rotation so the "pattern" is findable but not identical every day.
    const hourCooked = isWeekend 
        ? 13 + (index % 5)  // Cycles 13:00 to 17:00
        : 18 + (index % 4); // Cycles 18:00 to 21:00

    // --- HARD TEST: SIMPLICITY VS LATENESS ---
    // If we cook after 8 PM (20:00), it's ALWAYS a "Quick" meal (< 20 mins)
    let cookTime = isWeekend ? 60 : 30;
    if (hourCooked >= 20) {
      cookTime = 15; 
    }

    // --- OTHER PATTERN LAYERS ---
    const isVeggieDay = index % 2 === 0;
    const cuisine = this.cuisines[index % this.cuisines.length];
    const isInterrupted = index % 45 === 0;

    // Special Case: Taco Tuesday
    let mealName = isInterrupted ? "Leftovers" : `${cuisine} Delight`;
    let currentCuisine = cuisine;
    if (dayIdx === 2) {
        mealName = "Tacos";
        currentCuisine = "Mexican";
    }

    return {
      date: format(date, 'yyyy-MM-dd'),
      dayOfWeek: format(date, 'EEEE'),
      hourCooked: hourCooked,
      mealName: mealName,
      cuisine: currentCuisine,
      isVegetarian: isVeggieDay,
      cookTimeMinutes: cookTime,
      // Friday
      isIndulgent: dayIdx === 5
    };
  }
}

async function run() {
  // 1. Parse arguments
  const { values } = parseArgs({
    options: {
      level: { type: 'string', short: 'l', default: 'medium' },
      days: { type: 'string', short: 'd', default: '90' }
    }
  });

  const level = values.level || 'medium';
  const dayCount = parseInt(values.days || '90');

  console.log(`\n\nGenerating ${dayCount} days of data for level: ${level.toUpperCase()}`);

  // 2. Generate
  const engine = new MealEngine();
  const history = engine.generateHistory(dayCount);

  // 3. Export
  const filename = `${level}_history.json`;
  try {
    await writeFile(filename, JSON.stringify(history, null, 2), 'utf8');
    console.log(`saved to: ${filename}\n`);
  } catch (err) {
    console.error('Bugger:', err);
  }
}

run();