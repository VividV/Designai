// @vitest-environment node
/**
 * Database security tests: run the real migrations against PostgreSQL and
 * verify Row Level Security, column privileges and ownership constraints.
 * Run with `npm run test:db` (skipped when TEST_DATABASE_URL is unset).
 */
import { randomUUID } from "node:crypto";

import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;

type Role = "anon" | "authenticated" | "service_role";

describe.skipIf(!url)("RLS and privileges", () => {
  const db = new Client({ connectionString: url });
  const alice = randomUUID();
  const bob = randomUUID();
  let aliceProject: string;
  let bobProject: string;
  let bobTutorial: string;
  let aliceTutorial: string;
  let aliceAnalysis: string;

  /** Run a query as a Supabase role, optionally as a specific user. */
  async function as<T extends Record<string, unknown> = Record<string, unknown>>(
    role: Role,
    userId: string | null,
    sql: string,
    params: unknown[] = [],
  ) {
    await db.query("begin");
    try {
      await db.query(`set local role ${role}`);
      await db.query("select set_config('request.jwt.claim.sub', $1, true)", [userId ?? ""]);
      const res = await db.query<T>(sql, params);
      await db.query("commit");
      return res;
    } catch (error) {
      await db.query("rollback");
      throw error;
    }
  }

  const asAlice = <T extends Record<string, unknown>>(sql: string, params?: unknown[]) =>
    as<T>("authenticated", alice, sql, params);

  beforeAll(async () => {
    await db.connect();
    await db.query(
      `insert into auth.users (id, email, raw_user_meta_data) values
        ($1, 'alice@example.test', '{"display_name":"Alice"}'),
        ($2, 'bob@example.test', '{}')`,
      [alice, bob],
    );
    // Seed server-owned rows as the service role (as the AI jobs will).
    const svc = (sql: string, params: unknown[]) => as("service_role", null, sql, params);
    aliceProject = (
      await svc(
        `insert into public.projects (user_id, title) values ($1, 'Alice flower') returning id`,
        [alice],
      )
    ).rows[0].id as string;
    bobProject = (
      await svc(
        `insert into public.projects (user_id, title) values ($1, 'Bob logo') returning id`,
        [bob],
      )
    ).rows[0].id as string;
    aliceAnalysis = (
      await svc(
        `insert into public.design_analyses (project_id, user_id, status, result)
         values ($1, $2, 'succeeded', '{"category":"flower"}') returning id`,
        [aliceProject, alice],
      )
    ).rows[0].id as string;
    aliceTutorial = (
      await svc(
        `insert into public.tutorials (project_id, user_id, analysis_id, status, title)
         values ($1, $2, $3, 'succeeded', 'Flower') returning id`,
        [aliceProject, alice, aliceAnalysis],
      )
    ).rows[0].id as string;
    bobTutorial = (
      await svc(
        `insert into public.tutorials (project_id, user_id, status, title)
         values ($1, $2, 'succeeded', 'Logo') returning id`,
        [bobProject, bob],
      )
    ).rows[0].id as string;
    await svc(
      `insert into public.tutorial_steps (tutorial_id, user_id, step_number, title, objective, tool_name, content)
       values ($1, $2, 1, 'Draw', 'Draw a petal', 'Ellipse Tool', '{}')`,
      [aliceTutorial, alice],
    );
  });

  afterAll(async () => {
    await db.end();
  });

  it("provisions a profile and a free subscription for every new user", async () => {
    const profile = await asAlice<{ display_name: string }>(
      "select display_name from public.profiles",
    );
    expect(profile.rows).toEqual([{ display_name: "Alice" }]);
    const sub = await asAlice<{ plan: string; status: string }>(
      "select plan, status from public.subscriptions",
    );
    expect(sub.rows).toEqual([{ plan: "free", status: "active" }]);
  });

  it("only returns the current user's projects", async () => {
    const res = await asAlice<{ id: string }>("select id from public.projects");
    expect(res.rows.map((r) => r.id)).toEqual([aliceProject]);
  });

  it("lets a user create a project owned by themselves", async () => {
    const res = await asAlice<{ user_id: string }>(
      "insert into public.projects (title) values ('New') returning user_id",
    );
    expect(res.rows[0].user_id).toBe(alice);
  });

  it("refuses to create a project for another user", async () => {
    await expect(
      asAlice("insert into public.projects (title, user_id) values ('x', $1)", [bob]),
    ).rejects.toThrow(/permission denied/);
  });

  it("refuses edits to server-owned columns", async () => {
    await expect(
      asAlice("update public.projects set status = 'completed' where id = $1", [aliceProject]),
    ).rejects.toThrow(/permission denied/);
    await expect(
      asAlice("update public.design_analyses set result = '{}' where id = $1", [aliceAnalysis]),
    ).rejects.toThrow(/permission denied/);
  });

  it("allows correcting your own analysis", async () => {
    const res = await asAlice(
      'update public.design_analyses set user_corrections = \'{"category":"botanical"}\' where id = $1',
      [aliceAnalysis],
    );
    expect(res.rowCount).toBe(1);
  });

  it("silently affects zero rows when touching another user's data", async () => {
    const upd = await asAlice("update public.projects set title = 'pwned' where id = $1", [
      bobProject,
    ]);
    expect(upd.rowCount).toBe(0);
    const del = await asAlice("delete from public.projects where id = $1", [bobProject]);
    expect(del.rowCount).toBe(0);
    const tut = await asAlice("select * from public.tutorials where id = $1", [bobTutorial]);
    expect(tut.rowCount).toBe(0);
  });

  it("cannot attach progress to another user's tutorial", async () => {
    await expect(
      asAlice("insert into public.user_progress (tutorial_id) values ($1)", [bobTutorial]),
    ).rejects.toThrow(/foreign key|violates/);
    const own = await asAlice("insert into public.user_progress (tutorial_id) values ($1)", [
      aliceTutorial,
    ]);
    expect(own.rowCount).toBe(1);
  });

  it("cannot write billing, usage, AI output or tutor messages directly", async () => {
    await expect(
      asAlice("insert into public.usage_records (user_id, kind) values ($1, 'tutor_message')", [
        alice,
      ]),
    ).rejects.toThrow(/permission denied/);
    await expect(asAlice("update public.subscriptions set plan = 'pro'")).rejects.toThrow(
      /permission denied/,
    );
    await expect(
      asAlice("insert into public.tutorials (project_id, user_id) values ($1, $2)", [
        aliceProject,
        alice,
      ]),
    ).rejects.toThrow(/permission denied/);
    await expect(
      asAlice(
        "insert into public.tutor_messages (conversation_id, user_id, role, content) values ($1, $2, 'assistant', 'x')",
        [randomUUID(), alice],
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("only lets users update their own profile's editable fields", async () => {
    const own = await asAlice("update public.profiles set skill_level = 'beginner' where id = $1", [
      alice,
    ]);
    expect(own.rowCount).toBe(1);
    const other = await asAlice("update public.profiles set display_name = 'x' where id = $1", [
      bob,
    ]);
    expect(other.rowCount).toBe(0);
  });

  it("blocks anonymous access to private data but allows the tool knowledge base", async () => {
    await expect(as("anon", null, "select * from public.projects")).rejects.toThrow(
      /permission denied/,
    );
    await expect(as("anon", null, "select * from public.illustrator_tools")).resolves.toBeTruthy();
  });

  it("serves the seeded knowledge base read-only", async () => {
    const res = await as<{ n: number; slugs: string[] }>(
      "anon",
      null,
      "select count(*)::int as n, array_agg(slug) as slugs from public.illustrator_tools",
    );
    expect(res.rows[0]!.n).toBeGreaterThanOrEqual(40);
    expect(res.rows[0]!.slugs).toContain("shape-builder");
    const pen = await as<{ shortcut_mac: string; data: { steps: string[] }; aliases: string[] }>(
      "authenticated",
      alice,
      "select shortcut_mac, data, aliases from public.illustrator_tools where slug = 'pathfinder'",
    );
    expect(pen.rows[0]!.shortcut_mac).toBe("Shift+Cmd+F9");
    expect(pen.rows[0]!.data.steps.length).toBeGreaterThan(1);
    expect(pen.rows[0]!.aliases).toContain("minus front");
    await expect(
      asAlice("update public.illustrator_tools set name = 'x' where slug = 'pen'"),
    ).rejects.toThrow(/permission denied/);
    // Steps can reference tools by slug.
    const linked = await as(
      "service_role",
      null,
      "update public.tutorial_steps set tool_slug = 'ellipse' where tutorial_id = $1 and step_number = 1",
      [aliceTutorial],
    );
    expect(linked.rowCount).toBe(1);
  });

  it("confines storage access to the user's own folder", async () => {
    const ok = await asAlice(
      "insert into storage.objects (bucket_id, name) values ('design-uploads', $1)",
      [`${alice}/${aliceProject}/ref.png`],
    );
    expect(ok.rowCount).toBe(1);
    await expect(
      asAlice("insert into storage.objects (bucket_id, name) values ('design-uploads', $1)", [
        `${bob}/${bobProject}/evil.png`,
      ]),
    ).rejects.toThrow(/row-level security/);
    const seen = await as("authenticated", bob, "select * from storage.objects");
    expect(seen.rowCount).toBe(0);
  });

  it("only the server can add or modify reference image records", async () => {
    await expect(
      asAlice(
        `insert into public.project_assets (project_id, user_id, storage_path, mime_type, byte_size)
         values ($1, $2, 'x/y.png', 'image/png', 10)`,
        [aliceProject, alice],
      ),
    ).rejects.toThrow(/permission denied/);
    const svcInsert = await as(
      "service_role",
      null,
      `insert into public.project_assets (project_id, user_id, storage_path, mime_type, byte_size, kind, source_format)
       values ($1, $2, $3, 'image/png', 10, 'primary', 'svg') returning id`,
      [aliceProject, alice, `${alice}/${aliceProject}/a/source.png`],
    );
    const assetId = svcInsert.rows[0].id as string;
    await expect(
      asAlice("update public.project_assets set kind = 'reference' where id = $1", [assetId]),
    ).rejects.toThrow(/permission denied/);
    const visible = await asAlice<{ source_format: string }>(
      "select source_format from public.project_assets",
    );
    expect(visible.rows).toEqual([{ source_format: "svg" }]);
    const hidden = await as("authenticated", bob, "select * from public.project_assets");
    expect(hidden.rowCount).toBe(0);
  });

  it("allows only one primary reference per project and valid rotations", async () => {
    const insert = (kind: string, rotation = 0) =>
      as(
        "service_role",
        null,
        `insert into public.project_assets (project_id, user_id, storage_path, mime_type, byte_size, kind, rotation)
         values ($1, $2, $3, 'image/png', 10, $4, $5)`,
        [
          aliceProject,
          alice,
          `${alice}/${aliceProject}/${randomUUID()}/source.png`,
          kind,
          rotation,
        ],
      );
    await expect(insert("primary")).rejects.toThrow(/unique/);
    await expect(insert("reference", 45)).rejects.toThrow(/check constraint/);
    await expect(insert("reference", 90)).resolves.toBeTruthy();
  });

  it("refuses an asset attached to another user's project, even from the server", async () => {
    await expect(
      as(
        "service_role",
        null,
        `insert into public.project_assets (project_id, user_id, storage_path, mime_type, byte_size)
         values ($1, $2, 'z.png', 'image/png', 10)`,
        [bobProject, alice],
      ),
    ).rejects.toThrow(/foreign key/);
  });

  it("allows only one queued or running analysis per project", async () => {
    const svc = (sql: string, params: unknown[]) => as("service_role", null, sql, params);
    let version = 10;
    const queue = () =>
      svc(
        `insert into public.design_analyses (project_id, user_id, status, version, asset_fingerprint)
         values ($1, $2, 'queued', $3, 'a:1') returning id, started_at, completed_at, asset_id`,
        [aliceProject, alice, version++],
      );
    const first = await queue();
    expect(first.rows[0]).toMatchObject({ started_at: null, completed_at: null, asset_id: null });
    await expect(queue()).rejects.toThrow(/design_analyses_one_active_idx/);
    // Once the job finishes another can start.
    await svc("update public.design_analyses set status = 'failed' where id = $1", [
      first.rows[0].id,
    ]);
    await expect(queue()).resolves.toBeTruthy();
  });

  it("lets users read but not start or complete their own analyses", async () => {
    const mine = await asAlice("select id from public.design_analyses where project_id = $1", [
      aliceProject,
    ]);
    expect(mine.rowCount).toBeGreaterThan(0);
    await expect(
      asAlice(
        "insert into public.design_analyses (project_id, user_id, status) values ($1, $2, 'queued')",
        [aliceProject, alice],
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(
      asAlice("update public.design_analyses set status = 'succeeded' where id = $1", [
        aliceAnalysis,
      ]),
    ).rejects.toThrow(/permission denied/);
  });

  it("keeps construction plans server-written and one active per project", async () => {
    const svc = (sql: string, params: unknown[]) => as("service_role", null, sql, params);
    let version = 1;
    const queue = (status = "queued") =>
      svc(
        `insert into public.construction_plans
           (project_id, user_id, analysis_id, analysis_fingerprint, status, version)
         values ($1, $2, $3, 'fp', $4, $5) returning id`,
        [aliceProject, alice, aliceAnalysis, status, version++],
      );
    const first = await queue();
    await expect(queue()).rejects.toThrow(/construction_plans_one_active_idx/);
    await svc("update public.construction_plans set status = 'succeeded' where id = $1", [
      first.rows[0].id,
    ]);

    const mine = await asAlice("select id from public.construction_plans");
    expect(mine.rows.map((r) => r.id)).toEqual([first.rows[0].id]);
    const bobs = await as("authenticated", bob, "select id from public.construction_plans");
    expect(bobs.rowCount).toBe(0);
    await expect(
      asAlice(
        `insert into public.construction_plans (project_id, user_id, analysis_id, analysis_fingerprint)
         values ($1, $2, $3, 'x')`,
        [aliceProject, alice, aliceAnalysis],
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(asAlice("update public.construction_plans set status = 'failed'")).rejects.toThrow(
      /permission denied/,
    );
    // A plan can't point at another user's project.
    await expect(
      svc(
        `insert into public.construction_plans (project_id, user_id, analysis_id, analysis_fingerprint, version)
         values ($1, $2, $3, 'x', 99)`,
        [bobProject, alice, aliceAnalysis],
      ),
    ).rejects.toThrow(/foreign key/);
  });

  it("has the planning enum values and tutorial link", async () => {
    await expect(
      as("service_role", null, "update public.projects set status = 'planned' where id = $1", [
        aliceProject,
      ]),
    ).resolves.toBeTruthy();
    await expect(
      as(
        "service_role",
        null,
        "insert into public.usage_records (user_id, kind) values ($1, 'construction_plan')",
        [alice],
      ),
    ).resolves.toBeTruthy();
    const col = await as(
      "service_role",
      null,
      "select 1 from information_schema.columns where table_name = 'tutorials' and column_name = 'plan_id'",
    );
    expect(col.rowCount).toBe(1);
  });

  it("writes tutorials atomically, one active per project, from the server only", async () => {
    const svc = (sql: string, params: unknown[] = []) => as("service_role", null, sql, params);
    const queued = await svc(
      `insert into public.tutorials (project_id, user_id, status, version)
       values ($1, $2, 'queued', 2) returning id`,
      [aliceProject, alice],
    );
    const id = queued.rows[0].id as string;
    await expect(
      svc(
        `insert into public.tutorials (project_id, user_id, status, version)
         values ($1, $2, 'running', 3)`,
        [aliceProject, alice],
      ),
    ).rejects.toThrow(/tutorials_one_active_idx/);

    const tutorial = JSON.stringify({
      title: "Badge",
      summary: "Draw a badge.",
      difficulty: "beginner",
      estimated_minutes: 12,
      overview: { toolsUsed: ["rectangle"] },
      model: "test-model",
    });
    const step = (n: number, slug: string | null) => ({
      step_number: n,
      title: `Step ${n}`,
      objective: "Draw",
      tool_slug: slug,
      tool_name: "Rectangle Tool",
      content: { instructions: [] },
    });
    const complete = (steps: unknown[], role: Role = "service_role") =>
      as(
        role,
        role === "service_role" ? null : alice,
        "select public.complete_tutorial($1, $2, $3)",
        [id, tutorial, JSON.stringify(steps)],
      );

    // Only a running job can complete.
    await expect(complete([step(1, "rectangle")])).rejects.toThrow(/is not running/);
    await svc("update public.tutorials set status = 'running' where id = $1", [id]);
    // Users can't call it.
    await expect(complete([step(1, "rectangle")], "authenticated")).rejects.toThrow(
      /permission denied/,
    );
    // A bad step rolls the whole thing back.
    await expect(complete([step(1, "rectangle"), step(2, "not-a-tool")])).rejects.toThrow(
      /foreign key/,
    );
    const still = await svc(
      "select t.status, (select count(*)::int from public.tutorial_steps where tutorial_id = t.id) as n from public.tutorials t where id = $1",
      [id],
    );
    expect(still.rows[0]).toEqual({ status: "running", n: 0 });

    const visual = { schemaVersion: 1, frames: [{ label: "After", caption: "Done.", scene: {} }] };
    await complete([{ ...step(1, "rectangle"), visual }, step(2, null)]);
    const visuals = await svc(
      "select step_number, visual from public.tutorial_steps where tutorial_id = $1 order by step_number",
      [id],
    );
    expect(visuals.rows).toEqual([
      { step_number: 1, visual },
      { step_number: 2, visual: null },
    ]);
    const done = await asAlice(
      `select t.status, t.title, t.estimated_minutes, t.overview, t.model, t.completed_at,
              array_agg(s.step_number order by s.step_number) as steps,
              bool_and(s.user_id = $2) as owned
         from public.tutorials t join public.tutorial_steps s on s.tutorial_id = t.id
        where t.id = $1
        group by t.id`,
      [id, alice],
    );
    expect(done.rows[0]).toMatchObject({
      status: "succeeded",
      title: "Badge",
      estimated_minutes: 12,
      overview: { toolsUsed: ["rectangle"] },
      model: "test-model",
      steps: [1, 2],
      owned: true,
    });
    expect(done.rows[0].completed_at).not.toBeNull();
    // Completing twice is refused.
    await expect(complete([step(1, "rectangle")])).rejects.toThrow(/is not running/);
    // Users still can't write tutorials themselves.
    await expect(
      asAlice("update public.tutorials set status = 'failed' where id = $1", [id]),
    ).rejects.toThrow(/permission denied/);
  });

  it("deleting a project cascades to its tutorials and steps", async () => {
    await asAlice("delete from public.projects where id = $1", [aliceProject]);
    const steps = await as(
      "service_role",
      null,
      "select count(*)::int as n from public.tutorial_steps where tutorial_id = $1",
      [aliceTutorial],
    );
    expect(steps.rows[0].n).toBe(0);
  });
});
