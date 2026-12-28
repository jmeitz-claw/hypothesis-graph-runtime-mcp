# Hypothesis Graph Runtime

Hypothesis Graph Runtime is a deterministic, shared memory and coordination engine for multi-agent exploration. Agents propose hypotheses and assumptions, attach evidence with provenance, and read back updated confidence scores, statuses, contradictions, a ranked exploration queue, and a frontier summary.

It is not a language model. It does not generate hypotheses or decide whether evidence is true. It applies fixed rules to the hypotheses and evidence that your agents submit. It is not a hosted graph database or a Neo4j cluster.

Two ways to run it:

1. **Free local/edge stdio MCP server.** Run `node hgr_mcp_stdio.cjs` on your own machine. No account is needed. The graph lives in the server process memory for the life of that process.
2. **Hosted pay-per-call endpoint.** Call `hypothesis-graph-step` mode of the Apify Actor [HTML Email & Newsletter Rendering QA Checker](https://apify.com/balmy_carving/html-email-visual-layout-qa-verifier) through the Apify MCP server or the Apify REST API. Each call costs $0.10 (`hypothesis-graph-step`) plus the Actor start event. Each call is stateless: send the previous `state` back to continue a graph.

Requires Node.js 24 or newer for the local files. They have no runtime dependencies.

## What it does

- **Hypothesis-native nodes.** Hypotheses and assumptions carry a statement, region, prior, parents, assumptions, predictions, feasibility, relevance, confidence, status (`open`, `supported`, `weakened`, `blocked`), and evidence with `source_id`, `content_hash`, and `provenance`.
- **Confidence and contradiction handling.** `attach_evidence` updates confidence with fixed-point math and propagates changes to dependent hypotheses and children. Contradictions are recorded for opposing evidence on one target, conflicting predictions, an invalidated assumption that blocks its dependents, and explicit critic flags.
- **Prioritization and anti-thrash controls.** `get_exploration_queue` ranks hypotheses by novelty, expected information gain, feasibility, and relevance, with MMR diversity, a cooldown after selection, and region saturation warnings.
- **Versioning and branching.** Mutations are recorded in an append-only commit log. `branch_or_merge` can branch, merge, discard, or diff branches. A merge with conflicting evidence on the same target is reported as a conflict and not applied.
- **Concurrency and DAG safety.** A write with a stale `expected_etag` is rejected with `ETAG_CONFLICT`. An edge that would create a cycle is rejected with `CYCLE`.

## Local stdio MCP server

```bash
node hgr_mcp_stdio.cjs
```

The server speaks MCP over standard input and output, one JSON-RPC message per line. MCP client configuration:

```json
{
  "mcpServers": {
    "hypothesis-graph-runtime": {
      "command": "node",
      "args": ["/absolute/path/to/hgr_mcp_stdio.cjs"]
    }
  }
}
```

Tools:

| Tool | Role | Purpose |
| --- | --- | --- |
| `propose_hypothesis` | Proposer | Create a hypothesis or assumption node and return the nearest existing hypotheses. |
| `attach_evidence` | Scout | Attach provenance-bearing evidence and return confidence and status changes. |
| `flag_contradiction` | Critic | Record an explicit contradiction with provenance. |
| `get_exploration_queue` | Coordinator | Return an MMR-diversified ranked queue, score breakdowns, and saturation warnings. |
| `branch_or_merge` | Branch manager | Branch, merge, discard, or diff graph histories. |
| `synthesize_frontier` | Synthesizer | Summarize supported, open, weakened, and blocked hypotheses, contradictions, and provenance. |
| `step_hypothesis_graph` | Batch | Apply a list of operations to an optional `state` snapshot and return the canonical state. |

### Persistence

The stdio server keeps its graph in memory. The graph survives across role-tool calls within one server process (calling `step_hypothesis_graph` without `state` resets the in-memory graph), and it is lost when the process exits. A new process starts with an empty graph.

To keep a graph across restarts, save the `state` snapshot returned by `step_hypothesis_graph` to a file of your choice (for example a JSON or JSONL file, or a SQLite database created with the `node:sqlite` module built into Node.js 24), and pass that snapshot back as `state` on the next `step_hypothesis_graph` call. The bundled server and CLI do not open JSONL or SQLite files themselves.

The six role tools act on the in-memory graph of the current process. They do not load a `state` argument.

## Local batch CLI

```bash
node hypothesis_graph_cli.cjs quick-hypothesis-graph-demo-input.json
```

The CLI reads one JSON payload from a file, or from standard input when the file is omitted or is `-`. On success it prints canonical JSON (sorted keys, compact separators) and exits 0. Invalid input exits 2 and prints `{"errorType":"InputValidationError",...}` on standard error. The demo input is the same payload as the hosted example below, and its canonical output SHA-256 is `e70ddb6e71d9040d5767e4f5a8f03de5ebf545c0d60192eada00a40d464095e6`.

## Hosted pay-per-call endpoint

MCP (Streamable HTTP):

```text
https://mcp.apify.com?tools=balmy_carving/html-email-visual-layout-qa-verifier
```

- MCP tool name: `balmy_carving--html-email-visual-layout-qa-verifier`
- MCP auth: Apify OAuth, or the header `Authorization: Bearer <your Apify API token>`. Runs are billed to your Apify account. Do not commit a real token.

REST, returning the dataset items:

```bash
curl -X POST \
  "https://api.apify.com/v2/actors/balmy_carving~html-email-visual-layout-qa-verifier/run-sync-get-dataset-items" \
  -H "Authorization: Bearer <APIFY_TOKEN>" \
  -H "Content-Type: application/json" \
  -d @quick-hypothesis-graph-demo-input.json
```

The same Actor checks HTML emails in its default `email-visual-qa` mode ($0.04 per checked email). Send `"mode": "hypothesis-graph-step"` to use Hypothesis Graph Runtime.

### Input

| Field | Type | Description |
| --- | --- | --- |
| `mode` | string | `"hypothesis-graph-step"`. |
| `state` | object | Optional snapshot returned by a previous call. |
| `operations` | array | Operations applied in order. |
| `returnQueue` | object | Optional `{ "topK": n, "markSelected": bool }`. Adds a ranked `queue`. |
| `returnFrontier` | boolean | Optional. Adds a `frontier` summary. |

Operations: `propose_hypothesis`, `attach_evidence`, `flag_contradiction`, `add_parents`, `get_exploration_queue`, `branch_or_merge`, `synthesize_frontier`.

### Output

`status: "ok"`, `etag`, `step`, `appliedCount`, per-operation `deltas`, new `contradictions`, and the new `state`, plus `queue` and `frontier` when requested. Invalid graph input, such as an operation with a missing or unknown `op`, fails the run with `InputValidationError`, writes no result, and is not charged the `hypothesis-graph-step` event.

## Price

| Event | Price | When it is charged |
| --- | --- | --- |
| `hypothesis-graph-step` | $0.10 | Once per successful hypothesis graph call, after the result is saved. |
| `email-checked` | $0.04 | Once per checked email in the default email mode. |
| `apify-actor-start` | $0.00005 | When the Actor starts. |

The local stdio server and CLI are free to run on your own machine. See the Actor's Pricing tab for current prices.

## Discovery files

- `server.json`: Official MCP Registry metadata for the hosted endpoint.
- `.well-known/agent.json` and `.well-known/agent-card.json`: discovery cards. They are discovery documents, not a native A2A protocol endpoint.
- `llms.txt`: short summary for language models.

## License

MIT. See `LICENSE`.


## Glama

[![jmeitz-claw/hypothesis-graph-runtime-mcp MCP server](https://glama.ai/mcp/servers/jmeitz-claw/hypothesis-graph-runtime-mcp/badges/score.svg)](https://glama.ai/mcp/servers/jmeitz-claw/hypothesis-graph-runtime-mcp)

On [Glama](https://glama.ai/mcp/servers/jmeitz-claw/hypothesis-graph-runtime-mcp), you can browse this server's tools and check its quality score, or test an MCP server online with the [Glama MCP Inspector](https://glama.ai/mcp/inspector).



