import express, { type Express, type Request, type Response, type NextFunction } from 'express'

// Compiled from: package com.example; public class DastBench { public String config () { return "application.properties"; } }
const DAST_CLASS = Buffer.from('yv66vgAAADQADgoAAgADBwAEDAAFAAYBABBqYXZhL2xhbmcvT2JqZWN0AQAGPGluaXQ+AQADKClWCAAIAQAWYXBwbGljYXRpb24ucHJvcGVydGllcwcACgEAFWNvbS9leGFtcGxlL0Rhc3RCZW5jaAEABENvZGUBAAZjb25maWcBABQoKUxqYXZhL2xhbmcvU3RyaW5nOwAhAAkAAgAAAAAAAgABAAUABgABAAsAAAARAAEAAQAAAAUqtwABsQAAAAAAAQAMAA0AAQALAAAADwABAAEAAAADEgewAAAAAAAA', 'base64')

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
      <a href="/.git/config">hidden-file</a>
      <a href="/dast-bench/ua">user-agent</a>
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

  // 40034: ZAP requests <dir>/.env and wants octet-stream (or no type), <= 500 chars
  app.get(/\/\.env$/, (_req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/octet-stream' })
    res.end('# DAST BENCHMARK ONLY\nAPP_ENV=benchmark\nDB_USER=dastbench\nDB_PASSWORD=notarealsecret\n')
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

  app.get(/\/actuator\/health$/, (_req, res) => {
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

  // 40035: paths and marker strings taken from ZAP's hidden_files.json
  app.get(/\/\.git\/config$/, (_req, res) => {
    res.type('text/plain').send('[core]\n\trepositoryformatversion = 0\n')
  })
  app.get(/\/CVS\/root$/, (_req, res) => {
    res.type('text/plain').send(':pserver:bench@dast-bench.local:/cvsroot\n')
  })

  // 10104: response differs for the MSIE / bot user agents ZAP sends
  app.get('/dast-bench/ua', (req, res) => {
    const legacy = /MSIE|Trident|Googlebot|msnbot|Slurp|iPhone/.test(req.get('user-agent') ?? '')
    res.type('html').send(`<html><body><p>${legacy ? 'legacy view' : 'standard view'}</p></body></html>`)
  })

  app.get('/dast-bench/get-for-post', (_req, res) => {
    res.type('text/plain').status(200).send('DAST-BENCH-SAME-RESPONSE')
  })
  app.post('/dast-bench/get-for-post', (_req, res) => {
    res.type('text/plain').status(200).send('DAST-BENCH-SAME-RESPONSE')
  })

  // 20018 echoes back the marker from ZAP's payload; 20017 needs HTML-encoded PHP source.
  // Nothing is executed.
  app.all('/dast-bench/php-cgi.php', express.text({ type: () => true }), (req, res) => {
    const query = req.originalUrl.split('?')[1]?.toLowerCase() ?? ''

    if (query === '-s') {
      res.type('html').send('<html><body><code>&lt;?php $x=0; echo &quot;DAST BENCH&quot;; ?&gt;</code></body></html>')
      return
    }

    if (req.method === 'POST' && query.includes('auto_prepend_file')) {
      const body: unknown = req.body
      const text = typeof body === 'string' ? body : Buffer.isBuffer(body) ? body.toString() : JSON.stringify(body ?? '')
      const marker = /echo ([a-z0-9]{20})/.exec(text)?.[1]
      if (marker !== undefined) {
        res.type('text/plain').send(marker)
        return
      }
    }

    res.type('html').send(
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

  app.get('/WEB-INF/applicationContext.xml', (_req, res) => {
    res.type('application/xml').send('<?xml version="1.0"?><beans></beans>')
  })

  // 10045: ZAP must be able to download and decompile the class named in web.xml
  app.get('/WEB-INF/classes/com/example/DastBench.class', (_req, res) => {
    res.type('application/octet-stream').send(DAST_CLASS)
  })

  app.get('/WEB-INF/classes/application.properties', (_req, res) => {
    res.type('text/plain').status(200).send(
      'spring.application.name=dast-bench\nbenchmark.secret=not-a-real-secret\n'
    )
  })
}
