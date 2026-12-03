const test = require("node:test");
const assert = require("node:assert/strict");
const { area } = require("../index.js");
const { polygon, lineString, featureCollection } = require("@turf/helpers");

test("a lot keeps its corners and a line measures as zero", () => {
  const lot = polygon([[[10, 10], [11, 10], [11, 11], [10, 11], [10, 10]]], { name: "lot" });
  const dug = polygon([
    [[10, 10], [11, 10], [11, 11], [10, 11], [10, 10]],
    [[10.2, 10.2], [10.4, 10.2], [10.4, 10.4], [10.2, 10.2]]
  ]);
  const cable = lineString([[10, 10], [11, 11]], { name: "cable" });
  assert.ok(area(lot) > area(dug));
  assert.equal(area(cable), 0);
  assert.equal(lot.geometry.coordinates[0][0][0], 10);
  assert.equal(lot.properties.name, "lot");
});

test("two lots together equal the two areas added", () => {
  const east = polygon([[[20, 20], [21, 20], [21, 21], [20, 21], [20, 20]]]);
  const west = polygon([[[22, 20], [23, 20], [23, 21], [22, 21], [22, 20]]]);
  const both = featureCollection([east, west]);
  assert.equal(area(both), area(east) + area(west));
});
