import assert from "node:assert";
import {it} from "vitest";
import {interpolateObject, interpolateNumberArray, quantize} from "d3-interpolate";

it("interpolateObject(a, b) interpolates defined properties in a and b", () => {
  assert.deepStrictEqual(interpolateObject({a: 2, b: 12}, {a: 4, b: 24})(0.5), {a: 3, b: 18});
});

it("interpolateObject(a, b) interpolates inherited properties in a and b", () => {
  function a(a) { this.a = a; }
  a.prototype.b = 12;
  assert.deepStrictEqual(interpolateObject(new a(2), {a: 4, b: 12})(0.5), {a: 3, b: 12});
  assert.deepStrictEqual(interpolateObject({a: 2, b: 12}, new a(4))(0.5), {a: 3, b: 12});
  assert.deepStrictEqual(interpolateObject(new a(4), new a(2))(0.5), {a: 3, b: 12});
});

it("interpolateObject(a, b) interpolates color properties as rgb", () => {
  assert.deepStrictEqual(interpolateObject({background: "red"}, {background: "green"})(0.5), {background: "rgb(128, 64, 0)"});
  assert.deepStrictEqual(interpolateObject({fill: "red"}, {fill: "green"})(0.5), {fill: "rgb(128, 64, 0)"});
  assert.deepStrictEqual(interpolateObject({stroke: "red"}, {stroke: "green"})(0.5), {stroke: "rgb(128, 64, 0)"});
  assert.deepStrictEqual(interpolateObject({color: "red"}, {color: "green"})(0.5), {color: "rgb(128, 64, 0)"});
});

it("interpolateObject(a, b) interpolates nested objects and arrays", () => {
  assert.deepStrictEqual(interpolateObject({foo: [2, 12]}, {foo: [4, 24]})(0.5), {foo: [3, 18]});
  assert.deepStrictEqual(interpolateObject({foo: {bar: [2, 12]}}, {foo: {bar: [4, 24]}})(0.5), {foo: {bar: [3, 18]}});
});

it("interpolateObject(a, b) ignores properties in a that are not in b", () => {
  assert.deepStrictEqual(interpolateObject({foo: 2, bar: 12}, {foo: 4})(0.5), {foo: 3});
});

it("interpolateObject(a, b) uses constant properties in b that are not in a", () => {
  assert.deepStrictEqual(interpolateObject({foo: 2}, {foo: 4, bar: 12})(0.5), {foo: 3, bar: 12});
});

it("interpolateObject(a, b) treats undefined as an empty object", () => {
  assert.deepStrictEqual(interpolateObject(NaN, {foo: 2})(0.5), {foo: 2});
  assert.deepStrictEqual(interpolateObject({foo: 2}, undefined)(0.5), {});
  assert.deepStrictEqual(interpolateObject(undefined, {foo: 2})(0.5), {foo: 2});
  assert.deepStrictEqual(interpolateObject({foo: 2}, null)(0.5), {});
  assert.deepStrictEqual(interpolateObject(null, {foo: 2})(0.5), {foo: 2});
  assert.deepStrictEqual(interpolateObject(null, NaN)(0.5), {});
});

it("interpolateObject(a, b) interpolates objects without prototype", () => {
  assert.deepStrictEqual(interpolateObject(noproto({foo: 0}), noproto({foo: 2}))(0.5), {foo: 1});
});

it("interpolateObject(a, b) returns a new object on every call", () => {
  const i = interpolateObject({brightness: 18, pan: 4}, {brightness: 86, pan: 40});
  assert.notStrictEqual(i(0), i(0.5));
  assert.notStrictEqual(i(0.5), i(1));
});

it("quantize(interpolateObject(a, b), 5) keeps five independent cues instead of collapsing to the end cue", () => {
  const start = {brightness: 18, pan: 4, gel: "cold", spare: 9};
  const end = {brightness: 86, pan: 40, gel: "warm", film: 3};
  const cues = quantize(interpolateObject(start, end), 5);

  // Every cue is its own object: the first four scenes are not lost.
  assert.strictEqual(new Set(cues).size, 5);

  assert.deepStrictEqual(cues, [
    {gel: "warm", film: 3, brightness: 18, pan: 4},
    {gel: "warm", film: 3, brightness: 35, pan: 13},
    {gel: "warm", film: 3, brightness: 52, pan: 22},
    {gel: "warm", film: 3, brightness: 69, pan: 31},
    {gel: "warm", film: 3, brightness: 86, pan: 40}
  ]);

  // Mutating one cue must not touch the others.
  cues[0].brightness = 999;
  assert.strictEqual(cues[1].brightness, 35);
});

it("interpolateObject(a, b) rewrites string properties to the end value from the first sample and drops start-only properties", () => {
  const i = interpolateObject({gel: "cold", spare: 9}, {gel: "warm", film: 3});
  assert.deepStrictEqual(i(0), {gel: "warm", film: 3});
  assert.deepStrictEqual(i(0.5), {gel: "warm", film: 3});
  assert.deepStrictEqual(i(1), {gel: "warm", film: 3});
  assert.ok(!("spare" in i(0)) && !JSON.stringify(i(0)).includes("cold"));
});

it("interpolateNumberArray(a, b) on the other board fills the film value from 0 to 3 in uniform steps", () => {
  const samples = [0, 0.25, 0.5, 0.75, 1].map((t) => interpolateNumberArray(Float64Array.of(0), Float64Array.of(3))(t)[0]);
  assert.deepStrictEqual(samples, [0, 0.75, 1.5, 2.25, 3]);
});

function noproto(properties) {
  return Object.assign(Object.create(null), properties);
}
