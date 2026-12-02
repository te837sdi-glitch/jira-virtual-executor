import React, { useEffect, useRef, useState } from 'react';
import { invoke, requestJira, view } from '@forge/bridge';

const COPY_FEEDBACK_DURATION_MS = 2000;

const styles = {
  container: {
    padding: '20px',
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif',
    color: '#172B4D',
    fontSize: '14px',
    lineHeight: '20px',
    maxWidth: '920px',
  },
  card: {
    border: '1px solid #DFE1E6',
    borderRadius: '6px',
    backgroundColor: '#FFFFFF',
    padding: '16px',
    marginBottom: '20px',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    marginBottom: '12px',
    flexWrap: 'wrap',
  },
  title: {
    margin: 0,
    fontSize: '16px',
    fontWeight: 600,
    color: '#172B4D',
  },
  sectionHeading: {
    margin: '0 0 12px 0',
    fontSize: '16px',
    fontWeight: 600,
    color: '#172B4D',
  },
  keyBadge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '4px',
    backgroundColor: '#DEEBFF',
    color: '#0747A6',
    fontWeight: 700,
    fontSize: '13px',
    letterSpacing: '0.2px',
  },
  contextTag: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '4px',
    backgroundColor: '#F4F5F7',
    color: '#42526E',
    fontSize: '12px',
    fontWeight: 500,
  },
  summaryText: {
    margin: '0 0 12px 0',
    fontSize: '14px',
    color: '#172B4D',
  },
  metaRow: {
    display: 'flex',
    gap: '20px',
    flexWrap: 'wrap',
    marginBottom: '14px',
  },
  metaItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  metaLabel: {
    fontSize: '11px',
    fontWeight: 600,
    textTransform: 'uppercase',
    color: '#5E6C84',
  },
  metaValue: {
    fontSize: '14px',
    fontWeight: 500,
    color: '#172B4D',
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
  },
  button: {
    padding: '6px 12px',
    borderRadius: '4px',
    border: 'none',
    backgroundColor: '#0052CC',
    color: '#FFFFFF',
    fontWeight: 500,
    fontSize: '14px',
    cursor: 'pointer',
  },
  buttonCopied: {
    backgroundColor: '#006644',
  },
  secondaryButton: {
    padding: '4px 10px',
    borderRadius: '4px',
    border: '1px solid #DFE1E6',
    backgroundColor: '#F4F5F7',
    color: '#172B4D',
    fontWeight: 500,
    fontSize: '13px',
    cursor: 'pointer',
  },
  feedbackSuccess: {
    color: '#006644',
    fontWeight: 500,
    fontSize: '13px',
  },
  feedbackError: {
    color: '#DE350B',
    fontWeight: 500,
    fontSize: '13px',
  },
  mutedBox: {
    padding: '12px 14px',
    borderRadius: '6px',
    backgroundColor: '#F4F5F7',
    color: '#42526E',
  },
  errorBox: {
    padding: '12px 14px',
    borderRadius: '6px',
    backgroundColor: '#FFEBE6',
    color: '#BF2600',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    flexWrap: 'wrap',
  },
  projectCard: {
    border: '1px solid #DFE1E6',
    borderRadius: '6px',
    backgroundColor: '#FFFFFF',
    marginBottom: '10px',
    overflow: 'hidden',
  },
  projectHeaderButton: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    padding: '12px 14px',
    border: 'none',
    backgroundColor: '#FAFBFC',
    color: '#172B4D',
    fontSize: '14px',
    textAlign: 'left',
    cursor: 'pointer',
  },
  projectTitleGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
  },
  projectToggleLabel: {
    fontSize: '12px',
    color: '#5E6C84',
    fontWeight: 500,
  },
  issuesContainer: {
    borderTop: '1px solid #DFE1E6',
    padding: '10px 14px',
    backgroundColor: '#FFFFFF',
  },
  issueRowButton: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    padding: '8px 10px',
    marginBottom: '6px',
    borderRadius: '4px',
    border: '1px solid #EBECF0',
    backgroundColor: '#FFFFFF',
    color: '#172B4D',
    fontSize: '13px',
    textAlign: 'left',
    cursor: 'pointer',
  },
  issueRowSelected: {
    borderColor: '#0052CC',
    backgroundColor: '#E9F2FF',
  },
  issueMainInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
    minWidth: 0,
  },
  issueMetaPills: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexShrink: 0,
    flexWrap: 'wrap',
  },
  pill: {
    display: 'inline-block',
    padding: '2px 7px',
    borderRadius: '3px',
    backgroundColor: '#F4F5F7',
    color: '#42526E',
    fontSize: '12px',
    fontWeight: 500,
  },
  statusPillDone: {
    backgroundColor: '#E3FCEF',
    color: '#006644',
  },
  statusPillInProgress: {
    backgroundColor: '#DEEBFF',
    color: '#0747A6',
  },
};

function getStatusPillStyle(statusCategory) {
  if (statusCategory === 'done') {
    return styles.statusPillDone;
  }
  if (statusCategory === 'indeterminate') {
    return styles.statusPillInProgress;
  }
  return {};
}

function extractIssueFromContext(context) {
  const issue = context && context.extension && context.extension.issue;
  if (!issue || typeof issue.key !== 'string' || !issue.key.trim()) {
    return null;
  }

  return {
    key: issue.key.trim(),
    summary: null,
    type: typeof issue.type === 'string' && issue.type.trim() ? issue.type.trim() : null,
    statusFromContext:
      typeof issue.status === 'string' && issue.status.trim() ? issue.status.trim() : null,
  };
}

function IssueCard({ issue, extensionType, copyState, onCopyKey }) {
  if (!issue) {
    return (
      <div style={styles.card}>
        <div style={styles.header}>
          <h2 style={styles.title}>Поточна задача Jira</h2>
          {extensionType && <span style={styles.contextTag}>Контекст: {extensionType}</span>}
        </div>
        <div style={styles.mutedBox}>
          Оберіть задачу зі списку проєкту нижче, щоб переглянути її ключ, тип і статус та
          скопіювати ключ.
        </div>
      </div>
    );
  }

  const statusLabel = issue.statusLoading
    ? 'Завантаження...'
    : issue.statusError
    ? 'Недоступно'
    : issue.status || '—';

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <h2 style={styles.title}>Поточна задача Jira</h2>
        <div style={styles.issueMetaPills}>
          {extensionType && <span style={styles.contextTag}>{extensionType}</span>}
          <span style={styles.keyBadge}>{issue.key}</span>
        </div>
      </div>

      {issue.summary && <p style={styles.summaryText}>{issue.summary}</p>}

      <div style={styles.metaRow}>
        <div style={styles.metaItem}>
          <span style={styles.metaLabel}>Ключ</span>
          <span style={styles.metaValue}>{issue.key}</span>
        </div>
        <div style={styles.metaItem}>
          <span style={styles.metaLabel}>Тип</span>
          <span style={styles.metaValue}>{issue.type || '—'}</span>
        </div>
        <div style={styles.metaItem}>
          <span style={styles.metaLabel}>Статус</span>
          <span style={styles.metaValue}>{statusLabel}</span>
        </div>
      </div>

      <div style={styles.actions}>
        <button
          type="button"
          onClick={onCopyKey}
          style={{
            ...styles.button,
            ...(copyState === 'copied' ? styles.buttonCopied : {}),
          }}
        >
          {copyState === 'copied' ? 'Скопійовано!' : 'Скопіювати ключ'}
        </button>

        {copyState === 'copied' && (
          <span style={styles.feedbackSuccess} role="status" aria-live="polite">
            Ключ {issue.key} скопійовано в буфер обміну
          </span>
        )}
        {copyState === 'error' && (
          <span style={styles.feedbackError} role="alert">
            Не вдалося скопіювати ключ
          </span>
        )}
      </div>
    </div>
  );
}

function App() {
  const [contextLoading, setContextLoading] = useState(true);
  const [contextError, setContextError] = useState(null);
  const [extensionType, setExtensionType] = useState(null);
  const [contextIssue, setContextIssue] = useState(null);

  const [contextStatus, setContextStatus] = useState(null);
  const [contextStatusLoading, setContextStatusLoading] = useState(false);
  const [contextStatusError, setContextStatusError] = useState(false);

  const [projects, setProjects] = useState(null);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState(null);

  const [expandedProjects, setExpandedProjects] = useState({});
  const [issuesByProject, setIssuesByProject] = useState({});
  const [selectedIssue, setSelectedIssue] = useState(null);

  const [copyState, setCopyState] = useState('idle');

  const isMountedRef = useRef(true);
  const copyTimerRef = useRef(null);
  const copyAttemptRef = useRef(0);
  const projectsReqIdRef = useRef(0);
  const projectIssuesReqIdRef = useRef({});

  const activeIssue = contextIssue
    ? {
        key: contextIssue.key,
        summary: contextIssue.summary,
        type: contextIssue.type,
        status: contextStatus,
        statusLoading: contextStatusLoading,
        statusError: contextStatusError,
      }
    : selectedIssue
    ? {
        key: selectedIssue.key,
        summary: selectedIssue.summary,
        type: selectedIssue.type,
        status: selectedIssue.status,
        statusLoading: false,
        statusError: false,
      }
    : null;

  const activeIssueKey = activeIssue ? activeIssue.key : null;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    copyAttemptRef.current += 1;
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    setCopyState('idle');
  }, [activeIssueKey]);

  useEffect(() => {
    let active = true;

    view
      .getContext()
      .then((context) => {
        if (!active) {
          return;
        }
        const moduleType =
          context && context.extension && typeof context.extension.type === 'string'
            ? context.extension.type
            : null;
        setExtensionType(moduleType);
        setContextIssue(extractIssueFromContext(context));
        setContextLoading(false);
      })
      .catch(() => {
        if (!active) {
          return;
        }
        setContextError('Не вдалося отримати контекст Forge.');
        setContextLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!contextIssue) {
      setContextStatus(null);
      setContextStatusLoading(false);
      setContextStatusError(false);
      return;
    }

    if (contextIssue.statusFromContext) {
      setContextStatus(contextIssue.statusFromContext);
      setContextStatusLoading(false);
      setContextStatusError(false);
      return;
    }

    let active = true;
    setContextStatusLoading(true);
    setContextStatusError(false);
    setContextStatus(null);

    requestJira(`/rest/api/3/issue/${encodeURIComponent(contextIssue.key)}?fields=status`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        if (!active) {
          return;
        }
        const statusName =
          data && data.fields && data.fields.status && data.fields.status.name
            ? data.fields.status.name
            : null;
        setContextStatus(statusName);
        setContextStatusLoading(false);
      })
      .catch(() => {
        if (!active) {
          return;
        }
        setContextStatus(null);
        setContextStatusError(true);
        setContextStatusLoading(false);
      });

    return () => {
      active = false;
    };
  }, [contextIssue]);

  const loadProjects = () => {
    const requestId = ++projectsReqIdRef.current;
    setProjectsLoading(true);
    setProjectsError(null);

    invoke('fetchProjects')
      .then((data) => {
        if (!isMountedRef.current || requestId !== projectsReqIdRef.current) {
          return;
        }
        setProjects(Array.isArray(data) ? data : []);
        setProjectsLoading(false);
      })
      .catch(() => {
        if (!isMountedRef.current || requestId !== projectsReqIdRef.current) {
          return;
        }
        setProjectsError('Не вдалося завантажити список проєктів Jira.');
        setProjectsLoading(false);
      });
  };

  useEffect(() => {
    if (contextLoading || contextError || contextIssue) {
      return;
    }
    loadProjects();
  }, [contextLoading, contextError, contextIssue]);

  const loadProjectIssues = (projectKey) => {
    const nextRequestId = (projectIssuesReqIdRef.current[projectKey] || 0) + 1;
    projectIssuesReqIdRef.current[projectKey] = nextRequestId;

    setIssuesByProject((prev) => ({
      ...prev,
      [projectKey]: { status: 'loading', items: [], error: null },
    }));

    invoke('fetchProjectIssues', { projectKey })
      .then((items) => {
        if (
          !isMountedRef.current ||
          projectIssuesReqIdRef.current[projectKey] !== nextRequestId
        ) {
          return;
        }
        setIssuesByProject((prev) => ({
          ...prev,
          [projectKey]: {
            status: 'loaded',
            items: Array.isArray(items) ? items : [],
            error: null,
          },
        }));
      })
      .catch(() => {
        if (
          !isMountedRef.current ||
          projectIssuesReqIdRef.current[projectKey] !== nextRequestId
        ) {
          return;
        }
        setIssuesByProject((prev) => ({
          ...prev,
          [projectKey]: {
            status: 'error',
            items: [],
            error: 'Не вдалося завантажити задачі цього проєкту.',
          },
        }));
      });
  };

  const handleToggleProject = (projectKey) => {
    const isExpanded = Boolean(expandedProjects[projectKey]);
    setExpandedProjects((prev) => ({
      ...prev,
      [projectKey]: !isExpanded,
    }));

    if (!isExpanded) {
      const existing = issuesByProject[projectKey];
      if (!existing || existing.status === 'error') {
        loadProjectIssues(projectKey);
      }
    }
  };

  const handleCopyKey = async () => {
    if (!activeIssueKey) {
      return;
    }

    const attemptId = ++copyAttemptRef.current;

    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.clipboard ||
      typeof navigator.clipboard.writeText !== 'function'
    ) {
      setCopyState('error');
      return;
    }

    try {
      await navigator.clipboard.writeText(activeIssueKey);
      if (!isMountedRef.current || attemptId !== copyAttemptRef.current) {
        return;
      }
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      setCopyState('copied');
      copyTimerRef.current = setTimeout(() => {
        if (isMountedRef.current && attemptId === copyAttemptRef.current) {
          setCopyState('idle');
        }
        copyTimerRef.current = null;
      }, COPY_FEEDBACK_DURATION_MS);
    } catch {
      if (isMountedRef.current && attemptId === copyAttemptRef.current) {
        setCopyState('error');
      }
    }
  };

  if (contextLoading) {
    return <div style={styles.container}>Завантаження контексту Forge...</div>;
  }

  if (contextError) {
    return (
      <div style={styles.container}>
        <div style={styles.errorBox} role="alert">
          <span>{contextError}</span>
        </div>
      </div>
    );
  }

  if (contextIssue) {
    return (
      <div style={styles.container}>
        <IssueCard
          issue={activeIssue}
          extensionType={extensionType}
          copyState={copyState}
          onCopyKey={handleCopyKey}
        />
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <IssueCard
        issue={activeIssue}
        extensionType={extensionType}
        copyState={copyState}
        onCopyKey={handleCopyKey}
      />

      <div>
        <h1 style={styles.sectionHeading}>Проєкти та задачі в Jira</h1>

        {projectsError ? (
          <div style={styles.errorBox} role="alert">
            <span>{projectsError}</span>
            <button type="button" style={styles.secondaryButton} onClick={loadProjects}>
              Спробувати ще раз
            </button>
          </div>
        ) : projectsLoading || projects === null ? (
          <div role="status" aria-live="polite">
            Завантаження проєктів...
          </div>
        ) : projects.length === 0 ? (
          <div style={styles.mutedBox}>Проєктів не знайдено</div>
        ) : (
          projects.map((project) => {
            const projectKey = project.key;
            const isExpanded = Boolean(expandedProjects[projectKey]);
            const projectIssuesState = issuesByProject[projectKey];
            const panelId = `project-issues-${projectKey}`;

            return (
              <div key={project.id || projectKey} style={styles.projectCard}>
                <button
                  type="button"
                  style={styles.projectHeaderButton}
                  aria-expanded={isExpanded}
                  aria-controls={panelId}
                  onClick={() => handleToggleProject(projectKey)}
                >
                  <span style={styles.projectTitleGroup}>
                    <span style={styles.keyBadge}>{projectKey}</span>
                    <strong>{project.name}</strong>
                  </span>
                  <span style={styles.projectToggleLabel}>
                    {isExpanded ? 'Згорнути задачі ' : 'Показати задачі '}
                    <span aria-hidden="true">{isExpanded ? '▲' : '▼'}</span>
                  </span>
                </button>

                {isExpanded && (
                  <div id={panelId} style={styles.issuesContainer}>
                    {!projectIssuesState || projectIssuesState.status === 'loading' ? (
                      <div role="status" aria-live="polite">
                        Завантаження задач проєкту {projectKey}...
                      </div>
                    ) : projectIssuesState.status === 'error' ? (
                      <div style={styles.errorBox} role="alert">
                        <span>{projectIssuesState.error}</span>
                        <button
                          type="button"
                          style={styles.secondaryButton}
                          onClick={() => loadProjectIssues(projectKey)}
                        >
                          Спробувати ще раз
                        </button>
                      </div>
                    ) : projectIssuesState.items.length === 0 ? (
                      <div style={styles.mutedBox}>У цьому проєкті немає задач</div>
                    ) : (
                      projectIssuesState.items.map((issue) => {
                        const isSelected = Boolean(
                          selectedIssue && selectedIssue.key === issue.key
                        );

                        return (
                          <button
                            key={issue.id || issue.key}
                            type="button"
                            onClick={() => setSelectedIssue(issue)}
                            aria-current={isSelected ? 'true' : undefined}
                            style={{
                              ...styles.issueRowButton,
                              ...(isSelected ? styles.issueRowSelected : {}),
                            }}
                          >
                            <span style={styles.issueMainInfo}>
                              <strong>{issue.key}</strong>
                              <span>{issue.summary || '(Без назви)'}</span>
                            </span>
                            <span style={styles.issueMetaPills}>
                              <span style={styles.pill}>{issue.type || '—'}</span>
                              <span
                                style={{
                                  ...styles.pill,
                                  ...getStatusPillStyle(issue.statusCategory),
                                }}
                              >
                                {issue.status || '—'}
                              </span>
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default App;
