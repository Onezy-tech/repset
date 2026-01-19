import 'dotenv/config'
import { defineConfig } from 'prisma/config'

export default defineConfig({
    datasource: {
        url: process.env.DATABASE_URL || '',
        // Don't use shadow database for cloud providers like Neon
        // shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL || process.env.DATABASE_URL || '',
    },
})