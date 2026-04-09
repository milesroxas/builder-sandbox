#!/usr/bin/env node
import { Command } from 'commander'
import { runSync } from './sync'

const program = new Command()

program.name('builder').description('Sync builder assets from Payload').version('0.0.0')

program
  .command('sync')
  .description('Pull builder assets and templates')
  .option('--url <url>', 'Payload site URL', process.env.PAYLOAD_URL)
  .option('--token <token>', 'API token', process.env.BUILDER_SYNC_TOKEN)
  .option('--out <path>', 'Output directory', './generated/builder')
  .option('--slugs <slugs>', 'Comma-separated asset slugs')
  .action(async (opts: { url?: string; token?: string; out?: string; slugs?: string }) => {
    if (!opts.url || !opts.token) {
      console.error(
        '[sync] --url and --token (or env PAYLOAD_URL / BUILDER_SYNC_TOKEN) are required',
      )
      process.exit(1)
    }

    const result = await runSync({
      apiUrl: opts.url,
      apiToken: opts.token,
      outputDir: opts.out ?? './generated/builder',
      slugFilter: opts.slugs
        ?.split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    })

    if (!result.ok) {
      const e = result.error
      if (e.kind === 'SchemaVersionMismatch') {
        console.error(
          `[sync] SchemaVersionMismatch — expected ${e.expected}, received ${e.received}` +
            (e.slug ? ` (slug: ${e.slug})` : ''),
        )
      } else {
        console.error(
          `[sync] Failed — ${e.kind}: ${'message' in e ? e.message : JSON.stringify(e)}`,
        )
      }
      process.exit(1)
    }

    console.log(
      `[sync] Complete — ${result.value.assetCount} assets, ${result.value.templateCount} templates → ${result.value.outputDir}`,
    )
  })

program.parse()
