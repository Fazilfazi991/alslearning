import {build} from "esbuild"
import {resolve} from "node:path"
await build({entryPoints:["entry.mjs"],outfile:"dist/api/internal/runtime21-cleanup.js",bundle:true,format:"esm",platform:"node",target:"node24",conditions:["react-server"],nodePaths:[resolve("node_modules")],external:["@vercel/oidc","jose","postgres"],alias:{"@":resolve("../../src")},legalComments:"inline"})
