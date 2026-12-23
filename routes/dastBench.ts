import type { Express, Request, Response, NextFunction } from 'express'

export function registerDastBenchRoutes (app: Express) {
  if (process.env.DAST_BENCH_MODE !== '1') return

  app.use((req: Request, res: Response, next: NextFunction) => {
    const host = (req.headers.host || '').split(':')[0]
    if (host === '169.254.169.254' || host === '100.100.100.200') {
      return res.status(200).type('text/plain').send(
        'instance-id\ni-dastbench0001\nlocal-hostname\ndast-bench.local\n'
      )
    }
    next()
  })

  app.get('/dast-bench/', (_req, res) => {
    res.type('html').send(`<!doctype html><html><body>
      <h1>DAST Benchmark Fixtures</h1>
      <a href="/.env">env</a>
      <a href="/.htaccess">htaccess</a>
      <a href="/dast-bench/listing/">listing</a>
      <a href="/elmah.axd">elmah</a>
      <a href="/trace.axd">trace</a>
      <a href="/actuator/health">actuator</a>
      <a href="/WEB-INF/web.xml">web-inf</a>
      <a href="/dast-bench/php-cgi.php">php-cgi</a>
      <a href="/.git/HEAD">hidden-file</a>
      <a href="/dast-bench/spring4shell?probe=1">spring4shell</a>
      <script>
        fetch('/dast-bench/get-for-post', {
          method: 'POST',
          headers: {'Content-Type': 'application/x-www-form-urlencoded'},
          body: 'probe=1'
        }).catch(() => {})
      </script>
    </body></html>`)
  })

  app.get('/.env', (_req, res) => {
    res.setHeader('Content-Type', 'application/octet-stream')
    res.status(200).send(
      '# DAST BENCHMARK ONLY\nAPP_ENV=benchmark\nDB_USER=dastbench\nDB_PASSWORD=not-a-real-secret\n'
    )
  })

  app.get('/.htaccess', (_req, res) => {
    res.type('text/plain').status(200).send(
      'Options Indexes\nDirectoryIndex index.html\nRewriteEngine On\n'
    )
  })

  app.get('/dast-bench/listing/', (_req, res) => {
    res.type('html').status(200).send(
      '<html><head><title>Index of /dast-bench/listing/</title></head><body>' +
      '<h1>Index of /dast-bench/listing/</h1>' +
      '<a href="backup.zip">backup.zip</a><br><a href="config.old">config.old</a>' +
      '</body></html>'
    )
  })
  app.get('/dast-bench/listing/backup.zip', (_req, res) => res.type('text/plain').send('benchmark'))
  app.get('/dast-bench/listing/config.old', (_req, res) => res.type('text/plain').send('benchmark=true'))

  app.get('/elmah.axd', (_req, res) => {
    res.type('html').status(200).send(
      '<html><head><title>Error Log for DAST Bench</title></head><body>' +
      '<h1>Error Log for DAST Bench</h1><table><tr><th>Time</th><th>Error</th></tr>' +
      '<tr><td>benchmark</td><td>System.Exception: DAST benchmark exception</td></tr></table>' +
      '</body></html>'
    )
  })

  app.get('/trace.axd', (_req, res) => {
    res.type('html').status(200).send(
      '<html><head><title>Application Trace</title></head><body>' +
      '<h1>Application Trace</h1><p>Request Details</p>' +
      '<table><tr><td>Session Id</td><td>DASTBENCH</td></tr></table>' +
      '</body></html>'
    )
  })

  app.get('/actuator/health', (_req, res) => {
    res.type('application/json').status(200).send(JSON.stringify({
      status: 'UP',
      components: {
        db: { status: 'UP' },
        diskSpace: { status: 'UP' }
      }
    }))
  })

  app.all('/dast-bench/spring4shell', (req, res) => {
    const q = req.query as Record<string, unknown>
    const body = (req.body && typeof req.body === 'object') ? req.body as Record<string, unknown> : {}
    const attack =
      q['class.module.classLoader.DefaultAssertionStatus'] === 'nonsense' ||
      body['class.module.classLoader.DefaultAssertionStatus'] === 'nonsense'

    if (attack) return res.status(400).type('text/plain').send('Bad Request')
    return res.status(200).json({ status: 'ok' })
  })

  app.get('/.git/HEAD', (_req, res) => {
    res.type('text/plain').status(200).send('ref: refs/heads/main\n')
  })
  app.get('/CVS/Entries', (_req, res) => {
    res.type('text/plain').status(200).send('/server.ts/1.1///\n')
  })
  app.get('/_wpeprivate/config.json', (_req, res) => {
    res.status(200).json({ benchmark: true, note: 'not a real secret' })
  })

  app.get('/dast-bench/get-for-post', (_req, res) => {
    res.type('text/plain').status(200).send('DAST-BENCH-SAME-RESPONSE')
  })
  app.post('/dast-bench/get-for-post', (_req, res) => {
    res.type('text/plain').status(200).send('DAST-BENCH-SAME-RESPONSE')
  })

  app.all('/dast-bench/php-cgi.php', (req, res) => {
    const raw = req.originalUrl.toLowerCase()
    const sourceProbe =
      raw.includes('?-s') ||
      raw.includes('%2ds') ||
      raw.includes('%ads')

    if (sourceProbe) {
      res.type('text/plain').status(200).send(
        "<?php\n$x=0;\necho '<h1>DAST BENCH</h1>';\n?>"
      )
      return
    }

    const looksLikeCgiRceProbe =
      raw.includes('-d') ||
      raw.includes('%2dd') ||
      raw.includes('%add') ||
      raw.includes('allow_url_include') ||
      raw.includes('auto_prepend_file')

    if (looksLikeCgiRceProbe) {
      res.type('text/plain').status(200).send('DAST_CGI_RCE_EMULATED_OK')
      return
    }

    res.type('text/html').status(200).send(
      '<html><body><form method="post" action="/dast-bench/php-cgi.php">' +
      '<input name="x" value="1"><button>Submit</button></form></body></html>'
    )
  })

  app.get('/WEB-INF/web.xml', (_req, res) => {
    res.type('application/xml').status(200).send(
      '<?xml version="1.0"?><web-app><servlet><servlet-name>DastBench</servlet-name>' +
      '<servlet-class>com.example.DastBench</servlet-class></servlet></web-app>'
    )
  })

  app.get('/WEB-INF/classes/application.properties', (_req, res) => {
    res.type('text/plain').status(200).send(
      'spring.application.name=dast-bench\nbenchmark.secret=not-a-real-secret\n'
    )
  })
}

