# yard-meter-lab

Measure the area of the East and West lamp yards with the repository's
Turf-based `area` implementation, and lock the complete ordered Chinese
measurement record.

## Run tests

```sh
npm install
npm test
```

The record tests in `test/yard-meter-records.test.js` lock the East `yard`
polygon, the dug East polygon with its triangular inner ring, the removed area,
the West `west` rectangle, the combined total, the zero-area cable and nail,
every full-precision remainder, and all coordinate/name/brightness invariants.

## Replay the ordered record

```sh
npm run verify:records
```

The human-readable record is [`YARD-METER-RECORD.md`](./YARD-METER-RECORD.md).

The key results are:

- East yard `yard` (brightness `6`): `59616458.44028556`
- Dug East yard: `51742720.23041671`
- Removed area: `7873738.209868856`
- West yard `west` (brightness `3`): `54035190.14817853`
- East + West together: `113651648.5884641`
- Cable line and nail point: `0`
