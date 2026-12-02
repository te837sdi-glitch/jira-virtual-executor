import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

const resolver = new Resolver();

const PROJECT_KEY_PATTERN = /^[A-Za-z0-9_-]{1,50}$/;

resolver.define('fetchProjects', async () => {
  const res = await api.asUser().requestJira(route`/rest/api/3/project`, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    console.error(`fetchProjects failed with HTTP ${res.status}`);
    throw new Error(`Jira API повернуло помилку ${res.status} при завантаженні проєктів`);
  }

  const data = await res.json();
  if (!Array.isArray(data)) {
    throw new Error('Неочікуваний формат відповіді списку проєктів Jira');
  }

  return data.map((project) => ({
    id: project.id,
    key: project.key,
    name: project.name,
  }));
});

resolver.define('fetchProjectIssues', async (req) => {
  const rawKey = req && req.payload && req.payload.projectKey;
  const projectKey = typeof rawKey === 'string' ? rawKey.trim() : '';

  if (!PROJECT_KEY_PATTERN.test(projectKey)) {
    throw new Error('Некоректний ключ проєкту Jira');
  }

  const queryParams = new URLSearchParams({
    jql: `project = "${projectKey}" ORDER BY updated DESC`,
    fields: 'summary,status,issuetype',
    maxResults: '50',
  });

  const res = await api.asUser().requestJira(route`/rest/api/3/search/jql?${queryParams}`, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    console.error(`fetchProjectIssues(${projectKey}) failed with HTTP ${res.status}`);
    throw new Error(`Jira API повернуло помилку ${res.status} при завантаженні задач проєкту`);
  }

  const data = await res.json();
  if (!data || !Array.isArray(data.issues)) {
    throw new Error('Неочікуваний формат відповіді списку задач Jira');
  }

  return data.issues.map((issue) => ({
    id: issue.id || issue.key,
    key: issue.key,
    summary:
      issue.fields && typeof issue.fields.summary === 'string' ? issue.fields.summary : '',
    type:
      issue.fields && issue.fields.issuetype && typeof issue.fields.issuetype.name === 'string'
        ? issue.fields.issuetype.name
        : null,
    status:
      issue.fields && issue.fields.status && typeof issue.fields.status.name === 'string'
        ? issue.fields.status.name
        : null,
    statusCategory:
      issue.fields &&
      issue.fields.status &&
      issue.fields.status.statusCategory &&
      typeof issue.fields.status.statusCategory.key === 'string'
        ? issue.fields.status.statusCategory.key
        : null,
  }));
});

export const handler = resolver.getDefinitions();
