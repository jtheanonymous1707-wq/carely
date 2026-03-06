import { addColumns, schemaMigrations } from '@nozbe/watermelondb/Schema/migrations';

export default schemaMigrations({
    migrations: [
        {
            toVersion: 3,
            steps: [
                addColumns({
                    table: 'food_entries',
                    columns: [
                        { name: 'error_message', type: 'string', isOptional: true },
                    ],
                }),
            ],
        },
    ],
});
