import { readFileSync } from 'node:fs'
﻿import {defineConfig} from 'vitest/config'
import {fileURLToPath} from 'node:url'
export default defineConfig({resolve:{alias:{'utils':fileURLToPath(new URL('./server/utils',import.meta.url)),'domain':fileURLToPath(new URL('./server/domain',import.meta.url)),'repositories':fileURLToPath(new URL('./server/repositories',import.meta.url)),'database':fileURLToPath(new URL('./server/database',import.meta.url))}},plugins:[{name:'raw-sql',enforce:'pre',resolveId(id){return id.endsWith('schema.sql?raw')?'\0raw-sql':undefined},load(id){return id==='\0raw-sql'?'export default '+JSON.stringify(readFileSync('server/database/schema.sql','utf8')):undefined}}],test:{include:['tests/*.test.ts'],environment:'node',testTimeout:30000}})
