import assert from "node:assert/strict"
import {s_user} from "./dist/lib/json-schemas/user.js"

function accepts(value) {
  return "safeParse" in s_user
    ? s_user.safeParse(value).success
    : !s_user.validate(value).error
}

assert.ok(
  accepts({
    name: "Sam",
    address: {street: "Main", city: "Auckland"},
    self: {name: "Sam"},
  }),
)
assert.ok(!accepts({name: "Sam", address: {city: "Auckland"}}))
assert.ok(!accepts({name: "Sam", self: {}}))
