#!/usr/bin/env node

import {exec, execSync} from "node:child_process"
import {existsSync} from "node:fs"
import path from "node:path"
import {Command, Option} from "@commander-js/extra-typings"
import {integrationConcurrency} from "./integration-concurrency.mjs"

const program = new Command()
  .addOption(new Option("-t --template <value>", "filter to a single template"))
  .addOption(new Option("-s --spec <value>", "filter to a single spec"))
  .addOption(
    new Option(
      "--schema-builder <value>",
      "(typescript) runtime schema parsing library to use",
    )
      .env("OPENAPI_SCHEMA_BUILDER")
      .choices(["zod", "zod-v3", "zod-v4", "joi"])
      .default("zod-v4"),
  )
  .showHelpAfterError()

const templates = execSync(
  "find ./integration-tests -mindepth 1 -maxdepth 1 -type d",
)
  .toString("utf-8")
  .split("\n")
  .map((it) => it.trim())
  .filter((it) => it && existsSync(path.join(it, "package.json")))

const definitions = execSync("find ./integration-tests-definitions -type f")
  .toString("utf-8")
  .split("\n")
  .map((it) => it.trim())
  .filter(Boolean)

const config = program.parse().opts()

const schemaBuilder = config.schemaBuilder

const filteredTemplate = config.template
const filteredSpec = config.spec ? path.normalize(config.spec) : undefined

console.info("filters", {filteredTemplate, filteredSpec})
const jobsIterator = templates
  .filter((it) => !filteredTemplate || it.includes(filteredTemplate))
  .flatMap((templatePath) =>
    definitions
      .filter(
        (it) => !filteredSpec || path.normalize(it).includes(filteredSpec),
      )
      .map((input) => ({templatePath, input})),
  )
  .values()

async function worker() {
  for (const {templatePath, input} of jobsIterator) {
    await runSingle(templatePath, input)
  }
}

Promise.all(Array.from({length: integrationConcurrency}, worker))
  .then(() => {
    console.log("success!")
    process.exit(0)
  })
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })

async function runSingle(templatePath, input) {
  const inputType = input.endsWith(".tsp") ? "typespec" : "openapi3"
  const filename = path.basename(input)
  const template = path.basename(templatePath)

  const args = [
    `--input="${input}"`,
    `--input-type=${inputType}`,
    `--output="integration-tests/${template}/src/generated/${filename}"`,
    `--template="${template}"`,
    `--schema-builder=${schemaBuilder}`,
  ]

  try {
    const result = await runCmd(
      `node ./packages/openapi-code-generator/dist/esm/cli.mjs ${args.join(" ")}`,
    )
    for (const it of result) {
      console.info(`[${template} - ${filename}] ${it}`)
    }
  } catch (err) {
    console.error(err)
    for (const it of err.output) {
      console.error(`[${template} - ${filename}] ${it}`)
    }
    throw err
  }
}

function runCmd(cmd) {
  return new Promise((resolve, reject) => {
    const output = []

    console.info(cmd)

    const child = exec(cmd, (err) => {
      if (err) {
        err.output = output
        reject(err)
        return
      }

      resolve(output)
    })

    child.stdout.on("data", (it) => {
      output.push(it.trim())
    })
    child.stderr.on("data", (it) => {
      output.push(it.trim())
    })
  })
}
