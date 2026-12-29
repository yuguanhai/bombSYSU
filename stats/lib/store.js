// PostgreSQL on Neon. Tests and local use run these same queries in PGlite.
export function store(query,reportFrom='1970-01-01T00:00:00Z'){
  let boot,lastCleanup=0
  async function setup(){
    await query(`CREATE TABLE IF NOT EXISTS game_visits(
      page uuid PRIMARY KEY, visitor text NOT NULL, arrived timestamptz NOT NULL DEFAULT now(),
      updated timestamptz NOT NULL DEFAULT now(), seq integer NOT NULL, seconds integer NOT NULL,
      state text NOT NULL, device text NOT NULL, browser text NOT NULL, os text NOT NULL,
      country text NOT NULL, source text NOT NULL, starts int[] NOT NULL, wins int[] NOT NULL, losses int[] NOT NULL)`)
    await query('CREATE INDEX IF NOT EXISTS game_visits_arrived ON game_visits(arrived)')
    await query(`CREATE TABLE IF NOT EXISTS game_limits(
      bucket text PRIMARY KEY, until_at timestamptz NOT NULL, hits integer NOT NULL)`)
  }
  async function ready(){
    if(!boot)boot=setup().catch(e=>{boot=null;throw e})
    await boot
    if(Date.now()-lastCleanup>3600000){
      lastCleanup=Date.now()
      await query("DELETE FROM game_limits WHERE until_at<now()")
      await query("DELETE FROM game_visits WHERE arrived < now()-interval '90 days'")
    }
  }
  async function allowed(bucket,max){
    await ready()
    const [r]=await query(`INSERT INTO game_limits AS g VALUES($1,now()+interval '10 minutes',1)
      ON CONFLICT(bucket) DO UPDATE SET
      hits=CASE WHEN g.until_at<=now() THEN 1 ELSE g.hits+1 END,
      until_at=CASE WHEN g.until_at<=now() THEN EXCLUDED.until_at ELSE g.until_at END RETURNING hits`,[bucket])
    return r.hits<=max
  }
  async function visit(v,visitor,browser,os,country){
    await ready()
    await query(`INSERT INTO game_visits AS g
      (page,visitor,seq,seconds,state,device,browser,os,country,source,starts,wins,losses)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::int[],$12::int[],$13::int[])
      ON CONFLICT (page) DO UPDATE SET updated=now(),seq=EXCLUDED.seq,seconds=EXCLUDED.seconds,
        state=EXCLUDED.state,starts=EXCLUDED.starts,wins=EXCLUDED.wins,losses=EXCLUDED.losses
      WHERE EXCLUDED.visitor=g.visitor AND EXCLUDED.seq>g.seq AND EXCLUDED.seconds>=g.seconds`,
      [v.page,visitor,v.n,v.seconds,v.state,v.screen,browser,os,country,v.source,v.starts,v.wins,v.losses])
  }
  async function report(days){
    await ready()
    const [row]=await query(`WITH days AS (
      SELECT (now() AT TIME ZONE 'Asia/Shanghai')::date - i AS dt FROM generate_series(0,$1::int-1) i
    ), v AS (
      SELECT *, (arrived AT TIME ZONE 'Asia/Shanghai')::date AS dt,
        starts<>array[0,0,0,0,0,0,0] AS played FROM game_visits
      WHERE arrived >= ((SELECT min(dt) FROM days)::timestamp AT TIME ZONE 'Asia/Shanghai')
        AND arrived >= $2::timestamptz
    ), daily AS (
      SELECT to_char(days.dt,'YYYY-MM-DD') AS day,count(v.page) pv,count(DISTINCT visitor) uv,
        count(v.page) FILTER (WHERE played) plays,COALESCE(sum(seconds),0) AS seconds
      FROM days LEFT JOIN v ON v.dt=days.dt GROUP BY days.dt
    ), modes AS (
      SELECT i-1 AS id,coalesce(sum(starts[i]),0) starts,coalesce(sum(wins[i]),0) wins,coalesce(sum(losses[i]),0) losses
      FROM generate_series(1,7) i LEFT JOIN v ON true GROUP BY i
    ), groups AS (
      SELECT kind,label,count(*) AS total FROM v CROSS JOIN LATERAL (VALUES
       ('device',v.device),('source',v.source),('browser',v.browser),('os',v.os),('country',v.country)) g(kind,label)
      GROUP BY kind,label
    ) SELECT json_build_object(
      'pv',count(*),'uv',count(DISTINCT visitor),'plays',count(*) FILTER (WHERE played),
      'players',count(DISTINCT visitor) FILTER (WHERE played),'seconds',coalesce(sum(seconds),0),
      'active',(SELECT count(DISTINCT visitor) FROM game_visits WHERE updated>now()-interval '2 minutes' AND arrived >= $2::timestamptz),
      'failed',count(*) FILTER (WHERE state='error'),'ready',count(*) FILTER (WHERE state='ready'),
      'daily',(SELECT json_agg(daily ORDER BY day) FROM daily),
      'modes',(SELECT json_agg(modes ORDER BY id) FROM modes),
      'groups',coalesce((SELECT json_agg(groups ORDER BY total DESC,label) FROM groups),'[]'::json),
      'time',now()
    ) AS report FROM v`,[days,reportFrom])
    return row.report
  }
  return {allowed,visit,report}
}
