import React, { useEffect, useRef, useState } from 'react';
import { invoke, requestJira, view } from '@forge/bridge';

const COPY_FEEDBACK_DURATION_MS = 2000;

const styles = {
  container: {
    padding: '16px',
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif',
    color: '#172B4D',
    fontSize: '14px',
    lineHeight: '20px',
  },
  card: {
    border: '1px solid #DFE1E6',
    borderRadius: '6px',
    backgroundColor: '#FFFFFF',
    padding: '16px',
    maxWidth: '520px',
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
  metaRow: {
    display: 'flex',
    gap: '16px',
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
    marginBottom: '16px',
  },
  errorBox: {
    padding: '12px 14px',
    borderRadius: '6px',
    backgroundColor: '#FFEBE6',
    color: '#BF2600',
  },
  projectsSection: {
    marginTop: '16px',
  },
  projectRow: {
    padding: '4px 0',
  },
};

function extractIssueFromContext(context) {
  const issue = context && context.extension && context.extension.issue;
  if (!issue || typeof issue.key !== 'string' || !issue.key.trim()) {
    return null;
  }

  return {
    key: issue.key.trim(),
    type: typeof issue.type === 'string' && issue.type.trim() ? issue.type.trim() : null,
    statusFromContext:
      typeof issue.status === 'string' && issue.status.trim() ? issue.status.trim() : null,
  };
}

function App() {
  const [contextLoading, setContextLoading] = useState(true);
  const [contextError, setContextError] = useState(null);
  const [issueContext, setIssueContext] = useState(null);

  const [issueStatus, setIssueStatus] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState(false);

  const [copyState, setCopyState] = useState('idle');

  const [projects, setProjects] = useState(null);
  const [projectsError, setProjectsError] = useState(false);

  const isMountedRef = useRef(true);
  const copyTimerRef = useRef(null);
  const copyAttemptRef = useRef(0);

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
    let active = true;

    view
      .getContext()
      .then((context) => {
        if (!active) {
          return;
        }
        setIssueContext(extractIssueFromContext(context));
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
    if (!issueContext) {
      setIssueStatus(null);
      setStatusLoading(false);
      setStatusError(false);
      return;
    }

    if (issueContext.statusFromContext) {
      setIssueStatus(issueContext.statusFromContext);
      setStatusLoading(false);
      setStatusError(false);
      return;
    }

    let active = true;
    setStatusLoading(true);
    setStatusError(false);
    setIssueStatus(null);

    requestJira(`/rest/api/3/issue/${encodeURIComponent(issueContext.key)}?fields=status`)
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
        setIssueStatus(statusName);
        setStatusLoading(false);
      })
      .catch(() => {
        if (!active) {
          return;
        }
        setIssueStatus(null);
        setStatusError(true);
        setStatusLoading(false);
      });

    return () => {
      active = false;
    };
  }, [issueContext]);

  useEffect(() => {
    if (contextLoading || contextError || issueContext) {
      return;
    }

    let active = true;

    invoke('fetchProjects')
      .then((data) => {
        if (!active) {
          return;
        }
        setProjects(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!active) {
          return;
        }
        setProjectsError(true);
      });

    return () => {
      active = false;
    };
  }, [contextLoading, contextError, issueContext]);

  const handleCopyKey = async () => {
    if (!issueContext || !issueContext.key) {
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
      await navigator.clipboard.writeText(issueContext.key);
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
    return <div style={styles.container}>Завантаження контексту задачі...</div>;
  }

  if (contextError) {
    return (
      <div style={styles.container}>
        <div style={styles.errorBox} role="alert">
          {contextError}
        </div>
      </div>
    );
  }

  if (issueContext) {
    const statusLabel = statusLoading
      ? 'Завантаження...'
      : statusError
      ? 'Недоступно'
      : issueStatus || '—';

    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.header}>
            <h2 style={styles.title}>Поточна задача Jira</h2>
            <span style={styles.keyBadge}>{issueContext.key}</span>
          </div>

          <div style={styles.metaRow}>
            <div style={styles.metaItem}>
              <span style={styles.metaLabel}>Ключ</span>
              <span style={styles.metaValue}>{issueContext.key}</span>
            </div>
            <div style={styles.metaItem}>
              <span style={styles.metaLabel}>Тип</span>
              <span style={styles.metaValue}>{issueContext.type || '—'}</span>
            </div>
            <div style={styles.metaItem}>
              <span style={styles.metaLabel}>Статус</span>
              <span style={styles.metaValue}>{statusLabel}</span>
            </div>
          </div>

          <div style={styles.actions}>
            <button
              type="button"
              onClick={handleCopyKey}
              style={{
                ...styles.button,
                ...(copyState === 'copied' ? styles.buttonCopied : {}),
              }}
            >
              {copyState === 'copied' ? 'Скопійовано!' : 'Скопіювати ключ'}
            </button>

            {copyState === 'copied' && (
              <span style={styles.feedbackSuccess} role="status" aria-live="polite">
                Ключ {issueContext.key} скопійовано в буфер обміну
              </span>
            )}
            {copyState === 'error' && (
              <span style={styles.feedbackError} role="alert">
                Не вдалося скопіювати ключ
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.mutedBox}>
        Відкрийте задачу Jira, щоб побачити блок поточної задачі та скопіювати її ключ.
      </div>

      <div style={styles.projectsSection}>
        <h2 style={styles.title}>Мої проєкти в Jira:</h2>
        {projectsError ? (
          <div style={styles.errorBox} role="alert">
            Не вдалося завантажити список проєктів.
          </div>
        ) : !projects ? (
          <div>Завантаження проєктів...</div>
        ) : projects.length === 0 ? (
          <div>Проєктів не знайдено</div>
        ) : (
          projects.map((project) => (
            <div key={project.id} style={styles.projectRow}>
              <strong>{project.key}</strong> — {project.name}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default App;
