#!/usr/bin/env node
/**
 * `fleet-notes`: serve the notes service (./service.ts) to fleet's gateway
 * for as long as it runs, its notebooks in memory.
 * @module @sleepymug/fleet-notes/main
 */

import {parseArgs} from 'node:util';
import {Fleet} from '@sleepymug/fleet';
import {Notebooks} from './notebooks.ts';
import {notesService} from './service.ts';

const USAGE = `Usage: fleet-notes

Serve the notes service to fleet's gateway, as a user, at $FLEET_ADDRESS with
$FLEET_TOKEN, else as fleet's client config says, which \`fleet-gateway init\`
writes, until interrupted: each box that calls it has a notebook of its own,
kept in memory while fleet-notes runs.
`;

/**
 * What the command does once the reader of its output is gone, as
 * `fleet-notes … | head` leaves it once it read its lines, which SIGPIPE ends a
 * program for, Node ignoring it and failing the write, EPIPE, in its place: it
 * ends at once, saying nothing, 141, as a program SIGPIPE ends; serving, it
 * stops as an interrupt stops it first.
 */
function readerGone(): void {
  if (stopServing === undefined) process.exit(141);
  process.exitCode = 141;
  stopServing();
}

/** What stops the serving, as an interrupt does, while it serves. */
let stopServing: (() => void) | undefined;
for (const stream of [process.stdout, process.stderr]) {
  stream.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code !== 'EPIPE' && error.code !== 'ERR_STREAM_DESTROYED') {
      throw error;
    }
    readerGone();
  });
}

try {
  const {values, positionals} = parseArgs({
    allowPositionals: true,
    options: {help: {type: 'boolean', short: 'h'}},
  });
  if (values.help === true) {
    process.stdout.write(USAGE);
  } else if (positionals.length > 0) {
    process.stderr.write(`fleet-notes: takes no arguments\n${USAGE}`);
    process.exitCode = 2;
  } else {
    const log = (message: string): void => {
      process.stderr.write(`fleet-notes: ${message}\n`);
    };
    const client = await Fleet.connect({log});
    await client.serve(notesService(new Notebooks()));
    log('serving the notes service');
    await new Promise<void>(resolve => {
      for (const signal of ['SIGINT', 'SIGTERM'] as const) {
        process.once(signal, () => {
          resolve();
        });
      }
      stopServing = resolve;
    });
    await client.close();
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`fleet-notes: ${message}\n`);
  process.exitCode = 1;
}
