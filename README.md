# fleet-notes

A service of fleet's gateway
(https://github.com/TauFleet/fleet/blob/main/docs/fleet-gateway/services/index.md), and the
example of one: a notebook of short notes, each with tags to find it by
later. Each box that holds its `notes:call`, as every box does unless
revoked, has its client and a notebook of its own, which fleet-notes
keeps in memory while it runs, so the notes outlast the box's processes,
not the server's: a demo keeps nothing anywhere; a box made later has a
notebook of its own.
It is a schema and a server alone: a box's programs use its client. It is
the project fleet's guide to writing a service walks through
(https://github.com/TauFleet/fleet/blob/main/docs/fleet-gateway/services/writing.md),
in a repository of its own, as a service's is.

## Provides

`@sleepymug/fleet-notes`:

- `proto/notes/v1/notes.proto`, `notes.v1.Notes`: `Add { text, tags }`,
  which keeps a note and answers it, `{ id, text, tags, written }`, its
  number, which no other note of its notebook has, what it says, its tags,
  and when it was kept; and `Tagged { tag }`, the notes with the tag, oldest
  first.
- The command `fleet-notes`, which serves the service to the gateway, at
  its address and as the user of the token the fleet SDK finds,
  `$FLEET_ADDRESS` and `$FLEET_TOKEN`, or the client config's, which
  `fleet-gateway init` writes
  (https://github.com/TauFleet/fleet/blob/main/docs/fleet/index.md), until
  interrupted, or until the reader of its output is gone, as `fleet-notes |
  head` leaves it, when it stops as an interrupt stops it and exits 141, as a
  program that SIGPIPE ends, which Node ignores.
- `@sleepymug/fleet-notes/service`: `notesService(notebooks)`, the service as
  the fleet SDK's `serve` takes it.

## Design

- **A box's notebook** is named by the box's id, as the gateway says it
  (the fleet SDK's `boxOf`), never as the box does, so a box reaches only its
  own; a call from a client, not a box, is refused.
- **Its schema** is generated with `pnpm gen`, `buf generate`: its code in
  `src/gen`, protoc-gen-es's, and the schema itself, with its comments, as
  `src/gen/descriptors.ts`, the fleet SDK's `protoc-gen-fleet`'s, which it
  stages.

## Built on

- `@sleepymug/fleet`'s `serve` and `boxOf`.
- `@sleepymug/fleet-gateway/testing`'s `TestGateway`, for its test.

## The project

What a service's repository holds, and whose each part is:

| File | What it is |
|---|---|
| `package.json` | The package, its command, `fleet-notes`, its export, `./service`; Connect and protobuf its own, which the fleet SDK takes as peers |
| `buf.yaml`, `proto/` | The schema, and its lint |
| `buf.gen.yaml` | `pnpm gen`: protoc-gen-es's code, and the fleet SDK's `protoc-gen-fleet`'s `descriptors.ts`, into `src/gen`, emptied first |
| `src/service.ts` | The service's definition and its routes |
| `src/notebooks.ts` | What it keeps, in memory |
| `src/main.ts` | The server |
| `src/notes.test.ts` | Its test, on a gateway of its own, `TestGateway` |
| `tsconfig.json`, `eslint.config.js` | Its build, and its lint, Google's TypeScript style |

```
pnpm install
pnpm gen
pnpm build
pnpm test
pnpm lint
```

## How it runs

With `fleet-gateway` running, and the client config
`fleet-gateway init` writes, `fleet-notes` registers the service, private,
its user's, and a box that user makes after, `fleet box create`, has its
client, holding its `notes:call`
(https://github.com/TauFleet/fleet/blob/dev/docs/fleet-gateway/caps.md). In
the box, `fleet box sh <box>`:

```
# mkdir -p /fleet/programs && cat > /fleet/programs/shop.mts
import { notes } from '@fleet/notes'
await notes.add({ text: 'buy milk', tags: ['shop'] })
console.log((await notes.tagged({ tag: 'shop' })).notes.map(note => note.text))
^D
# node /fleet/programs/shop.mts
[ 'buy milk' ]
# curl -s --unix-socket /run/fleet/box/fleet.sock -H 'content-type: application/json' -d '{"tag":"shop"}' http://fleet/services/notes/notes.v1.Notes/Tagged
{"notes":[{"id":1,"text":"buy milk","tags":["shop"],"written":"2026-11-13T06:12:53.918Z"}]}
```
