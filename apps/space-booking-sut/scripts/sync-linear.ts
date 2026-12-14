/**
 * Idempotent Linear Sync Script for TWE Labs — Space Booking SUT (Batch 1)
 *
 * Usage:
 *   LINEAR_API_KEY=lin_api_... LINEAR_TEAM_KEY=TWE bun run linear:sync
 *
 * Syncs:
 * - 1 Project: "TWE Labs — Space Booking SUT (Batch 1)"
 * - 6 Project Documents (docs/linear/01..06-*.md)
 * - 6 Project Milestones (M1..M6)
 * - 20 Granular Issues (parsed from docs/linear/issues/M1..M6-*.md)
 */
import fs from 'node:fs';
import path from 'node:path';

const LINEAR_API_URL = 'https://api.linear.app/graphql';
const PROJECT_NAME = 'TWE Labs — Space Booking SUT (Batch 1)';
const PROJECT_DESCRIPTION =
  'Full-stack Space Booking SUT (API + Semantic Web UI) untuk kelas live Ngulik Playwright Batch 1 (reusable untuk Ngulik Maestro).';

const LINEAR_API_KEY = process.env.LINEAR_API_KEY?.trim();
const LINEAR_TEAM_KEY = process.env.LINEAR_TEAM_KEY?.trim();
const DRY_RUN = process.argv.includes('--dry-run');

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

async function gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  if (!LINEAR_API_KEY) {
    throw new Error('LINEAR_API_KEY wajib diset. Ambil dari https://linear.app/settings/api');
  }

  const res = await fetch(LINEAR_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: LINEAR_API_KEY,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    throw new Error(`Linear API HTTP ${res.status}: ${await res.text()}`);
  }

  const json = (await res.json()) as GraphQLResponse<T>;
  if (json.errors && json.errors.length > 0) {
    throw new Error(`Linear GraphQL error: ${json.errors.map((e) => e.message).join('; ')}`);
  }
  if (!json.data) {
    throw new Error('Linear GraphQL returned empty data');
  }
  return json.data;
}

const DOCS_DIR = path.resolve(import.meta.dir, '../docs/linear');

const PROJECT_DOCS = [
  { title: '01 — PRD & Business Rules', file: '01-prd-and-business-rules.md' },
  {
    title: '02 — Architecture, Data Model & Sandbox Isolation',
    file: '02-architecture-data-model-and-sandbox.md',
  },
  { title: '03 — API Contract & Error Matrix', file: '03-api-contract-and-error-matrix.md' },
  {
    title: '04 — Web UI Spec & Accessibility/Locator Guide',
    file: '04-web-ui-spec-and-locator-guide.md',
  },
  { title: '05 — Engineering Log & Release Notes', file: '05-engineering-log-and-release-notes.md' },
  { title: '06 — QA Scenario Matrix (API + Web E2E)', file: '06-qa-scenario-matrix.md' },
];

const MILESTONE_FILES = [
  { name: 'M1 — Foundation, Sandbox Isolation & Seed', file: 'M1-foundation-sandbox-seed.md' },
  { name: 'M2 — Auth & RBAC', file: 'M2-auth-and-rbac.md' },
  { name: 'M3 — Spaces Catalog & Booking Engine', file: 'M3-spaces-and-booking-engine.md' },
  {
    name: 'M4 — Voucher, Wallet, Approval Flow & Notifications',
    file: 'M4-voucher-wallet-approval-notifications.md',
  },
  { name: 'M5 — Semantic Web UI (5 Pages)', file: 'M5-semantic-web-ui.md' },
  { name: 'M6 — QA Verification & Release', file: 'M6-qa-verification-and-release.md' },
];

function getMilestonePrefix(name: string): string | null {
  const match = name.match(/^(M\d+)\b/);
  return match?.[1] ?? null;
}

function getIssuePrefix(title: string): string | null {
  const match = title.match(/^(SUT-\d+)\b/);
  return match?.[1] ?? null;
}

export interface ParsedIssue {
  title: string;
  status: string;
  description: string;
}

export function parseIssuesFromMarkdown(content: string): ParsedIssue[] {
  const sections = content.split(/^## /m).slice(1);
  return sections.map((section) => {
    const lines = section.trim().split('\n');
    const title = (lines[0] ?? '').trim();
    const statusMatch = section.match(/^\*\*Status:\*\*\s*`([^`]+)`\s*$/m);
    const status = statusMatch?.[1]?.trim() ?? 'Todo';
    const bodyLines = lines
      .slice(1)
      .filter((line) => !/^\*\*Status:\*\*\s*`[^`]+`\s*$/.test(line.trim()));
    const description = bodyLines
      .join('\n')
      .trim()
      .replace(/(?:\r?\n)+\s*---+\s*$/, '')
      .trim();
    return { title, status, description };
  });
}

function runDryRun() {
  for (const doc of PROJECT_DOCS) {
    const docPath = path.join(DOCS_DIR, doc.file);
    const content = fs.readFileSync(docPath, 'utf8');
    console.log(`[dry-run] Document: ${doc.title} (${content.length} chars)`);
  }

  let totalIssues = 0;
  for (const m of MILESTONE_FILES) {
    const md = fs.readFileSync(path.join(DOCS_DIR, 'issues', m.file), 'utf8');
    const issues = parseIssuesFromMarkdown(md);
    console.log(`[dry-run] Milestone: ${m.name} (${issues.length} issues)`);
    for (const issue of issues) {
      totalIssues += 1;
      if (/\*\*Status:\*\*/.test(issue.description)) {
        throw new Error(`Status metadata leaked in description of "${issue.title}"`);
      }
      if (/(?:\r?\n)\s*---+\s*$/.test(issue.description)) {
        throw new Error(`Trailing divider leaked in description of "${issue.title}"`);
      }
      console.log(`  - [${issue.status}] ${issue.title} (${issue.description.length} chars)`);
    }
  }
  console.log(`\n[dry-run] Valid! ${PROJECT_DOCS.length} documents, ${MILESTONE_FILES.length} milestones, ${totalIssues} issues.`);
}

async function main() {
  if (DRY_RUN) {
    runDryRun();
    return;
  }

  if (!LINEAR_API_KEY) {
    console.error('Error: LINEAR_API_KEY wajib diset. Ambil dari https://linear.app/settings/api');
    process.exit(1);
  }

  // 1. Discover teams
  const teamsData = await gql<{
    teams: { nodes: Array<{ id: string; key: string; name: string; states: { nodes: Array<{ id: string; name: string; type: string }> } }> };
  }>(`
    query Teams {
      teams(first: 50) {
        nodes {
          id
          key
          name
          states(first: 25) {
            nodes {
              id
              name
              type
            }
          }
        }
      }
    }
  `);

  const teams = teamsData.teams.nodes;
  if (teams.length === 0) {
    throw new Error('Tidak ada Team ditemukan pada workspace Linear ini.');
  }

  const team = LINEAR_TEAM_KEY
    ? teams.find((t) => t.key.toLowerCase() === LINEAR_TEAM_KEY.toLowerCase() || t.name.toLowerCase() === LINEAR_TEAM_KEY.toLowerCase())
    : teams[0];

  if (!team) {
    throw new Error(
      `Team "${LINEAR_TEAM_KEY}" tidak ditemukan. Team tersedia: ${teams.map((t) => `${t.key} (${t.name})`).join(', ')}`,
    );
  }

  console.log(`Menggunakan Linear Team: ${team.name} (${team.key})`);

  // 2. Find or create Project (bounded queries to stay well below Linear's 10,000 GraphQL complexity limit)
  const projectsData = await gql<{
    projects: {
      nodes: Array<{ id: string; name: string }>;
    };
  }>(
    `
    query FindProject($name: String!) {
      projects(filter: { name: { eq: $name } }, first: 1) {
        nodes {
          id
          name
        }
      }
    }
  `,
    { name: PROJECT_NAME },
  );

  interface ProjectWithChildren {
    id: string;
    name: string;
    documents: { nodes: Array<{ id: string; title: string }> };
    projectMilestones: { nodes: Array<{ id: string; name: string }> };
    issues: { nodes: Array<{ id: string; title: string }> };
  }

  const foundProject = projectsData.projects.nodes[0];
  let project: ProjectWithChildren;

  if (!foundProject) {
    const created = await gql<{
      projectCreate: { success: boolean; project: { id: string; name: string } | null };
    }>(
      `
      mutation CreateProject($input: ProjectCreateInput!) {
        projectCreate(input: $input) {
          success
          project { id name }
        }
      }
    `,
      {
        input: {
          name: PROJECT_NAME,
          description: PROJECT_DESCRIPTION,
          teamIds: [team.id],
        },
      },
    );
    if (!created.projectCreate.success || !created.projectCreate.project) {
      throw new Error(`Gagal membuat Project "${PROJECT_NAME}" di Linear (projectCreate.success = false).`);
    }
    project = {
      id: created.projectCreate.project.id,
      name: created.projectCreate.project.name,
      documents: { nodes: [] },
      projectMilestones: { nodes: [] },
      issues: { nodes: [] },
    };
    console.log(`Created Project: ${project.name}`);
  } else {
    const detailData = await gql<{
      project: ProjectWithChildren | null;
    }>(
      `
      query ProjectDetails($id: String!) {
        project(id: $id) {
          id
          name
          documents(first: 25) { nodes { id title } }
          projectMilestones(first: 20) { nodes { id name } }
          issues(first: 100) { nodes { id title } }
        }
      }
    `,
      { id: foundProject.id },
    );
    if (!detailData.project) {
      throw new Error(`Project "${foundProject.name}" (${foundProject.id}) tidak ditemukan saat mengambil detail.`);
    }
    project = detailData.project;
    console.log(`Found existing Project: ${project.name}`);
  }

  // 3. Sync Project Documents
  for (const doc of PROJECT_DOCS) {
    const content = fs.readFileSync(path.join(DOCS_DIR, doc.file), 'utf8');
    const existing = project.documents.nodes.find((d) => d.title === doc.title);
    if (existing) {
      const updated = await gql<{ documentUpdate: { success: boolean } }>(
        `
        mutation UpdateDoc($id: String!, $input: DocumentUpdateInput!) {
          documentUpdate(id: $id, input: $input) { success }
        }
      `,
        { id: existing.id, input: { title: doc.title, content } },
      );
      if (!updated.documentUpdate.success) {
        throw new Error(`Gagal memperbarui Document "${doc.title}" (documentUpdate.success = false).`);
      }
      console.log(`  Updated Document: ${doc.title}`);
    } else {
      const created = await gql<{ documentCreate: { success: boolean } }>(
        `
        mutation CreateDoc($input: DocumentCreateInput!) {
          documentCreate(input: $input) { success }
        }
      `,
        { input: { title: doc.title, content, projectId: project.id } },
      );
      if (!created.documentCreate.success) {
        throw new Error(`Gagal membuat Document "${doc.title}" (documentCreate.success = false).`);
      }
      console.log(`  Created Document: ${doc.title}`);
    }
  }

  const doneState = team.states.nodes.find((s) => s.type === 'completed');
  const todoState = team.states.nodes.find((s) => s.type === 'unstarted');

  // 4. Sync 6 Milestones & 20 Issues (prefix matching prevents duplicates when titles evolve)
  for (const m of MILESTONE_FILES) {
    const milestonePrefix = getMilestonePrefix(m.name);
    let milestone = project.projectMilestones.nodes.find(
      (pm) =>
        pm.name === m.name ||
        (milestonePrefix !== null && getMilestonePrefix(pm.name) === milestonePrefix),
    );
    if (!milestone) {
      const created = await gql<{
        projectMilestoneCreate: { success: boolean; projectMilestone: { id: string; name: string } | null };
      }>(
        `
        mutation CreateMilestone($input: ProjectMilestoneCreateInput!) {
          projectMilestoneCreate(input: $input) {
            success
            projectMilestone { id name }
          }
        }
      `,
        { input: { name: m.name, projectId: project.id } },
      );
      if (!created.projectMilestoneCreate.success || !created.projectMilestoneCreate.projectMilestone) {
        throw new Error(`Gagal membuat Milestone "${m.name}" (projectMilestoneCreate.success = false).`);
      }
      milestone = created.projectMilestoneCreate.projectMilestone;
      console.log(`  Created Milestone: ${milestone.name}`);
    } else if (milestone.name !== m.name) {
      const renamed = await gql<{ projectMilestoneUpdate: { success: boolean } }>(
        `
        mutation UpdateMilestone($id: String!, $input: ProjectMilestoneUpdateInput!) {
          projectMilestoneUpdate(id: $id, input: $input) { success }
        }
      `,
        { id: milestone.id, input: { name: m.name } },
      );
      if (!renamed.projectMilestoneUpdate.success) {
        throw new Error(
          `Gagal memperbarui Milestone "${m.name}" (projectMilestoneUpdate.success = false).`,
        );
      }
      milestone = { ...milestone, name: m.name };
      console.log(`  Renamed Milestone: ${milestone.name}`);
    } else {
      console.log(`  Found Milestone: ${milestone.name}`);
    }

    const md = fs.readFileSync(path.join(DOCS_DIR, 'issues', m.file), 'utf8');
    const issues = parseIssuesFromMarkdown(md);

    for (const issue of issues) {
      const stateId =
        issue.status.toLowerCase() === 'done' ? doneState?.id : todoState?.id;
      const issuePrefix = getIssuePrefix(issue.title);
      const existingIssue = project.issues.nodes.find(
        (i) =>
          i.title === issue.title ||
          (issuePrefix !== null && getIssuePrefix(i.title) === issuePrefix),
      );
      if (existingIssue) {
        const updated = await gql<{ issueUpdate: { success: boolean } }>(
          `
          mutation UpdateIssue($id: String!, $input: IssueUpdateInput!) {
            issueUpdate(id: $id, input: $input) { success }
          }
        `,
          {
            id: existingIssue.id,
            input: {
              title: issue.title,
              description: issue.description,
              projectMilestoneId: milestone.id,
              ...(stateId ? { stateId } : {}),
            },
          },
        );
        if (!updated.issueUpdate.success) {
          throw new Error(`Gagal memperbarui Issue "${issue.title}" (issueUpdate.success = false).`);
        }
        console.log(`    Updated Issue: ${issue.title}`);
      } else {
        const created = await gql<{ issueCreate: { success: boolean } }>(
          `
          mutation CreateIssue($input: IssueCreateInput!) {
            issueCreate(input: $input) { success }
          }
        `,
          {
            input: {
              teamId: team.id,
              projectId: project.id,
              projectMilestoneId: milestone.id,
              title: issue.title,
              description: issue.description,
              ...(stateId ? { stateId } : {}),
            },
          },
        );
        if (!created.issueCreate.success) {
          throw new Error(`Gagal membuat Issue "${issue.title}" (issueCreate.success = false).`);
        }
        console.log(`    Created Issue: ${issue.title}`);
      }
    }
  }

  console.log('\nSelesai! Seluruh dokumen, milestone, dan tiket sudah tersinkron ke Linear.');
}

if (import.meta.main) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
