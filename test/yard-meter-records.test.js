"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  polygon,
  lineString,
  point,
  featureCollection,
  multiPolygon
} = require("@turf/helpers");
const { area } = require("../index.js");

// 题面约定：“横”是 GeoJSON 坐标第一维，“竖”是第二维。
const EAST_OUTER = [
  [118.35, 24.48],
  [118.42, 24.51],
  [118.39, 24.58],
  [118.33, 24.55],
  [118.35, 24.48]
];

const EAST_INNER = [
  [118.36, 24.51],
  [118.4, 24.52],
  [118.38, 24.55],
  [118.36, 24.51]
];

const WEST_RING = [
  [118.2, 24.4],
  [118.28, 24.4],
  [118.28, 24.46],
  [118.2, 24.46],
  [118.2, 24.4]
];

const CABLE_COORDINATES = [
  [118.35, 24.48],
  [118.42, 24.58]
];
const NAIL_COORDINATES = [118.37, 24.53];

const EAST_AREA = 59616458.44028556;
const DUG_EAST_AREA = 51742720.23041671;
const REMOVED_AREA = 7873738.209868856;
const WEST_AREA = 54035190.14817853;
const COMBINED_AREA = 113651648.5884641;

const EAST_DELTAS = {
  overInteger: 0.4402855634689331,
  over44: 0.0002855658531188965,
  under45: 0.009714439511299133,
  overNear55: 1.4901161193847656e-8
};

const DUG_DELTAS = {
  overInteger: 0.2304167076945305,
  over23: 0.0004167109727859497,
  under24: 0.00958329439163208,
  overNear67: 7.450580596923828e-9
};

const REMOVED_DELTAS = {
  overInteger: 0.20986885577440262,
  over20: 0.009868855588138103,
  under21: 0.0001311441883444786,
  overNear855: 9.313225746154785e-10
};

const WEST_DELTAS = {
  overInteger: 0.14817853271961212,
  over14: 0.008178532123565674,
  under15: 0.001821465790271759,
  overNear52: 1.4901161193847656e-8
};

const COMBINED_DELTAS = {
  overInteger: 0.5884640961885452,
  over58: 0.00846409797668457,
  under59: 0.0015359073877334595,
  overNear64: 8.940696716308594e-8
};

const MAIN_RECORD_KEYS = ["east-whole", "dug-east", "west", "combined"];
const ALL_RECORD_KEYS = [
  "east-whole",
  "dug-east",
  "removed-area",
  "west",
  "combined",
  "cable",
  "nail"
];

function createLedger() {
  const yard = polygon([EAST_OUTER], { name: "yard", brightness: 6 });
  const yardWithoutName = polygon([EAST_OUTER], { brightness: 6 });
  const dugEast = polygon([EAST_OUTER, EAST_INNER]);
  const west = polygon([WEST_RING], { name: "west", brightness: 3 });
  const cable = lineString(CABLE_COORDINATES, { name: "cable", brightness: 4 });
  const nail = point(NAIL_COORDINATES);

  const combinedCollection = featureCollection([yard, west]);
  const combinedRings = multiPolygon([[EAST_OUTER], [WEST_RING]]);
  const twoRingRecord = [EAST_OUTER, WEST_RING].reduce(
    (total, ring) => total + area(polygon([ring])),
    0
  );
  const combinedWithZeroFeatures = featureCollection([yard, west, cable, nail]);

  const eastWhole = area(yard);
  const eastWithoutName = area(yardWithoutName);
  const dugEastArea = area(dugEast);
  const removedArea = eastWhole - dugEastArea;
  const westArea = area(west);
  const combinedArea = area(combinedCollection);
  const combinedRingsArea = area(combinedRings);
  const combinedWithZeroArea = area(combinedWithZeroFeatures);
  const cableArea = area(cable);
  const nailArea = area(nail);
  const separateSum = eastWhole + westArea;

  const entries = [
    { key: "east-whole", value: eastWhole },
    { key: "dug-east", value: dugEastArea },
    { key: "removed-area", value: removedArea },
    { key: "west", value: westArea },
    { key: "combined", value: combinedArea },
    { key: "cable", value: cableArea },
    { key: "nail", value: nailArea }
  ];

  return {
    objects: {
      yard,
      yardWithoutName,
      dugEast,
      west,
      cable,
      nail,
      combinedCollection,
      combinedRings,
      combinedWithZeroFeatures
    },
    values: {
      eastWhole,
      eastWithoutName,
      dugEast: dugEastArea,
      removedArea,
      west: westArea,
      combined: combinedArea,
      combinedRings: combinedRingsArea,
      twoRingRecord,
      combinedWithZero: combinedWithZeroArea,
      cable: cableArea,
      nail: nailArea,
      separateSum
    },
    entries
  };
}

const ledger = createLedger();
const { objects, values, entries } = ledger;

function snapshotObjects() {
  return {
    yard: {
      name: objects.yard.properties.name,
      brightness: objects.yard.properties.brightness,
      coordinates: objects.yard.geometry.coordinates
    },
    dugEast: {
      outer: objects.dugEast.geometry.coordinates[0],
      inner: objects.dugEast.geometry.coordinates[1]
    },
    west: {
      name: objects.west.properties.name,
      brightness: objects.west.properties.brightness,
      coordinates: objects.west.geometry.coordinates
    },
    cable: {
      name: objects.cable.properties.name,
      brightness: objects.cable.properties.brightness,
      coordinates: objects.cable.geometry.coordinates
    },
    nail: { coordinates: objects.nail.geometry.coordinates }
  };
}

const beforeSnapshot = snapshotObjects();

test("记录顺序是东场整块、挖过的东场、挖掉差、西场、合在一起，最后是零面积灯缆和钉子", () => {
  assert.deepStrictEqual(entries.map((entry) => entry.key), ALL_RECORD_KEYS);
  assert.deepStrictEqual(
    entries.slice(0, 2).map((entry) => entry.key).concat(entries[3].key, entries[4].key),
    MAIN_RECORD_KEYS
  );
  assert.equal(entries[0].key, "east-whole");
  assert.equal(entries[1].key, "dug-east");
  assert.equal(entries[2].key, "removed-area");
  assert.equal(entries[3].key, "west");
  assert.equal(entries[4].key, "combined");
  assert.equal(entries[5].key, "cable");
  assert.equal(entries[6].key, "nail");
});

test("东场 yard 的四个角、闭合点、名字和亮度保持题面原值", () => {
  assert.strictEqual(values.eastWhole, EAST_AREA);
  assert.strictEqual(String(values.eastWhole), "59616458.44028556");
  assert.ok(String(values.eastWhole).startsWith("59616458.44028556"));

  assert.deepStrictEqual(objects.yard.geometry.coordinates[0], EAST_OUTER);
  assert.strictEqual(objects.yard.geometry.coordinates[0][0][0], 118.35);
  assert.strictEqual(objects.yard.geometry.coordinates[0][0][1], 24.48);
  assert.strictEqual(objects.yard.properties.name, "yard");
  assert.strictEqual(objects.yard.properties.brightness, 6);

  assert.strictEqual(values.eastWhole - 59616458, EAST_DELTAS.overInteger);
  assert.strictEqual(values.eastWhole - 59616458.44, EAST_DELTAS.over44);
  assert.strictEqual(59616458.45 - values.eastWhole, EAST_DELTAS.under45);
  assert.strictEqual(values.eastWhole - 59616458.44028555, EAST_DELTAS.overNear55);
});

test("挖过的东场保留原外圈和三个角的里圈，并锁定 51742720.23041671 的全部零头", () => {
  assert.strictEqual(values.dugEast, DUG_EAST_AREA);
  assert.strictEqual(String(values.dugEast), "51742720.23041671");
  assert.ok(values.eastWhole > values.dugEast);

  assert.deepStrictEqual(objects.dugEast.geometry.coordinates[0], EAST_OUTER);
  assert.deepStrictEqual(objects.dugEast.geometry.coordinates[1], EAST_INNER);
  assert.deepStrictEqual(
    EAST_INNER.slice(0, 3).map((point) => point[0]),
    [118.36, 118.4, 118.38]
  );
  assert.deepStrictEqual(
    EAST_INNER.slice(0, 3).map((point) => point[1]),
    [24.51, 24.52, 24.55]
  );
  assert.strictEqual(EAST_INNER[0][0], 118.36);
  assert.strictEqual(EAST_INNER[0][1], 24.51);
  assert.deepStrictEqual(EAST_INNER[3], EAST_INNER[0]);

  assert.strictEqual(values.dugEast - 51742720, DUG_DELTAS.overInteger);
  assert.strictEqual(values.dugEast - 51742720.23, DUG_DELTAS.over23);
  assert.strictEqual(51742720.24 - values.dugEast, DUG_DELTAS.under24);
  assert.strictEqual(values.dugEast - 51742720.2304167, DUG_DELTAS.overNear67);
});

test("整块减挖过的里圈得到挖掉面积，并保留指定浮点差值", () => {
  assert.strictEqual(values.removedArea, REMOVED_AREA);
  assert.strictEqual(values.eastWhole - values.dugEast, REMOVED_AREA);
  assert.strictEqual(String(values.removedArea), "7873738.209868856");

  assert.strictEqual(values.removedArea - 7873738, REMOVED_DELTAS.overInteger);
  assert.strictEqual(values.removedArea - 7873738.2, REMOVED_DELTAS.over20);
  assert.strictEqual(7873738.21 - values.removedArea, REMOVED_DELTAS.under21);
  assert.strictEqual(values.removedArea - 7873738.209868855, REMOVED_DELTAS.overNear855);
});

test("西场 west 的矩形四角、名字和亮度保持题面原值", () => {
  assert.strictEqual(values.west, WEST_AREA);
  assert.strictEqual(String(values.west), "54035190.14817853");

  assert.deepStrictEqual(objects.west.geometry.coordinates[0], WEST_RING);
  assert.strictEqual(objects.west.geometry.coordinates[0][0][0], 118.2);
  assert.strictEqual(objects.west.geometry.coordinates[0][0][1], 24.4);
  assert.strictEqual(objects.west.geometry.coordinates[0][2][1], 24.46);
  assert.strictEqual(objects.west.geometry.coordinates[0][3][1], 24.46);
  assert.strictEqual(objects.west.properties.name, "west");
  assert.strictEqual(objects.west.properties.brightness, 3);

  assert.strictEqual(values.west - 54035190, WEST_DELTAS.overInteger);
  assert.strictEqual(values.west - 54035190.14, WEST_DELTAS.over14);
  assert.strictEqual(54035190.15 - values.west, WEST_DELTAS.under15);
  assert.strictEqual(values.west - 54035190.14817852, WEST_DELTAS.overNear52);
});

test("东场和西场合在一起等于分开相加，两种合面表示都锁定同一总数", () => {
  assert.strictEqual(values.separateSum, COMBINED_AREA);
  assert.strictEqual(values.combined, COMBINED_AREA);
  assert.strictEqual(values.combinedRings, COMBINED_AREA);
  assert.strictEqual(values.twoRingRecord, COMBINED_AREA);
  assert.strictEqual(values.combinedWithZero, COMBINED_AREA);

  assert.strictEqual(values.separateSum - values.combined, 0);
  assert.strictEqual(values.combinedRings - values.combined, 0);
  assert.strictEqual(values.twoRingRecord - values.combined, 0);
  assert.strictEqual(values.combinedWithZero - values.combined, 0);

  assert.strictEqual(String(values.combined), "113651648.5884641");
  assert.strictEqual(values.combined - 113651648, COMBINED_DELTAS.overInteger);
  assert.strictEqual(values.combined - 113651648.58, COMBINED_DELTAS.over58);
  assert.strictEqual(113651648.59 - values.combined, COMBINED_DELTAS.under59);
  assert.strictEqual(values.combined - 113651648.588464, COMBINED_DELTAS.overNear64);

  assert.ok(values.eastWhole > values.west);
  assert.ok(values.combined > values.eastWhole);
});

test("不写名字的东场与 yard 东场面积完全相同", () => {
  assert.strictEqual(values.eastWithoutName, EAST_AREA);
  assert.strictEqual(values.eastWithoutName - values.eastWhole, 0);
  assert.equal(objects.yardWithoutName.properties.name, undefined);
  assert.strictEqual(objects.yardWithoutName.properties.brightness, 6);
});

test("灯缆是线、钉子是点，面积都停在 0，并且不加入两块灯场的和", () => {
  assert.strictEqual(values.cable, 0);
  assert.strictEqual(values.nail, 0);
  assert.strictEqual(area(objects.cable), 0);
  assert.strictEqual(area(objects.nail), 0);

  assert.deepStrictEqual(objects.cable.geometry.coordinates, CABLE_COORDINATES);
  assert.strictEqual(objects.cable.properties.name, "cable");
  assert.strictEqual(objects.cable.properties.brightness, 4);
  assert.deepStrictEqual(objects.nail.geometry.coordinates, NAIL_COORDINATES);

  const sumWithoutZeroObjects = values.eastWhole + values.west;
  const sumIncludingZeroObjects = area(
    featureCollection([objects.yard, objects.west, objects.cable, objects.nail])
  );
  assert.strictEqual(sumIncludingZeroObjects, sumWithoutZeroObjects);
  assert.strictEqual(sumIncludingZeroObjects - COMBINED_AREA, 0);
});

test("全部测量后，名字、亮度、起点和坐标顺序仍与题面快照一致", () => {
  const afterSnapshot = snapshotObjects();
  assert.deepStrictEqual(afterSnapshot, beforeSnapshot);

  assert.deepStrictEqual(afterSnapshot.yard.coordinates[0], EAST_OUTER);
  assert.deepStrictEqual(afterSnapshot.dugEast.outer, EAST_OUTER);
  assert.deepStrictEqual(afterSnapshot.dugEast.inner, EAST_INNER);
  assert.deepStrictEqual(afterSnapshot.west.coordinates[0], WEST_RING);
  assert.deepStrictEqual(afterSnapshot.cable.coordinates, CABLE_COORDINATES);
  assert.deepStrictEqual(afterSnapshot.nail.coordinates, NAIL_COORDINATES);

  assert.equal(afterSnapshot.yard.name, "yard");
  assert.equal(afterSnapshot.yard.brightness, 6);
  assert.equal(afterSnapshot.west.name, "west");
  assert.equal(afterSnapshot.west.brightness, 3);
  assert.equal(afterSnapshot.cable.name, "cable");
  assert.equal(afterSnapshot.cable.brightness, 4);

  assert.strictEqual(afterSnapshot.yard.coordinates[0][0][0], 118.35);
  assert.strictEqual(afterSnapshot.yard.coordinates[0][0][1], 24.48);
  assert.strictEqual(afterSnapshot.west.coordinates[0][0][0], 118.2);
  assert.strictEqual(afterSnapshot.west.coordinates[0][0][1], 24.4);
});
