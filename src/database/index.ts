import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import { schema } from './schema';
import migrations from './migrations';
import { FoodEntry, DailyScore, DietSetting } from './models';

// First, create the adapter to the underlying database:
const adapter = new SQLiteAdapter({
    schema,
    migrations,
    // dbName: 'myapp', // optional, defaults to 'watermelon'
    // jsi: true, // true by default since 0.23, enable if you have issues
    onSetUpError: error => {
        // Database failed to load -- offer the user to reload the app or log out
        console.error('Database setup failed', error);
    },
});

// Then, make a Watermelon database from it!
export const database = new Database({
    adapter,
    modelClasses: [
        FoodEntry,
        DailyScore,
        DietSetting,
    ],
});
