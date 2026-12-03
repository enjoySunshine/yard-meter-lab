#!/usr/bin/env node
"use strict";

// 东、西灯场面积记录的独立复核脚本。
// 运行：node verify/yard-meter-records.cjs
// 严格按题面顺序重放：东场整块、挖过的东场、挖掉面积、西场、两块合在一起，
// 再核对不写名字、灯缆、钉子以及全部坐标/名字/亮度不变量。

const assert = require("node:assert/strict");
const {
  polygon,
  lineString,
  point,
  featureCollection,
  multiPolygon
} = require("@turf/helpers");
const { area } = require("../index.js");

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

const EXPECTED = {
  eastWhole: 59616458.44028556,
  dugEast: 51742720.23041671,
  removed: 7873738.209868856,
  west: 54035190.14817853,
  combined: 113651648.5884641,
  cable: 0,
  nail: 0
};

const DELTAS = {
  eastOverInteger: 0.4402855634689331,
  eastOver44: 0.0002855658531188965,
  eastUnder45: 0.009714439511299133,
  eastOverNear55: 1.4901161193847656e-8,

  dugOverInteger: 0.2304167076945305,
  dugOver23: 0.0004167109727859497,
  dugUnder24: 0.00958329439163208,
  dugOverNear67: 7.450580596923828e-9,

  removedOverInteger: 0.20986885577440262,
  removedOver20: 0.009868855588138103,
  removedUnder21: 0.0001311441883444786,
  removedOverNear855: 9.313225746154785e-10,

  westOverInteger: 0.14817853271961212,
  westOver14: 0.008178532123565674,
  westUnder15: 0.001821465790271759,
  westOverNear52: 1.4901161193847656e-8,

  combinedOverInteger: 0.5884640961885452,
  combinedOver58: 0.00846409797668457,
  combinedUnder59: 0.0015359073877334595,
  combinedOverNear64: 8.940696716308594e-8
};

let checks = 0;
let failures = 0;

function check(name, condition, detail = "") {
  checks += 1;
  if (condition) {
    console.log(`  ✓ ${name}`);
  } else {
    failures += 1;
    console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function strictEqual(name, actual, expected) {
  check(
    name,
    Object.is(actual, expected),
    `actual=${String(actual)} expected=${String(expected)}`
  );
}

function deepEqual(name, actual, expected) {
  let ok = true;
  let detail = "";
  try {
    assert.deepStrictEqual(actual, expected);
  } catch (error) {
    ok = false;
    detail = error.message;
  }
  check(name, ok, detail);
}

function snapshot(objects) {
  return {
    yard: {
      name: objects.yard.properties.name,
      brightness: objects.yard.properties.brightness,
      ring: objects.yard.geometry.coordinates[0]
    },
    dug: {
      outer: objects.dugEast.geometry.coordinates[0],
      inner: objects.dugEast.geometry.coordinates[1]
    },
    west: {
      name: objects.west.properties.name,
      brightness: objects.west.properties.brightness,
      ring: objects.west.geometry.coordinates[0]
    },
    cable: {
      name: objects.cable.properties.name,
      brightness: objects.cable.properties.brightness,
      coordinates: objects.cable.geometry.coordinates
    },
    nail: { coordinates: objects.nail.geometry.coordinates }
  };
}

const yard = polygon([EAST_OUTER], { name: "yard", brightness: 6 });
const yardWithoutName = polygon([EAST_OUTER], { brightness: 6 });
const dugEast = polygon([EAST_OUTER, EAST_INNER]);
const west = polygon([WEST_RING], { name: "west", brightness: 3 });
const cable = lineString(CABLE_COORDINATES, { name: "cable", brightness: 4 });
const nail = point(NAIL_COORDINATES);
const combinedCollection = featureCollection([yard, west]);
const combinedRings = multiPolygon([[EAST_OUTER], [WEST_RING]]);
const combinedWithZeroFeatures = featureCollection([yard, west, cable, nail]);

const objects = {
  yard,
  yardWithoutName,
  dugEast,
  west,
  cable,
  nail,
  combinedCollection,
  combinedRings,
  combinedWithZeroFeatures
};
const beforeSnapshot = snapshot(objects);

console.log("灯场面积记录（横=第一坐标，竖=第二坐标；面积单位为平方米）\n");

console.log("1. 东场整块 yard：四个角按题面顺序闭合，亮度 6");
const eastWhole = area(yard);
strictEqual("东场整块面积", eastWhole, EXPECTED.eastWhole);
strictEqual("东场面积最短十进制字符串", String(eastWhole), "59616458.44028556");
strictEqual("东场比 59616458 多的零头", eastWhole - 59616458, DELTAS.eastOverInteger);
strictEqual("东场比 59616458.44 多的零头", eastWhole - 59616458.44, DELTAS.eastOver44);
strictEqual("东场比 59616458.45 少的零头", 59616458.45 - eastWhole, DELTAS.eastUnder45);
strictEqual(
  "东场比 59616458.44028555 多的尾差",
  eastWhole - 59616458.44028555,
  DELTAS.eastOverNear55
);
deepEqual("东场四个角和闭合点顺序", yard.geometry.coordinates[0], EAST_OUTER);
check("东场第一点仍是 [118.35, 24.48]",
  yard.geometry.coordinates[0][0][0] === 118.35 &&
  yard.geometry.coordinates[0][0][1] === 24.48);
check("东场名字仍是 yard", yard.properties.name === "yard");
check("东场亮度仍是 6", yard.properties.brightness === 6);
console.log(`  → ${eastWhole}\n`);

console.log("2. 挖过的东场：原外圈加三个角的里圈");
const dugEastArea = area(dugEast);
strictEqual("挖过的东场面积", dugEastArea, EXPECTED.dugEast);
strictEqual("挖过面积最短十进制字符串", String(dugEastArea), "51742720.23041671");
strictEqual("挖过面积比 51742720 多的零头", dugEastArea - 51742720, DELTAS.dugOverInteger);
strictEqual("挖过面积比 51742720.23 多的零头", dugEastArea - 51742720.23, DELTAS.dugOver23);
strictEqual("挖过面积比 51742720.24 少的零头", 51742720.24 - dugEastArea, DELTAS.dugUnder24);
strictEqual(
  "挖过面积比 51742720.2304167 多的尾差",
  dugEastArea - 51742720.2304167,
  DELTAS.dugOverNear67
);
deepEqual("挖过东场外圈仍是东场四个角", dugEast.geometry.coordinates[0], EAST_OUTER);
deepEqual("挖过东场里圈三点和闭合点", dugEast.geometry.coordinates[1], EAST_INNER);
deepEqual(
  "里圈三个横依次是 118.36、118.4、118.38",
  EAST_INNER.slice(0, 3).map((coord) => coord[0]),
  [118.36, 118.4, 118.38]
);
deepEqual(
  "里圈三个竖依次是 24.51、24.52、24.55",
  EAST_INNER.slice(0, 3).map((coord) => coord[1]),
  [24.51, 24.52, 24.55]
);
check("挖过的东场小于整块东场", dugEastArea < eastWhole);
console.log(`  → ${dugEastArea}\n`);

console.log("3. 挖掉后少掉的面积：整块减挖过的里圈");
const removedArea = eastWhole - dugEastArea;
strictEqual("挖掉面积", removedArea, EXPECTED.removed);
strictEqual("挖掉面积最短十进制字符串", String(removedArea), "7873738.209868856");
strictEqual("挖掉面积比 7873738 多的零头", removedArea - 7873738, DELTAS.removedOverInteger);
strictEqual("挖掉面积比 7873738.2 多的零头", removedArea - 7873738.2, DELTAS.removedOver20);
strictEqual("挖掉面积比 7873738.21 少的零头", 7873738.21 - removedArea, DELTAS.removedUnder21);
strictEqual(
  "挖掉面积比 7873738.209868855 多的尾差",
  removedArea - 7873738.209868855,
  DELTAS.removedOverNear855
);
console.log(`  → ${removedArea}\n`);

console.log("4. 西场 west：横 118.2–118.28，竖 24.4–24.46，亮度 3");
const westArea = area(west);
strictEqual("西场面积", westArea, EXPECTED.west);
strictEqual("西场面积最短十进制字符串", String(westArea), "54035190.14817853");
strictEqual("西场比 54035190 多的零头", westArea - 54035190, DELTAS.westOverInteger);
strictEqual("西场比 54035190.14 多的零头", westArea - 54035190.14, DELTAS.westOver14);
strictEqual("西场比 54035190.15 少的零头", 54035190.15 - westArea, DELTAS.westUnder15);
strictEqual(
  "西场比 54035190.14817852 多的尾差",
  westArea - 54035190.14817852,
  DELTAS.westOverNear52
);
deepEqual("西场四个角和闭合点顺序", west.geometry.coordinates[0], WEST_RING);
check("西场第一点仍是 [118.2, 24.4]",
  west.geometry.coordinates[0][0][0] === 118.2 &&
  west.geometry.coordinates[0][0][1] === 24.4);
check("西场竖 24.4 仍在原来的两个角上",
  west.geometry.coordinates[0][0][1] === 24.4 &&
  west.geometry.coordinates[0][1][1] === 24.4);
check("西场竖 24.46 仍在原来的两个角上",
  west.geometry.coordinates[0][2][1] === 24.46 &&
  west.geometry.coordinates[0][3][1] === 24.46);
check("西场名字仍是 west", west.properties.name === "west");
check("西场亮度仍是 3", west.properties.brightness === 3);
console.log(`  → ${westArea}\n`);

console.log("5. 东场和西场放在一起量，最后写合在一起的记录");
const combinedArea = area(combinedCollection);
const combinedRingsArea = area(combinedRings);
const twoRingRecordArea = [EAST_OUTER, WEST_RING].reduce(
  (total, ring) => total + area(polygon([ring])),
  0
);
const separateSum = eastWhole + westArea;
const combinedWithZeroArea = area(combinedWithZeroFeatures);
strictEqual("两块合在一起的面积", combinedArea, EXPECTED.combined);
strictEqual("合在一起面积最短十进制字符串", String(combinedArea), "113651648.5884641");
strictEqual("合在一起比 113651648 多的零头", combinedArea - 113651648, DELTAS.combinedOverInteger);
strictEqual("合在一起比 113651648.58 多的零头", combinedArea - 113651648.58, DELTAS.combinedOver58);
strictEqual("合在一起比 113651648.59 少的零头", 113651648.59 - combinedArea, DELTAS.combinedUnder59);
strictEqual(
  "合在一起比 113651648.588464 多的尾差",
  combinedArea - 113651648.588464,
  DELTAS.combinedOverNear64
);
strictEqual("两块分开相加", separateSum, EXPECTED.combined);
strictEqual("分开相加与放在一起相减", separateSum - combinedArea, 0);
strictEqual("两个独立面圈写成 MultiPolygon 合面", combinedRingsArea, EXPECTED.combined);
strictEqual("MultiPolygon 合面与 FeatureCollection 相减", combinedRingsArea - combinedArea, 0);
strictEqual("同一个合量记录的两个独立环分别量后相加", twoRingRecordArea, EXPECTED.combined);
strictEqual("两圈记账和与 FeatureCollection 合量相减", twoRingRecordArea - combinedArea, 0);
strictEqual("加入零面积灯缆和钉子后的合量", combinedWithZeroArea, EXPECTED.combined);
check("东场面积大于西场", eastWhole > westArea);
check("合在一起大于东场", combinedArea > eastWhole);
console.log(`  → FeatureCollection=${combinedArea}`);
console.log(`  → MultiPolygon 两圈=${combinedRingsArea}`);
console.log(`  → 两个独立环记账和=${twoRingRecordArea}`);
console.log(`  → 分开相加=${separateSum}；差=${separateSum - combinedArea}\n`);

console.log("6. 不写名字的东场");
const eastWithoutNameArea = area(yardWithoutName);
strictEqual("不写名字的东场面积", eastWithoutNameArea, EXPECTED.eastWhole);
strictEqual("不写名字与写 yard 的东场相减", eastWithoutNameArea - eastWhole, 0);
check("不写名字的对象仍保留亮度 6", yardWithoutName.properties.brightness === 6);
check("面积数值本身不包含 yard 或 west 名字", typeof eastWhole === "number" && typeof westArea === "number");
console.log(`  → ${eastWithoutNameArea}；与 yard 记录差 0\n`);

console.log("7. 灯缆和钉子：线与点的面积都是 0，不参加相加");
const cableArea = area(cable);
const nailArea = area(nail);
strictEqual("灯缆面积", cableArea, EXPECTED.cable);
strictEqual("钉子面积", nailArea, EXPECTED.nail);
deepEqual("灯缆两个端点", cable.geometry.coordinates, CABLE_COORDINATES);
check("灯缆名字仍是 cable、亮度仍是 4",
  cable.properties.name === "cable" && cable.properties.brightness === 4);
deepEqual("钉子位置", nail.geometry.coordinates, NAIL_COORDINATES);
check("钉子只有横 118.37、竖 24.53 一个位置",
  nail.geometry.coordinates.length === 2 &&
  nail.geometry.coordinates[0] === 118.37 &&
  nail.geometry.coordinates[1] === 24.53);
strictEqual(
  "灯缆和钉子作为零面积对象加入后不改变合量",
  combinedWithZeroArea - combinedArea,
  0
);
console.log(`  → cable=${cableArea}；nail=${nailArea}\n`);

console.log("8. 测量后坐标、名字、亮度和顺序快照");
const afterSnapshot = snapshot(objects);
deepEqual("全部测量前后快照一致", afterSnapshot, beforeSnapshot);
deepEqual("终态东场快照", afterSnapshot.yard, {
  name: "yard",
  brightness: 6,
  ring: EAST_OUTER
});
deepEqual("终态挖过东场快照", afterSnapshot.dug, {
  outer: EAST_OUTER,
  inner: EAST_INNER
});
deepEqual("终态西场快照", afterSnapshot.west, {
  name: "west",
  brightness: 3,
  ring: WEST_RING
});
deepEqual("终态灯缆快照", afterSnapshot.cable, {
  name: "cable",
  brightness: 4,
  coordinates: CABLE_COORDINATES
});
deepEqual("终态钉子快照", afterSnapshot.nail, { coordinates: NAIL_COORDINATES });

if (failures === 0) {
  console.log(`全部 ${checks} 项记录核对通过。`);
} else {
  console.error(`\n${failures} 项核对失败（共 ${checks} 项）。`);
  process.exit(1);
}
