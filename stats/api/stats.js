import {neon} from '@neondatabase/serverless'
import {store} from '../lib/store.js'
import {handler} from '../lib/handler.js'

const connection=process.env.DATABASE_URL||process.env.POSTGRES_URL
const sql=connection&&neon(connection)
export default handler(sql?store((text,params=[])=>sql.query(text,params),process.env.REPORT_FROM):null,process.env.ADMIN_PASSWORD)
